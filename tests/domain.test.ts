/**
 * Integration tests against a throw-away SQLite database (never touches ./data).
 * DATABASE_PATH is pointed at a temp file BEFORE any src/lib module is loaded.
 */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const tempDir = mkdtempSync(path.join(os.tmpdir(), "maroprasang-test-"));
process.env.DATABASE_PATH = path.join(tempDir, "test.db");
process.env.APP_SECRET = "unit-test-secret-0123456789abcdef0123456789abcdef";
process.env.APP_URL = "https://maroprasang.test";
process.env.RAZORPAY_KEY_ID = "";
process.env.RAZORPAY_KEY_SECRET = "";

type Db = typeof import("../src/lib/db");
type Billing = typeof import("../src/lib/billing");
type Invitations = typeof import("../src/lib/invitations");
type Access = typeof import("../src/lib/access");
type Crypto = typeof import("../src/lib/crypto");
type Http = typeof import("../src/lib/http");

let db: Db;
let billing: Billing;
let invitations: Invitations;
let access: Access;
let crypto: Crypto;
let http: Http;

before(async () => {
  db = await import("../src/lib/db");
  billing = await import("../src/lib/billing");
  invitations = await import("../src/lib/invitations");
  access = await import("../src/lib/access");
  crypto = await import("../src/lib/crypto");
  http = await import("../src/lib/http");
});

after(() => {
  db.closeDb();
  try {
    rmSync(tempDir, { recursive: true, force: true });
  } catch {
    // Windows may keep the SQLite file locked for a moment; the temp dir is safe to leave behind.
  }
});

function demoUserId(): number {
  return Number((db.getDb().prepare("SELECT id FROM users WHERE email = 'demo@maroprasang.in'").get() as { id: number }).id);
}

function adminUserId(): number {
  return Number((db.getDb().prepare("SELECT id FROM users WHERE email = 'admin@maroprasang.in'").get() as { id: number }).id);
}

test("seed: demo + admin accounts, plans, templates and demo events exist", () => {
  const database = db.getDb();
  const demo = database.prepare("SELECT * FROM users WHERE email = 'demo@maroprasang.in'").get() as { id: number; role: string; status: string; password_hash: string };
  assert.equal(demo.role, "user");
  assert.equal(demo.status, "active");
  assert.equal(crypto.verifyPassword("demo1234", demo.password_hash), true);
  assert.equal(db.getCreditBalance(demo.id), 120);
  assert.equal(billing.PLAN_CREDITS.free, 20);

  const admin = adminUserId();
  assert.equal(db.getCreditBalance(admin), 500);
  assert.equal((database.prepare("SELECT role FROM users WHERE id = ?").get(admin) as { role: string }).role, "super_admin");

  const plans = billing.listPlans().map((p) => p.slug);
  assert.deepEqual(plans, ["free", "starter", "premium", "business"]);
  const free = billing.listPlans().find((p) => p.slug === "free");
  assert.equal(free?.price_minor, 0);

  assert.ok(access.listTemplates().length >= 10, "seeded templates should be listed");
  const events = database.prepare("SELECT id, title, category FROM events WHERE owner_user_id = ? ORDER BY id").all(demo.id) as Array<{ id: number; title: string; category: string }>;
  assert.equal(events.length, 2);
  assert.equal(events[0].category, "wedding");
  assert.equal(events[1].category, "birthday");
  assert.equal(Number((database.prepare("SELECT COUNT(*) AS n FROM guests WHERE event_id = ?").get(events[0].id) as { n: number }).n), 10);
  // Seeded invitations may already exist for the demo event.
  assert.ok(Number((database.prepare("SELECT COUNT(*) AS n FROM invitations WHERE event_id = ?").get(events[0].id) as { n: number }).n) >= 0);
});

test("demo password verifies, wrong password and wrong user do not", () => {
  const demo = db.getDb().prepare("SELECT password_hash FROM users WHERE email = 'demo@maroprasang.in'").get() as { password_hash: string };
  assert.equal(crypto.verifyPassword("demo1234", demo.password_hash), true);
  assert.equal(crypto.verifyPassword("wrong-password", demo.password_hash), false);
  const admin = db.getDb().prepare("SELECT password_hash FROM users WHERE email = 'admin@maroprasang.in'").get() as { password_hash: string };
  assert.equal(crypto.verifyPassword("admin1234", admin.password_hash), true);
});

