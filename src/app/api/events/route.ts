import type { NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { addCredits, getCreditBalance, getDb, logActivity } from "@/lib/db";
import { blankDesign, normalizeDesign, parseDesign } from "@/lib/design";
import { errorResponse, HttpError, ok, optionalString, readJson, requireString } from "@/lib/http";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

const EVENT_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

export function GET(request: NextRequest) {
  try {
    const user = requireRequestUser(request);
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT e.*,
          (SELECT COUNT(*) FROM guests g WHERE g.event_id = e.id) AS guest_rows,
          (SELECT COALESCE(SUM(g.guest_count), 0) FROM guests g WHERE g.event_id = e.id) AS guest_total,
          (SELECT COUNT(*) FROM invitations i WHERE i.event_id = e.id AND i.status = 'generated') AS invitation_count,
          (SELECT COALESCE(SUM(g.guest_count), 0) FROM guests g WHERE g.event_id = e.id AND EXISTS (SELECT 1 FROM invitations i WHERE i.guest_id = g.id AND i.event_id = e.id AND i.status = 'generated')) AS invited_heads,
          (SELECT COUNT(*) FROM guests g WHERE g.event_id = e.id AND g.rsvp_status != 'pending') AS rsvp_count,
          (SELECT t.slug FROM event_designs d LEFT JOIN templates t ON t.id = d.template_id WHERE d.event_id = e.id ORDER BY d.id DESC LIMIT 1) AS template_slug,
          (SELECT d.id FROM event_designs d WHERE d.event_id = e.id ORDER BY d.id DESC LIMIT 1) AS design_id
         FROM events e WHERE e.owner_user_id = ? ORDER BY e.status = 'active' DESC, e.event_date ASC`,
      )
      .all(user.id);
    return ok({ events: rows });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = requireRequestUser(request);
    const body = await readJson<Record<string, unknown>>(request);
    const title = requireString(body.title, "title", { min: 2, max: 140 });
    const category = requireString(body.category, "category", { min: 2, max: 60 }).toLowerCase();
    const eventDate = String(body.event_date ?? "");
    if (!EVENT_DATE_RE.test(eventDate)) {
      throw new HttpError(422, "Choose a valid event date and time.", { event_date: ["Choose a valid event date and time."] });
    }
    const preferredLanguage = ["en", "gu", "hi"].includes(String(body.preferred_language)) ? String(body.preferred_language) : "en";
    const timezone = optionalString(body.timezone, 64) ?? "Asia/Kolkata";
    const maxGuestCount = Math.min(20, Math.max(1, Math.round(Number(body.max_guest_count) || 4)));
    const rsvpEnabled = body.rsvp_enabled === false || body.rsvp_enabled === 0 || body.rsvp_enabled === "0" ? 0 : 1;
    const db = getDb();
    const ts = nowIso();

    let template: { id: number; version: number; name: string; design_json: string; is_premium: number } | undefined;
    if (body.template_slug) {
      template = db.prepare("SELECT id, version, name, design_json, is_premium FROM templates WHERE slug = ? AND status = 'published'").get(String(body.template_slug)) as typeof template;
    }
    if (!template) {
      template = db.prepare("SELECT id, version, name, design_json, is_premium FROM templates WHERE status = 'published' ORDER BY id LIMIT 1").get() as typeof template;
    }
    if (body.template_slug && !template) throw new HttpError(422, "The selected template is not available.");

    const templateCost = template?.is_premium ? 5 : 0;
    if (templateCost > 0 && getCreditBalance(user.id) < templateCost) {
      throw new HttpError(402, "You need 5 credits to start from a premium template. Top up from Billing.");
    }

    const eventId = Number(
      db
        .prepare(
          `INSERT INTO events (owner_user_id, title, category, host_name, timezone, event_date, preferred_language, venue_name, venue_address, map_url, rsvp_enabled, rsvp_deadline, max_guest_count, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`,
        )
        .run(
          user.id,
          title,
          category,
          optionalString(body.host_name, 160),
          timezone,
          eventDate.slice(0, 16),
          preferredLanguage,
          optionalString(body.venue_name, 180),
          optionalString(body.venue_address, 400),
          optionalString(body.map_url, 500),
          rsvpEnabled,
          optionalString(body.rsvp_deadline, 32),
          maxGuestCount,
          ts,
          ts,
        ).lastInsertRowid,
    );

    if (Array.isArray(body.sessions)) {
      const insertSession = db.prepare(
        "INSERT INTO event_sessions (event_id, title, starts_at, ends_at, venue_name, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
      );
      body.sessions.slice(0, 12).forEach((entry, index) => {
        if (!entry || typeof entry !== "object") return;
        const session = entry as Record<string, unknown>;
        const sessionTitle = optionalString(session.title, 120);
        const startsAt = optionalString(session.starts_at, 32);
        if (!sessionTitle || !startsAt || !EVENT_DATE_RE.test(startsAt)) return;
        insertSession.run(eventId, sessionTitle, startsAt.slice(0, 16), optionalString(session.ends_at, 32), optionalString(session.venue_name, 180), index + 1);
      });
    }

    let design = template ? parseDesign(template.design_json) : blankDesign();
    try {
      design = normalizeDesign(design);
    } catch {
      design = blankDesign();
    }
    const designId = Number(
      db
        .prepare(
          "INSERT INTO event_designs (event_id, template_id, template_version, name, design_json, version, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, 'draft', ?, ?)",
        )
        .run(eventId, template?.id ?? null, template?.version ?? null, template ? `${template.name} — Master` : "Master design", JSON.stringify(design), ts, ts)
        .lastInsertRowid,
    );

    if (templateCost > 0 && template) {
      addCredits({ userId: user.id, eventId, quantity: -templateCost, type: "debit", description: `Premium template: ${template.name}`, referenceType: "template", referenceId: String(template.id) });
    }

    logActivity({ actorUserId: user.id, eventId, action: "event_created", entityType: "event", entityId: eventId, metadata: { template: body.template_slug ?? null } });
    return ok({ event: { id: eventId, ...body, status: "active" }, designId }, {}, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
