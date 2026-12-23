# Architecture

MaroPrasang is a single Next.js 16 (App Router) application. There is no separate backend process: every API route runs on the Node.js runtime inside the same app, and all state lives in one SQLite file plus a local `data/` folder. This keeps the MVP runnable with `npm install && npm run dev`, while the domain logic is isolated in `src/lib` so pieces can be swapped for external services later.

## Runtime layout

| Layer | Location | Notes |
| --- | --- | --- |
| Pages | `src/app/**/page.tsx` | Server components for the public area, the auth pages, the RSVP page and the `(app)` layout guard; the host-area pages are client components that call the JSON API. |
| API | `src/app/api/**/route.ts` | REST routes. Success: `{ data, meta: { request_id } }`; errors: `{ message, errors?, meta }` with a matching HTTP status. |
| Domain logic | `src/lib/*.ts` | `auth`, `access`, `design`, `render`, `jobs`, `imports`, `whatsapp`, `billing`, `ai`, `crypto`, `phone`, `http`, `db`. |
| Database | `src/lib/schema.sql` + `seed.ts` | Schema is applied idempotently on first connection; seeding runs once (templates, plans, demo users, sample events). |
| Storage | `data/` | `maroprasang.db`, generated cards in `data/invitations/<invitationId>/`, uploaded assets/files in `data/uploads/`, import files in `data/imports/`. |

### Request flow

1. `/api/*` routes call `requireRequestUser(request)`, which reads the `mp_session` cookie, hashes it and looks up a live session (`sessions` table). Suspended users are rejected.
2. Routes that touch an event call `requireOwnedEvent`, `requireOwnedDesign`, `requireOwnedGuest`, etc. (`src/lib/access.ts`). Ownership is checked against the event owner or an event member role; anything else returns `404` rather than leaking existence.
3. Input is parsed with small helpers in `src/lib/http.ts` (`readJson`, `requireString`, `optionalString`) and validated. Field errors are returned as `422 { message, errors: { field: "..." } }`.
4. `HttpError` carries the status code; `errorResponse` serialises it. Unexpected errors are logged as `[api] unhandled error` and return a generic `500`.

The `(app)` route group has a server layout (`src/app/(app)/layout.tsx`) that redirects to `/login` when no session exists. That is a UX guard only — every API route still authorises independently.

## Data model

Tables in `src/lib/schema.sql` (SQLite):

- **Accounts:** `users`, `user_profiles` (organisation, locale, timezone, currency), `sessions`, `settings`.
- **Templates:** `template_categories`, `templates` (design JSON, preview slug, premium flag, status, version).
- **Events:** `events` (type, date, venue, status, cover/design pointers), `event_sessions` (ceremonies with their own dates/venues), `event_members` (future collaborator roles), `event_designs` (versioned design documents).
- **Guests:** `guests` (name, salutation, phone E.164, email, guest count, relation, language, notes, custom variables JSON, RSVP status), `guest_groups`, `consent_records` (explicit WhatsApp opt-in / opt-out history; a phone number alone is never consent).
- **Imports:** `excel_imports`, `excel_import_rows` (raw row, mapped fields, normalised values, validation errors, final status).
- **Invitations & rendering:** `invitations` (one per guest + design + design version, status, guest count, RSVP status), `invitation_versions` (snapshot of design + variables per version), `design_assets`, `event_files` (uploaded PDFs/images used as artwork or backgrounds).
- **Sharing:** `share_events` (manual share trail: `prepared` → `share_opened` → `user_marked_sent`, or `download_only`; channel `whatsapp_manual`), `message_campaigns`, `message_logs` (only written by the WhatsApp provider layer), `whatsapp_accounts`, `whatsapp_templates`, `webhook_events`.
- **RSVP:** `rsvp_tokens` (SHA-256 hash of the token, guest/invitation link, expiry, status), `rsvp_responses` (response, party size, note).
- **Money:** `plans`, `subscriptions`, `payments`, `refunds`, `credit_transactions` (append-only ledger; `addCredits` in `db.ts`).
- **Platform:** `notifications`, `activity_logs`, `jobs`, `ai_generations`.

## Credits

- Every sign-up gets 20 credits (`users.credits` + a matching `credit_transactions` row).
- Adding a premium template to an event costs 5 credits.
- Generating cards costs **1 credit per generated card**; if a card fails to render, its credit is refunded. `POST /api/events/:id/generate` deducts up front for the cards it will attempt and the job refunds failures.
- Re-running generation skips guests that already have a current generated card unless `regenerate: true`.

## Personalisation & render pipeline

1. A design is a JSON document (`schemaVersion: 1`) with a canvas size, background and an array of layers (text, shape, image). Text can reference variables such as `{{guest_name}}`, `{{event_name}}`, `{{salutation}}` and any custom guest variable.
2. `POST /api/events/:id/generate` creates a `jobs` row and returns immediately. An in-process runner (`src/lib/jobs.ts`) picks up the job on the next tick and, for each eligible guest, calls `ensureInvitation` (keyed by event, guest, design and design version) and renders:
   - `satori` turns a React element tree into SVG (fonts loaded from `assets/fonts`),
   - `sharp` rasterises to PNG and, on request, JPG,
   - `pdf-lib` wraps the JPEG into a PDF.
   Files are written to `data/invitations/<invitationId>/invitation-<id>-v<version>.{png,jpg,pdf}` and recorded in `invitation_versions`.
