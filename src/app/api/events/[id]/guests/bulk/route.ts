import type { NextRequest } from "next/server";
import { requireOwnedEvent } from "@/lib/access";
import { requireRequestUser } from "@/lib/auth";
import { getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok, readJson } from "@/lib/http";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const body = await readJson<{ action?: string; ids?: unknown; group?: string | null }>(request);
    const action = String(body.action ?? "");
    const ids = Array.isArray(body.ids) ? body.ids.map((v) => Number(v)).filter((n) => Number.isFinite(n) && n > 0) : [];
    if (!ids.length) throw new HttpError(422, "Select at least one guest.");
    if (ids.length > 500) throw new HttpError(422, "Select up to 500 guests at a time.");
    const db = getDb();
    const ts = nowIso();
    const placeholders = ids.map(() => "?").join(",");
    const scoped = db.prepare(`SELECT id FROM guests WHERE event_id = ? AND id IN (${placeholders})`).all(event.id, ...ids) as Array<{ id: number }>;
    const validIds = scoped.map((row) => Number(row.id));
    if (!validIds.length) throw new HttpError(404, "No matching guests found in this event.");
    const validMarks = validIds.map(() => "?").join(",");
    let changed = 0;

    if (action === "delete") {
      changed = Number(db.prepare(`DELETE FROM guests WHERE event_id = ? AND id IN (${validMarks})`).run(event.id, ...validIds).changes);
    } else if (action === "optin") {
      const withPhone = db.prepare(`SELECT id, phone_e164 FROM guests WHERE event_id = ? AND id IN (${validMarks}) AND phone_e164 IS NOT NULL`).all(event.id, ...validIds) as Array<{ id: number; phone_e164: string }>;
      const insertConsent = db.prepare(
        "INSERT INTO consent_records (user_id, event_id, guest_id, channel, purpose, status, source, captured_at, evidence_json) VALUES (?, ?, ?, 'whatsapp', 'event_invitation', 'granted', 'manual_entry', ?, ?)",
      );
      const update = db.prepare("UPDATE guests SET whatsapp_opt_in = 1, consent_source = 'manual_entry', consent_at = COALESCE(consent_at, ?), updated_at = ? WHERE id = ? AND event_id = ?");
      for (const row of withPhone) {
        changed += Number(update.run(ts, ts, row.id, event.id).changes);
        insertConsent.run(user.id, event.id, row.id, ts, JSON.stringify({ recordedBy: user.id, bulk: true }));
      }
      const skipped = validIds.length - withPhone.length;
      logActivity({ actorUserId: user.id, eventId: event.id, action: "guests_optin_bulk", metadata: { changed, skipped } });
      return ok({ changed, skipped, note: "Opt-in was recorded only for guests with a valid phone number. Opt-in is never inferred from a phone number alone." });
    } else if (action === "optout") {
      changed = Number(db.prepare(`UPDATE guests SET whatsapp_opt_in = 0, updated_at = ? WHERE event_id = ? AND id IN (${validMarks})`).run(ts, event.id, ...validIds).changes);
      db.prepare(
        `INSERT INTO consent_records (user_id, event_id, guest_id, channel, purpose, status, source, captured_at, revoked_at, evidence_json) SELECT ?, ?, id, 'whatsapp', 'event_invitation', 'revoked', 'manual_entry', ?, ?, '{}' FROM guests WHERE event_id = ? AND id IN (${validMarks})`,
      ).run(user.id, event.id, ts, ts, event.id, ...validIds);
    } else if (action === "group") {
      const groupName = typeof body.group === "string" ? body.group.trim().slice(0, 80) : "";
      let groupId: number | null = null;
      if (groupName) {
        const existing = db.prepare("SELECT id FROM guest_groups WHERE event_id = ? AND lower(name) = lower(?)").get(event.id, groupName) as { id: number } | undefined;
        groupId = existing ? Number(existing.id) : Number(db.prepare("INSERT INTO guest_groups (event_id, name, description) VALUES (?, ?, NULL)").run(event.id, groupName).lastInsertRowid);
      }
      changed = Number(db.prepare(`UPDATE guests SET group_id = ?, updated_at = ? WHERE event_id = ? AND id IN (${validMarks})`).run(groupId, ts, event.id, ...validIds).changes);
    } else {
      throw new HttpError(422, "Unsupported bulk action.");
    }
    logActivity({ actorUserId: user.id, eventId: event.id, action: `guests_bulk_${action}`, metadata: { changed } });
    return ok({ changed });
  } catch (error) {
    return errorResponse(error);
  }
}
