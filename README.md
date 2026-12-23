# MaroPrasang · મારો પ્રસંગ

**“Har Prasang, Ab Digital!”** — an AI-assisted invitation studio for Indian celebrations: pick a template, personalise it for every guest from Excel/CSV, export print-ready PNG/JPG/PDF cards, collect RSVPs, and share on WhatsApp manually or through the official Cloud API.

This repository is a **self-contained web MVP** built with Next.js 16 (App Router) + TypeScript, an embedded SQLite database (`node:sqlite`) and local file storage. It runs with zero external services; AI, payments and WhatsApp each have a clearly labelled simulated mode and a live adapter boundary that activates when credentials are provided.

> **Production stack note:** the original blueprint targets Laravel + MySQL + Redis + Flutter + WordPress. That stack is **not** implemented here — this repo is a single deployable web application that covers the same MVP scope. See [docs/architecture.md](docs/architecture.md) for how each piece maps to the blueprint.

---

## Quick start

Requirements: Node.js 24+ (uses the built-in `node:sqlite` module).

```bash
npm install
npm run dev          # http://localhost:3000
```

The database is created and seeded automatically on first request under `data/`. No `.env` is needed.

Demo accounts (seeded):

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| Host | `demo@maroprasang.in` | `demo1234` | Riya Mehta · 120 credits · 2 events with guests |
| Platform admin | `admin@maroprasang.in` | `admin1234` | Super admin · admin console at `/admin` |

New sign-ups receive 20 free credits.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 3000 |
| `npm run build` / `npm run start` | Production build and server |
| `npm run lint` | TypeScript check (`tsc --noEmit`) |
| `npm test` | Unit + integration tests (40 tests, temp database) |
| `npm run db:reset` | Deletes the database **and** generated/uploaded artifacts under `data/`, then re-seeds the demo data |

> `npm run db:reset` is destructive: it removes `data/maroprasang.db` and the derived folders `data/invitations`, `data/imports`, `data/uploads` beside it.

---

## What's included

### Accounts & dashboard
- Email/phone + password sign-up and login, server-side sessions in an `HttpOnly` cookie, suspended-account handling.
- Dashboard with credit balance, guest/RSVP/render stats, upcoming events and recent RSVP responses.

### Events
- Create events for weddings, engagements, haldi/mehndi, griha-arambh (gruha pravesh), naming/baby celebrations, birthdays, anniversaries, corporate summits and more; each event can have multiple sessions (ceremonies) with dates and venues.
- Archive / restore / permanently delete (with confirmation); ownership is enforced server-side on every route.

### Templates & visual editor
- 10 seeded templates (royal violet, ivory royal, haldi bloom, blush engagement, pastel bloom, midnight gala, griha-arambh, little star, sneh sammelan, executive summit) with static preview images and English / Gujarati / Hindi font support (Cinzel, Cormorant Garamond, Playfair Display, Poppins, Great Vibes, Noto Sans Gujarati, Noto Serif Devanagari).
- Free-form canvas editor: add/move/resize/edit text, shapes, ornaments and uploaded images; layers, alignment guides, grids, palettes, AI restyle concepts and AI wording suggestions.
- Design documents are versioned JSON; publishing a changed design bumps its version so guest cards can be regenerated.
- Premium templates cost credits when added to an event.

### Guests & imports
- Add guests one by one or bulk paste; phone numbers normalised to E.164 with Indian default.
- Excel (`.xlsx`) and CSV import with automatic column mapping, per-row validation, an error report and a confirm step. Imported rows can be edited before confirmation.
- Per-guest fields: name, salutation, phone, email, guest count, relation/group, language, notes, plus arbitrary custom variables (`{{variable}}`) used in designs.

### Personalised renders
- Server-side rendering with `satori` → SVG → `sharp` → PNG/JPG, and `pdf-lib` for PDF output.
- Generation runs as an asynchronous job (per event) that produces one card per guest, records credit usage (1 credit per generated card, refunded if a card fails) and stores version history per invitation.
- Downloads: PNG, JPG and PDF per invitation; browser-side export is also available from the editor (`html-to-image` + `jsPDF`).
- Uploaded PDFs/images can be imported as background artwork; all stored files are served only through authorised API routes, never from a public folder.

