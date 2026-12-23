# Providers, mocks and going live

MaroPrasang never pretends an integration is live when it isn't. Every external capability has two states — **simulated/default** and **live (credentials required)** — and the API responses and UI label which one is active (`simulated: true`, “Mock mode (simulated)”, provider ids like `mock.wamid.*`).

| Capability | Default mode | Live mode | Code |
| --- | --- | --- | --- |
| AI wording & design concepts | `local-rules` / `maroprasang-local-v1`, `simulated: true`, 0 credits | not included — bring your own | `src/lib/ai.ts` |
| WhatsApp sending | Mock provider (simulated statuses) | Official Meta WhatsApp Cloud API | `src/lib/whatsapp.ts` |
| Payments | Mock checkout, instant settlement, labelled simulated | Razorpay orders + signed webhook | `src/lib/billing.ts` |
| Manual WhatsApp shares | Always user-reported | same | `api/invitations/[id]/manual-share`, `api/events/[id]/campaigns` |

---

## 1. AI wording & design

**What it is.** A deterministic, local rules engine. `generateWording()` fills curated phrase banks (English, Gujarati, Hindi) with the event's real details (names, date, venue, tone) and returns three suggestions. `generateDesignConcept()` restyles an existing design document using curated palettes and font pairings and returns notes explaining the choice.

**Contract.**

- `POST /api/events/:id/ai/wording` with `{ kind, tone?, language? }` → `{ suggestions: string[], provider: "local-rules", model: "maroprasang-local-v1", simulated: true, note }`. Free (0 credits). The result is logged in `ai_generations`.
- `POST /api/events/:id/ai/design` with `{ brief, base_design? }` → `{ concept: { design, palette: { key, label, accent }, notes }, provider, model, simulated: true, note }`. The route is preview-only and never modifies the saved design: `base_design` (optional) is restyled, otherwise the event's latest design is used, else the first published template. The editor applies a concept only when the host saves it explicitly.

**In the UI.** The editor's AI panel shows a “Simulated” badge and the note explaining that suggestions come from local phrase banks/palettes and should be edited before use. Nothing is sent to an external AI service.

**Going live.** Replace the bodies of `generateWording` and `generateDesignConcept` with a provider call (or add a new module and dispatch on an env var), keep the same return shape, change `provider` / `model` / `simulated`, and add credit metering in the route if desired. Also return `safeImageSrc`-compatible image URLs only (`/api/assets/:id`, `/api/files/:id`) — remote URLs are stripped by `normalizeDesign`.

---

## 2. WhatsApp

MaroPrasang uses **only** the official WhatsApp Business Cloud API (Meta Graph API) for automated sending. WhatsApp Web automation and unofficial libraries are deliberately not used, and manual shares are never reported as provider-delivered.

### 2.1 Manual sharing (always available, no account needed)

`POST /api/invitations/:id/manual-share` with `{ action }` records what the host did in `share_events`:

| `action` | Stored status | Meaning |
| --- | --- | --- |
| `prepare` (default) | `prepared` | Message text prepared, a `wa.me` link generated |
| `share_opened` | `share_opened` | The host opened the share link |
| `download_only` | `download_only` | The host downloaded the card to share it themselves |
| `user_marked_sent` | `user_marked_sent` | The host confirmed they sent it |

All rows use channel `whatsapp_manual` and **never** create `message_logs` rows. Admin and host dashboards count “manually marked sent” separately from WhatsApp provider statuses.

### 2.2 Accounts

- `GET /api/integrations/whatsapp/status` → current account and whether Cloud API env vars are configured.
- `POST /api/integrations/whatsapp/connect` with `{ mode: "mock" }` connects the simulated provider; `{ mode: "cloud_api" }` requires `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`, otherwise it returns `422`.
- `POST /api/integrations/whatsapp/disconnect`.

### 2.3 Mock provider (default)

When an account is connected in `mock` mode, campaigns still exercise the full pipeline: eligibility checks, `message_logs` rows, status transitions. The provider returns synthetic message ids (`mock.wamid.*`) and advances statuses `sent → delivered → read` on timers. Everything is labelled as simulated in the API (`provider: "mock"`, `simulated: true`) and the UI.

### 2.4 Campaigns

- `POST /api/events/:id/campaigns` with `{ name, template_name?, design_id?, guest_ids? }` requires a connected account and at least one **eligible** guest. A guest is eligible only with:
  1. a valid E.164 phone number,
  2. a **recorded WhatsApp opt-in** (`guests.whatsapp_opt_in` backed by `consent_records`) — never inferred from having a phone number,
  3. a generated invitation card for the event's current design.
  Non-eligible guests are excluded and reported; if none are eligible the request returns `422`.