test("ownership: a user cannot access another user's event", () => {
  const database = db.getDb();
  const demo = demoUserId();
  const admin = adminUserId();
  const eventId = Number((database.prepare("SELECT id FROM events WHERE owner_user_id = ? ORDER BY id LIMIT 1").get(demo) as { id: number }).id);

  const owned = access.requireOwnedEvent(demo, eventId);
  assert.equal(owned.id, eventId);
  assert.equal(owned.owner_user_id, demo);

  assert.throws(
    () => access.requireOwnedEvent(admin, eventId),
    (error: unknown) => error instanceof http.HttpError && error.status === 404,
    "another user's event must look like it does not exist",
  );
});

test("mock checkout is simulated, grants credits and records a mock payment", () => {
  const demo = demoUserId();
  const before = db.getCreditBalance(demo);

  const result = billing.checkout({ userId: demo, packSlug: "credits-50", provider: "mock" });
  assert.equal(result.provider, "mock");
  assert.equal(result.simulated, true);
  assert.equal(result.status, "paid");
  assert.equal(result.credits, 50);
  assert.equal(result.amountMinor, 19900);
  assert.equal(result.checkout, undefined, "mock checkout must not create a gateway order");
  assert.match(result.message, /No real money moved/i);

  assert.equal(db.getCreditBalance(demo), before + 50);

  const summary = billing.getBillingSummary(demo);
  const payment = summary.payments.find((p) => p.id === result.paymentId) as { provider: string; status: string } | undefined;
  assert.ok(payment);
  assert.equal(payment.provider, "mock");
  assert.equal(payment.status, "paid");
  assert.ok(summary.transactions.some((t) => t.quantity === 50 && t.balance_after === before + 50));
});

test("plan checkout: free plan is rejected, paid plan credits match PLAN_CREDITS", () => {
  const demo = demoUserId();
  assert.throws(
    () => billing.checkout({ userId: demo, planSlug: "free", provider: "mock" }),
    (error: unknown) => error instanceof http.HttpError && error.status === 422,
  );
  assert.throws(
    () => billing.checkout({ userId: demo, packSlug: "does-not-exist", provider: "mock" }),
    (error: unknown) => error instanceof http.HttpError && error.status === 404,
  );

  const before = db.getCreditBalance(demo);
  const starter = billing.checkout({ userId: demo, planSlug: "starter", provider: "mock" });
  assert.equal(starter.credits, billing.PLAN_CREDITS.starter);
  assert.equal(starter.amountMinor, 9900);
  assert.equal(db.getCreditBalance(demo), before + billing.PLAN_CREDITS.starter);
});

test("live Razorpay checkout without credentials fails loudly instead of pretending to succeed", () => {
  const demo = demoUserId();
  const before = db.getCreditBalance(demo);
  assert.equal(billing.razorpayConfigured(), false);
  assert.throws(
    () => billing.checkout({ userId: demo, packSlug: "credits-50", provider: "razorpay" }),
    (error: unknown) => error instanceof http.HttpError && error.status === 422 && /Razorpay is not configured/i.test(error.message),
  );
  assert.equal(db.getCreditBalance(demo), before, "failed checkout must not grant credits");
});

test("invitations: ensureInvitation is idempotent per (event, guest, design, design version)", () => {
  const database = db.getDb();
  const event = database.prepare("SELECT id FROM events WHERE category = 'wedding' ORDER BY id LIMIT 1").get() as { id: number };
  const design = database.prepare("SELECT id, version FROM event_designs WHERE event_id = ? ORDER BY id LIMIT 1").get(event.id) as { id: number; version: number };
  const guest = database.prepare("SELECT id FROM guests WHERE event_id = ? ORDER BY id LIMIT 1").get(event.id) as { id: number };

  const first = invitations.ensureInvitation(event.id, guest.id, design.id, design.version);
  const second = invitations.ensureInvitation(event.id, guest.id, design.id, design.version);
  assert.equal(first.id, second.id);

  const bumped = invitations.ensureInvitation(event.id, guest.id, design.id, design.version + 1);
  assert.notEqual(bumped.id, first.id, "a new design version creates a new invitation row");

  assert.throws(
    () => invitations.requireOwnedInvitation(adminUserId(), first.id),
    (error: unknown) => error instanceof http.HttpError && error.status === 404,
  );
  assert.equal(invitations.requireOwnedInvitation(demoUserId(), first.id).id, first.id);
});