### Manual WhatsApp sharing & campaigns
- Record opt-in explicitly per guest — a phone number alone is **never** treated as consent.
- Manual sharing flow: prepare a message + card, open a `wa.me` link or download the card, then mark it as sent yourself. These are logged in `share_events` with statuses `prepared`, `share_opened`, `user_marked_sent`, `download_only` and are kept **separate** from WhatsApp delivery logs.
- Campaigns send through a connected WhatsApp account only (official Meta Cloud API), to opted-in guests who have a generated card. With no credentials, a **simulated** mock provider is used and clearly labelled. WhatsApp Web and unofficial libraries are never used.
- Public RSVP page (`/rsvp/<token>`): guests confirm attending / maybe / declined, choose party size (capped by their invitation's guest allowance) and leave a note; hosts see responses on the dashboard and event pages. Tokens are opaque, HMAC-derived and only stored hashed.

### Credits, plans & payments
- Credit packs: 50 / 150 / 500 credits (₹199 / ₹499 / ₹1,499). Plans: Free (20 credits, ₹0), Starter (60, ₹99), Premium (200, ₹299), Business (1,000, ₹999).
- Mock checkout settles instantly and is labelled **simulated**. A live Razorpay adapter (order creation + signed webhook verification) activates when keys are set.

### Admin console (`/admin`)
- Platform overview (users, events, generated cards, simulated vs recorded metrics), user management (role changes, suspend / reactivate), payments ledger and template management (publish / archive / premium toggle). Non-admin users get a friendly access-denied screen; the payments tab is limited to super-admins and finance admins.

---

## Simulated vs live

| Capability | Default (no config) | With credentials | Where it's labelled |
| --- | --- | --- | --- |
| AI wording & design concepts | `local-rules` generator from curated phrase banks and palettes · **simulated**, 0 credits | Not implemented — plug your own provider behind the adapter | Editor AI panel, response `simulated: true` |
| WhatsApp sending | Mock provider · **simulated** statuses and `mock.wamid.*` ids | Official Meta WhatsApp Cloud API (`WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`) | WhatsApp page, campaign detail |
| Payments | Mock checkout · settles instantly · **simulated** | Razorpay orders + signed webhooks | Billing page, payments ledger |
| Manual WhatsApp shares | Always user-reported (`user_marked_sent`), never shown as provider-delivered | same | Invitations & campaign pages |
| RSVP, guests, renders, imports, credits, admin | Fully functional locally | — | — |

The live Cloud API and Razorpay paths are implemented but **were not exercised against real credentials** in this environment (no public webhook URL / keys available). See [docs/providers-and-mocks.md](docs/providers-and-mocks.md) for the details and the exact env vars.

---

## Configuration

Copy `.env.example` to `.env.local` and fill in only what you need. With nothing set, everything runs in simulated mode and the app generates a local signing secret stored in the database.

| Variable | Purpose |
| --- | --- |
| `APP_URL` | Public base URL used for RSVP links and share messages (default `http://localhost:3000`) |
| `DATABASE_PATH` | SQLite file location (default `./data/maroprasang.db`) |
| `APP_SECRET` | Secret for HMAC-derived tokens (RSVP links etc.). Set a long random value in production so tokens survive DB resets |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Enable the official Cloud API provider |
| `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_DISPLAY_PHONE` | Optional metadata shown on the WhatsApp page |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | Verify-token for the `/api/webhooks/whatsapp` subscription handshake |
| `WHATSAPP_GRAPH_VERSION` | Graph API version (default `v23.0`) |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Enable live Razorpay checkout (all three Razorpay vars are required together) |
| `RAZORPAY_WEBHOOK_SECRET` | Verifies `X-Razorpay-Signature` on `/api/webhooks/payments/razorpay` |

Generated invitations, uploads and imports are written under `./data/...` relative to the folder the server is started from. Always run the app from the project root.

---

## Security notes

- Sessions use random tokens stored hashed in SQLite and sent as `HttpOnly`, `SameSite=Lax` cookies.
- Passwords are hashed with scrypt; webhook signatures use timing-safe comparison.
- Every event, design, guest, invitation, import, file, campaign and payment route checks ownership (or an admin role) server-side and returns `404` for resources the caller doesn't own.
- Uploaded assets are validated by extension + magic bytes, stored outside `public/`, served with safe content types through `/api/assets/:id` and `/api/files/:id`, and design documents only accept same-origin `/api/...` image sources.
- RSVP links use unguessable tokens; only their SHA-256 hash is stored.
- Admin campaign read access is intentionally broader than ownership for oversight; regular users cannot read other users' campaigns.
- Never commit `.env.local` or real credentials.

---

## Project layout

```
src/
  app/
    (auth)/login, register            public auth pages
    (app)/...                         host area: dashboard, events, editor, guests,
                                      import, invitations, campaigns, templates,
                                      billing, whatsapp, settings, admin
    rsvp/[token]                      public RSVP page
    api/...                           REST API routes (see docs/architecture.md)
    globals.css                       design system
  components/                         UI primitives (buttons, cards, fields, modals…)
  lib/                                domain logic: auth, db, schema.sql, seed, design,
                                      render, jobs, imports, whatsapp, billing, ai,
                                      crypto, phone, access, http helpers
assets/fonts/                         fonts used by the server renderer (Satori)
public/templates/*.png                static template previews
scripts/reset-db.ts                   database + artifact reset
tests/                                node:test suites (phone, imports, design, security, ai, domain)
docs/                                 architecture and provider documentation
data/                                 local SQLite DB + generated artifacts (git-ignored)
```

API responses use `{ "data": ..., "meta": { "request_id": ... } }` on success and `{ "message": ..., "errors"?: { field: string }, "meta": ... }` on failure.

---

## Testing

```bash
npm test          # 40 unit + integration tests against a temporary database
npm run lint      # TypeScript
npm run build     # production build
```

The integration suite drives the real route handlers (auth, ownership/404 behaviour, guest CRUD, imports, design versioning, generation jobs and credit accounting, manual shares, RSVP tokens, AI local rules, mock WhatsApp/checkout flows).

---

## Docs

- [docs/architecture.md](docs/architecture.md) — data model, request flow, modules, and how this maps to the blueprint's production stack.
- [docs/providers-and-mocks.md](docs/providers-and-mocks.md) — AI, WhatsApp and payments: what is simulated, what is live, and how to switch.