- `POST /api/campaigns/:id/action` with `{ action: "start" | "pause" | "resume" | "cancel" }`. Starting requires a connected account.
- `GET /api/campaigns/:id` → campaign, per-guest logs and a status summary. Owners can read their own campaigns; admins can read any campaign for oversight; other users get `404`.

### 2.5 Cloud API provider

`CloudApiProvider` is selected when the connected account has `mode: "cloud_api"`. It posts to the Meta Graph API using `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` and `WHATSAPP_GRAPH_VERSION` (default `v23.0`), and maps provider statuses back into `message_logs`.

Webhook endpoint: `GET/POST /api/webhooks/whatsapp`

- `GET` implements the subscription handshake: `hub.mode=subscribe` + `hub.verify_token` must equal `WHATSAPP_WEBHOOK_VERIFY_TOKEN`; the challenge is echoed.
- `POST` records incoming status events in `webhook_events` and updates matching `message_logs` by provider message id.

**Not verified here:** no live token or public webhook URL was available in this environment, so the Cloud API send path and webhook verification are implemented but untested against Meta. Test with a sandbox phone number before relying on them.

**Environment variables**

| Variable | Required for Cloud API |
| --- | --- |
| `WHATSAPP_ACCESS_TOKEN` | yes |
| `WHATSAPP_PHONE_NUMBER_ID` | yes |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | optional (metadata) |
| `WHATSAPP_DISPLAY_PHONE` | optional (metadata) |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | yes, to subscribe the webhook |
| `WHATSAPP_GRAPH_VERSION` | optional, default `v23.0` |

---

## 3. Payments & credits

### 3.1 Catalogue

- **Credit packs:** `credits-50` (₹199), `credits-150` (₹499), `credits-500` (₹1,499).
- **Plans:** `free` (₹0, 20 credits), `starter` (₹99, 60 credits), `premium` (₹299, 200 credits), `business` (₹999, 1,000 credits).

Credits are stored on `users.credits` and every change is appended to `credit_transactions` (`addCredits` in `src/lib/db.ts`). Generation refunds credits for failed cards.

### 3.2 Checkout

`POST /api/billing/checkout` with `{ plan_slug?, pack_slug?, provider?: "mock" | "razorpay" }` (omit `provider` for mock).

- **Mock (default):** payment is created and settled immediately (`status: "paid"`, `simulated: true`, HTTP `201`), credits are granted, a `payments` row and an `activity_logs` entry are written. The billing page labels the result as a simulated payment.
- **Razorpay:** selected with `provider: "razorpay"`. Requires all of `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`; without them the route returns `422` and grants nothing. With them it creates a Razorpay order and returns the checkout payload for the browser to open Razorpay Checkout (`checkout.js`, loaded on demand). Credits are granted only when the signed webhook confirms payment.

**Webhook:** `POST /api/webhooks/payments/razorpay` verifies `X-Razorpay-Signature` (HMAC-SHA256 of the raw body with `RAZORPAY_WEBHOOK_SECRET`, timing-safe compare), marks the payment paid/captured and grants the plan credits or pack credits idempotently; duplicate events are ignored via `webhook_events`.

**Not verified here:** the live Razorpay order and webhook flow could not be exercised against real keys or a public URL. The mock path and the “unconfigured → 422, no credits granted” guard are covered by tests.

### 3.3 Other billing routes

- `GET /api/billing/plans` — plans, credit packs and current subscription.
- `GET /api/billing/summary` — balance, recent credit transactions, payments and subscription.

---

## 4. Checklist for switching to live services

1. Set `APP_URL` to the public HTTPS URL and `APP_SECRET` to a long random value.
2. Move to a persistent deployment with a shared database and object storage (see `docs/architecture.md` for the blueprint mapping); the in-process job runner is not durable across restarts.
3. **WhatsApp:** set the five Cloud API env vars, configure the webhook to `https://<host>/api/webhooks/whatsapp`, connect the account from `/whatsapp` in `cloud_api` mode, and send a test campaign to an opted-in number.
4. **Razorpay:** set the three Razorpay env vars, configure the webhook to `https://<host>/api/webhooks/payments/razorpay`, and complete a test payment in Razorpay test mode.
5. **AI:** implement a real provider behind `src/lib/ai.ts` and update the UI label/credits if you charge for it.
6. Keep the manual-share reporting separate from provider delivery logs, and keep opt-in explicit.
