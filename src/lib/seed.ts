import type { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./crypto";
import { SEED_TEMPLATES, TEMPLATE_CATEGORIES, TEMPLATE_CATEGORIES as CATEGORIES } from "./templates";
import { nowIso } from "./utils";

type Row = Record<string, unknown>;

function count(db: DatabaseSync, table: string): number {
  const row = db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get() as { c: number };
  return Number(row.c);
}

export function seedDatabase(db: DatabaseSync): void {
  if (count(db, "template_categories") === 0) seedTemplateLibrary(db);
  if (count(db, "plans") === 0) seedPlans(db);
  if (count(db, "users") === 0) seedDemoAccounts(db);
  db.prepare("INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)").run(
    "platform.announcement",
    JSON.stringify({ text: "Har Prasang, Ab Digital!", active: true }),
    nowIso(),
  );
}

function seedTemplateLibrary(db: DatabaseSync): void {
  const ts = nowIso();
  const insertCategory = db.prepare(
    "INSERT INTO template_categories (name, slug, description, status, sort_order) VALUES (?, ?, ?, 'active', ?)",
  );
  CATEGORIES.forEach((category, index) => {
    insertCategory.run(category.name, category.slug, category.description, index + 1);
  });
  const categories = db.prepare("SELECT id, slug FROM template_categories").all() as Array<{ id: number; slug: string }>;
  const categoryId = new Map(categories.map((c) => [c.slug, Number(c.id)]));

  const insertTemplate = db.prepare(`
    INSERT INTO templates (slug, category_id, name, description, design_json, version, status, is_premium, aspect, tags_json, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 1, 'published', ?, ?, ?, ?, ?)
  `);
  for (const template of SEED_TEMPLATES) {
    insertTemplate.run(
      template.slug,
      categoryId.get(template.category) ?? categories[0].id,
      template.name,
      template.description,
      JSON.stringify(template.design),
      template.isPremium ? 1 : 0,
      template.aspect,
      JSON.stringify(template.tags),
      ts,
      ts,
    );
  }
}

function seedPlans(db: DatabaseSync): void {
  const plans: Array<[string, string, number, string, string[], number]> = [
    [
      "free",
      "Free",
      0,
      "forever",
      ["2 active events", "20 AI credits on signup", "Basic templates", "Up to 25 guests per event", "Manual WhatsApp sharing"],
      1,
    ],
    [
      "starter",
      "Starter",
      9900,
      "event",
      ["Everything in Free", "Premium templates for one event", "Up to 150 guests", "150 personalised cards", "PDF, PNG & JPG exports", "60 AI credits"],
      2,
    ],
    [
      "premium",
      "Premium",
      29900,
      "event",
      ["Everything in Starter", "Up to 500 guests", "500 personalised cards", "AI invitation suite", "RSVP page & QR-ready link", "200 AI credits"],
      3,
    ],
    [
      "business",
      "Business",
      99900,
      "month",
      ["Up to 25 active events", "Up to 5,000 guests per event", "Official WhatsApp Business integration", "WhatsApp campaign reports", "Team-ready audit logs", "1,000 AI credits per month"],
      4,
    ],
  ];
  const insert = db.prepare(
    "INSERT INTO plans (slug, name, price_minor, currency, billing_period, features_json, status, sort_order) VALUES (?, ?, ?, 'INR', ?, ?, 'active', ?)",
  );
  for (const [slug, name, price, period, features, order] of plans) {
    insert.run(slug, name, price, period, JSON.stringify(features), order);
  }
}

function seedDemoAccounts(db: DatabaseSync): void {
  const ts = nowIso();
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, phone, password_hash, role, status, email_verified_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?)
  `);
  const insertProfile = db.prepare(`
    INSERT INTO user_profiles (user_id, country_code, locale, timezone, currency, organization, created_at, updated_at)
    VALUES (?, 'IN', 'en', 'Asia/Kolkata', 'INR', ?, ?, ?)
  `);
  const insertCredit = db.prepare(`
    INSERT INTO credit_transactions (user_id, event_id, type, quantity, description, reference_type, reference_id, balance_after, created_at)
    VALUES (?, NULL, 'grant', ?, ?, 'seed', ?, ?, ?)
  `);

  const demoId = Number(
    insertUser.run(
      "Riya Mehta",
      "demo@maroprasang.in",
      "+919900000001",
      hashPassword("demo1234"),
      "user",
      ts,
      ts,
      ts,
    ).lastInsertRowid,
  );
  insertProfile.run(demoId, "Mehta Events & Family", ts, ts);
  insertCredit.run(demoId, 120, "Welcome credits (demo account)", "welcome", 120, ts);

  const adminId = Number(
    insertUser.run(
      "Platform Admin",
      "admin@maroprasang.in",
      "+919900000002",
      hashPassword("admin1234"),
      "super_admin",
      ts,
      ts,
      ts,
    ).lastInsertRowid,
  );
  insertProfile.run(adminId, "MaroPrasang", ts, ts);
  insertCredit.run(adminId, 500, "Admin demo credits", "welcome", 500, ts);

  const categoryRows = db.prepare("SELECT id, slug FROM template_categories").all() as Array<{ id: number; slug: string }>;
  const templateRows = db.prepare("SELECT id, slug, design_json, version FROM templates").all() as Array<{
    id: number;
    slug: string;
    design_json: string;
    version: number;
  }>;
  const templateBySlug = new Map(templateRows.map((t) => [t.slug, t]));
  void categoryRows;

  const insertEvent = db.prepare(`
    INSERT INTO events (owner_user_id, title, category, host_name, timezone, event_date, preferred_language, venue_name, venue_address, map_url, rsvp_enabled, rsvp_deadline, max_guest_count, status, created_at, updated_at)
    VALUES (?, ?, 'wedding', ?, 'Asia/Kolkata', ?, 'en', ?, ?, ?, 1, ?, 4, 'active', ?, ?)
  `);

  const weddingId = Number(
    insertEvent.run(
      demoId,
      "Aarav weds Priya",
      "The Mehta & Shah Families",
      "2027-02-14T10:00",
      "The Grand Bhagwati",
      "S.G. Highway, Ahmedabad, Gujarat 380054",
      "https://maps.google.com/?q=The+Grand+Bhagwati+Ahmedabad",
      "2027-01-31T23:59",
      ts,
      ts,
    ).lastInsertRowid,
  );

  const insertSession = db.prepare(
    "INSERT INTO event_sessions (event_id, title, starts_at, ends_at, venue_name, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
  );
  insertSession.run(weddingId, "Ganesh Puja & Haldi", "2027-02-12T09:30", "2027-02-12T13:00", "Mehta Residence, Satellite", 1);
  insertSession.run(weddingId, "Mehndi & Sangeet", "2027-02-13T18:00", "2027-02-13T23:00", "The Grand Bhagwati — Lawn", 2);
  insertSession.run(weddingId, "Wedding Ceremony", "2027-02-14T10:00", "2027-02-14T14:00", "The Grand Bhagwati — Grand Ballroom", 3);
  insertSession.run(weddingId, "Reception", "2027-02-14T19:00", "2027-02-14T23:30", "The Grand Bhagwati — Grand Ballroom", 4);

  const insertGroup = db.prepare("INSERT INTO guest_groups (event_id, name, description) VALUES (?, ?, ?)");
  const groupIds = new Map<string, number>();
  for (const [name, description] of [
    ["Family", "Close family and relatives"],
    ["Friends", "Friends of the couple"],
    ["Colleagues", "Work and business acquaintances"],
  ] as const) {
    groupIds.set(name, Number(insertGroup.run(weddingId, name, description).lastInsertRowid));
  }

  const insertGuest = db.prepare(`
    INSERT INTO guests (event_id, group_id, name, phone_e164, phone_raw, email, guest_count, language, whatsapp_opt_in, consent_source, consent_at, rsvp_status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
  `);
  const insertConsent = db.prepare(`
    INSERT INTO consent_records (user_id, event_id, guest_id, channel, purpose, status, source, captured_at, evidence_json)
    VALUES (?, ?, ?, 'whatsapp', 'event_invitation', 'granted', 'demo-seed', ?, ?)
  `);

  const weddingGuests: Array<[string, string, string, string, number, string, number]> = [
    ["Aarav & Priya Sharma", "+919876543210", "Family", "aarav.sharma@example.com", 2, "en", 1],
    ["Rohan Patel", "+919820011223", "Friends", "rohan.patel@example.com", 1, "en", 1],
    ["Ananya Desai", "+919820011224", "Family", "ananya.desai@example.com", 2, "gu", 0],
    ["Vikram & Meera Joshi", "+919820011225", "Friends", "vikram.joshi@example.com", 2, "en", 1],
    ["Kavya Iyer", "+919820011226", "Colleagues", "kavya.iyer@example.com", 1, "en", 1],
    ["Arjun Singh", "+919820011227", "Colleagues", "arjun.singh@example.com", 1, "hi", 0],
    ["Sneha Kulkarni", "+919820011228", "Family", "sneha.kulkarni@example.com", 2, "en", 1],
    ["Dev & Nisha Trivedi", "+919820011229", "Friends", "dev.trivedi@example.com", 2, "gu", 1],
    ["Ishita Banerjee", "+919820011230", "Friends", "ishita.banerjee@example.com", 1, "en", 0],
    ["Neel Shah", "+919820011231", "Family", "neel.shah@example.com", 2, "en", 1],
  ];
  for (const [name, phone, group, email, guestCount, language, optIn] of weddingGuests) {
    const guestId = Number(
      insertGuest.run(
        weddingId,
        groupIds.get(group) ?? null,
        name,
        phone,
        phone,
        email,
        guestCount,
        language,
        optIn,
        optIn ? "demo-seed" : null,
        optIn ? ts : null,
        ts,
        ts,
      ).lastInsertRowid,
    );
    if (optIn) {
      insertConsent.run(demoId, weddingId, guestId, ts, JSON.stringify({ seeded: true, source: "demo-seed" }));
    }
  }

  const royal = templateBySlug.get("royal-violet");
  if (royal) {
    db.prepare(`
      INSERT INTO event_designs (event_id, template_id, template_version, name, design_json, version, status, created_at, updated_at)
      VALUES (?, ?, ?, 'Royal Violet — Master', ?, 1, 'draft', ?, ?)
    `).run(weddingId, royal.id, royal.version, royal.design_json, ts, ts);
  }

  const birthdayId = Number(
    insertEvent.run(
      demoId,
      "Ira turns 7!",
      "Riya Mehta",
      "2027-03-21T17:00",
      "Little Explorers Play Cafe",
      "Prahlad Nagar, Ahmedabad, Gujarat 380015",
      "",
      "2027-03-15T23:59",
      ts,
      ts,
    ).lastInsertRowid,
  );
  // The helper above inserts category 'wedding' explicitly, so correct the second event below.
  db.prepare("UPDATE events SET category = 'birthday', host_name = 'Riya Mehta' WHERE id = ?").run(birthdayId);
  // Fix the host for the first event (the insert parameter order uses host_name in the 4th value slot).
  db.prepare("UPDATE events SET host_name = 'The Mehta & Shah Families' WHERE id = ?").run(weddingId);

  for (const [name, phone, group, email, guestCount, language, optIn] of [
    ["Diya & Family", "+919820022301", "Family", "diya.family@example.com", 3, "en", 1],
    ["Kabir Mehta", "+919820022302", "Friends", "kabir.mehta@example.com", 2, "en", 1],
    ["Sara Khan", "+919820022303", "School friends", "sara.khan@example.com", 2, "hi", 0],
    ["Aarohi & Parents", "+919820022304", "Neighbours", "aarohi.parents@example.com", 3, "gu", 1],
  ] as Array<[string, string, string, string, number, string, number]>) {
    let gid = groupIds.get(`b-${group}`);
    if (!gid) {
      const row = db.prepare("SELECT id FROM guest_groups WHERE event_id = ? AND name = ?").get(birthdayId, group) as Row | undefined;
      gid = row ? Number(row.id) : Number(insertGroup.run(birthdayId, group, "Birthday guest group").lastInsertRowid);
      groupIds.set(`b-${group}`, gid);
    }
    const guestId = Number(
      insertGuest.run(birthdayId, gid, name, phone, phone, email, guestCount, language, optIn, optIn ? "demo-seed" : null, optIn ? ts : null, ts, ts).lastInsertRowid,
    );
    if (optIn) insertConsent.run(demoId, birthdayId, guestId, ts, JSON.stringify({ seeded: true }));
  }

  const pastel = templateBySlug.get("pastel-bloom");
  if (pastel) {
    db.prepare(`
      INSERT INTO event_designs (event_id, template_id, template_version, name, design_json, version, status, created_at, updated_at)
      VALUES (?, ?, ?, 'Pastel Balloons — Master', ?, 1, 'draft', ?, ?)
    `).run(birthdayId, pastel.id, pastel.version, pastel.design_json, ts, ts);
    db.prepare("UPDATE event_designs SET design_json = ? WHERE event_id = ?").run(
      JSON.stringify({
        ...JSON.parse(pastel.design_json),
        layers: (JSON.parse(pastel.design_json).layers as Array<Record<string, unknown>>).map((layer) =>
          layer.text === "{{event_name}}"
            ? { ...layer, isVariable: true, variableKey: "event_name" }
            : layer,
        ),
      }),
      birthdayId,
    );
  }

  const insertNotification = db.prepare(
    "INSERT INTO notifications (user_id, type, title, body, created_at) VALUES (?, ?, ?, ?, ?)",
  );
  insertNotification.run(demoId, "welcome", "Welcome to MaroPrasang", "Your first master designs are ready. Import guests and generate personalised cards.", ts);
  insertNotification.run(demoId, "tip", "Manual WhatsApp sharing is ready", "Download a card, then share it from WhatsApp. Manual shares are never marked as provider-delivered.", ts);

  db.prepare(
    "INSERT INTO activity_logs (actor_user_id, event_id, action, entity_type, entity_id, metadata_json, created_at) VALUES (?, ?, 'demo.seeded', 'event', ?, ?, ?)",
  ).run(demoId, weddingId, String(weddingId), JSON.stringify({ templates: SEED_TEMPLATES.length }), ts);
}