3. `GET /api/jobs/:id` is polled by the UI for progress. Because the runner is in-process, a server restart mid-job leaves the job `running`; the UI lets the host start a new generation, which skips already-generated cards.
4. Downloads are served by `GET /api/invitations/:id/download?format=png|jpg|pdf` after an ownership check — generated files are never in `public/`.

The editor additionally offers browser-side export (`src/lib/export-client.ts` using `html-to-image` + `jspdf`) for quick WYSIWYG downloads of the current design; server rendering is what produces guest-personalised cards.

## RSVP

- `ensureRsvpToken` creates a token for an invitation: token = base64url(HMAC-SHA256(invitation scope, secret)), and only `sha256(token)` is stored in `rsvp_tokens`. The secret comes from `APP_SECRET` or is generated once and stored in `settings`.
- Public page `/rsvp/[token]` (and API `/api/rsvp/:token`) works without login. `GET` returns event details (name, dates, venue), the guest's name, allowed party size and any existing response. `POST` accepts `attending` | `maybe` | `declined`, an optional party size capped at the invitation's allowed count, and an optional note. Invalid tokens → 404; closed/expired invitations → 410.
- A response updates the invitation/guest `rsvp_status`, records an `rsvp_responses` row and creates a notification for the host.

## Auth & security

- Passwords: scrypt (`crypto.scryptSync`) with per-user salt; verification is constant-time.
- Sessions: `randomToken` stored as SHA-256 hash in `sessions`; cookie `mp_session` is `HttpOnly`, `SameSite=Lax`, `Secure` when `APP_URL` is HTTPS. Logout deletes the session; suspending a user deletes their sessions.
- Uploads: extension allow-list plus magic-byte sniffing; stored with random prefixes outside `public/`; served through `/api/assets/:id` and `/api/files/:id` with explicit `Content-Type` and `Content-Disposition`.
- Design normalisation (`normalizeDesign`) strips unsafe image sources — only `/api/assets/:id` and `/api/files/:id` URLs survive.
- Webhooks verify signatures before writing: Razorpay `X-Razorpay-Signature` HMAC-SHA256 with `RAZORPAY_WEBHOOK_SECRET`; WhatsApp subscription handshake with `WHATSAPP_WEBHOOK_VERIFY_TOKEN`.
- Manual WhatsApp shares never write to `message_logs` and are never displayed as delivered.

## Jobs

`jobs` rows hold `type`, `status`, `progress_json` and payload. The runner (`src/lib/jobs.ts`) is a simple `setTimeout`-driven loop that marks stale `running` jobs, processes `generate_invitations` jobs and updates progress after each card. This is deliberately minimal: for a multi-instance deployment replace it with a real queue (see below).

## Blueprint vs this implementation

| Blueprint (production target) | This MVP | Migration path |
| --- | --- | --- |
| Laravel (PHP) API | Next.js route handlers + TypeScript domain modules in `src/lib` | Route contracts are thin; port `src/lib` logic or keep this app as the API |
| MySQL | SQLite via `node:sqlite` (`data/maroprasang.db`) | Schema in `src/lib/schema.sql` is standard SQL with minor dialect tweaks |
| Redis queues | In-process `setTimeout` job runner | Swap `src/lib/jobs.ts` for a queue worker; `jobs` table already tracks state |
| S3 / object storage | Local `data/` folders behind authorised download routes | Replace the storage helpers in `jobs.ts` / upload routes |
| Flutter mobile app | Not included — responsive web UI | Same JSON API |
| WordPress marketing site | Not included — public landing page lives in this app (`src/app/page.tsx`) | Keep or replace independently |
| AI provider | Local rules engine (`local-rules`, labelled simulated) | Implement a provider behind the `ai.ts` functions |
| WhatsApp | Manual shares + mock provider + official Cloud API adapter | Set credentials and connect the account |
| Razorpay | Mock checkout + live order/webhook adapter | Set keys and webhook secret |

## Known limitations

- The job runner is in-process and not durable across restarts; there is no retry/backoff beyond refunding failed cards.
- SQLite in WAL mode is fine for a single server instance; it is not a clustered database.
- Live WhatsApp Cloud API and Razorpay paths are implemented but untested here (no credentials / public webhook URL). The mock provider is what all tests and the smoke run exercise.
- The browser-side export is a convenience; the server-rendered cards are the source of truth for personalisation.
- There is no email delivery, password-reset flow, or multi-user event collaboration UI yet (`event_members` exists in the schema).
- `data/` and `.env.local` are git-ignored; this workspace is not a git repository, so nothing is committed.