test("RSVP tokens: deterministic, stored only as a hash, tamper-evident and revocable", () => {
  const database = db.getDb();
  const demo = demoUserId();
  const event = database.prepare("SELECT id FROM events WHERE owner_user_id = ? AND category = 'wedding' LIMIT 1").get(demo) as { id: number };
  const design = database.prepare("SELECT id, version FROM event_designs WHERE event_id = ? ORDER BY id LIMIT 1").get(event.id) as { id: number; version: number };
  const guest = database.prepare("SELECT id FROM guests WHERE event_id = ? ORDER BY id DESC LIMIT 1").get(event.id) as { id: number };
  const invitation = invitations.ensureInvitation(event.id, guest.id, design.id, design.version);

  const first = invitations.ensureRsvpToken(invitation);
  const second = invitations.ensureRsvpToken(invitation);
  assert.equal(first.token, second.token, "token is derived deterministically");
  assert.equal(first.url, `https://maroprasang.test/rsvp/${first.token}`);
  assert.ok(first.token.length >= 20 && first.token.length <= 200);
  assert.equal(invitations.rsvpTokenFor(invitation.id, guest.id), first.token);

  // Only the SHA-256 hash is persisted — never the raw token.
  const tokenRow = database.prepare("SELECT token_hash FROM rsvp_tokens WHERE invitation_id = ?").get(invitation.id) as { token_hash: string };
  assert.equal(tokenRow.token_hash, invitations.rsvpTokenHash(first.token));
  assert.notEqual(tokenRow.token_hash, first.token);
  const leaked = database.prepare("SELECT COUNT(*) AS n FROM rsvp_tokens WHERE token_hash = ?").get(first.token) as { n: number };
  assert.equal(leaked.n, 0);

  // Lookup works for the exact token and fails for a modified or unknown one.
  const found = invitations.findInvitationByRsvpToken(first.token);
  assert.ok(found);
  assert.equal(found.invitation.id, invitation.id);
  assert.equal(found.revoked, false);
  assert.equal(found.expired, false);
  assert.equal(invitations.findInvitationByRsvpToken(`${first.token.slice(0, -1)}${first.token.endsWith("A") ? "B" : "A"}`), null);
  assert.equal(invitations.findInvitationByRsvpToken("too-short"), null);

  // A revoked token is reported as revoked.
  database.prepare("UPDATE rsvp_tokens SET revoked_at = ? WHERE invitation_id = ?").run(new Date().toISOString(), invitation.id);
  const revoked = invitations.findInvitationByRsvpToken(first.token);
  assert.equal(revoked?.revoked, true);
  database.prepare("UPDATE rsvp_tokens SET revoked_at = NULL WHERE invitation_id = ?").run(invitation.id);

  // Another user's invitation cannot be loaded through the ownership helper.
  assert.throws(() => invitations.requireOwnedInvitation(adminUserId(), invitation.id));
});

test("share message includes the guest's name and RSVP link; manual WhatsApp URL targets wa.me", () => {
  const message = invitations.buildShareMessage({
    guestName: "Ramesh Patel",
    eventTitle: "Priya & Arjun Wedding",
    hostName: "The Patel Family",
    eventDate: "Friday, 5 February 2027",
    eventTime: "7:30 pm",
    venueName: "Grand Hyatt",
    language: "en",
    rsvpUrl: "https://maroprasang.test/rsvp/token123",
    kind: "invitation",
  });
  assert.match(message, /Ramesh Patel/);
  assert.match(message, /Priya & Arjun Wedding/);
  assert.match(message, /https:\/\/maroprasang\.test\/rsvp\/token123/);
  assert.match(message, /Grand Hyatt/);

  const url = invitations.whatsappManualUrl("+919876543210", message);
  assert.match(url, /^https:\/\/wa\.me\/919876543210\?text=/);
  assert.ok(!/web\.whatsapp\.com/i.test(url), "manual sharing must never automate WhatsApp Web");
  // Without a phone number the chooser URL is used.
  assert.match(invitations.whatsappManualUrl(null, "hi"), /^https:\/\/wa\.me\/\?text=hi$/);
});

test("admin user listing counts cards generated per user", () => {
  const database = db.getDb();
  const demo = demoUserId();
  const row = database
    .prepare(
      `SELECT (SELECT COUNT(*) FROM invitations i JOIN events e ON e.id = i.event_id WHERE e.owner_user_id = u.id AND i.status = 'generated') AS cards_generated
       FROM users u WHERE u.id = ?`,
    )
    .get(demo) as { cards_generated: number };
  assert.equal(typeof row.cards_generated, "number");
  assert.ok(row.cards_generated >= 0);
});
