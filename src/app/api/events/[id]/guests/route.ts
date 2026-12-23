import type { NextRequest } from "next/server";
import { requireOwnedEvent } from "@/lib/access";
import { requireRequestUser } from "@/lib/auth";
import { getDb, logActivity } from "@/lib/db";
import { getGuestGroups, listGuests, resolveGuestGroup } from "@/lib/guests";
import { errorResponse, HttpError, ok, optionalString, readJson } from "@/lib/http";
import { normalizeEmail, normalizeLanguage, normalizePhone } from "@/lib/phone";
import { nowIso, parseJson } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    return ok({ guests: listGuests(event.id), groups: getGuestGroups(event.id) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const body = await readJson<Record<string, unknown>>(request);
    const name = String(body.name ?? "").trim();
    if (name.length < 1 || name.length > 190) throw new HttpError(422, "Guest name is required.", { name: ["Enter the guest's name."] });

    const phoneRaw = optionalString(body.phone, 40);
    const phone = phoneRaw ? normalizePhone(phoneRaw) : null;
    if (phoneRaw && !phone?.valid) throw new HttpError(422, phone?.reason ?? "Enter a valid phone number.", { phone: [phone?.reason ?? "Invalid phone number."] });
    const emailRaw = optionalString(body.email, 190);
    const email = emailRaw ? normalizeEmail(emailRaw) : null;
    if (emailRaw && !email) throw new HttpError(422, "Enter a valid email address.", { email: ["Enter a valid email address."] });
    const guestCount = Math.min(20, Math.max(1, Math.round(Number(body.guest_count) || 1)));
    const language = normalizeLanguage(body.language ?? event.preferred_language, event.preferred_language);
    const optIn = body.whatsapp_opt_in === true || body.whatsapp_opt_in === 1 || body.whatsapp_opt_in === "1" ? 1 : 0;
    if (optIn && !phone?.e164) throw new HttpError(422, "A valid WhatsApp number is required to record opt-in.", { phone: ["Add a phone number before recording WhatsApp opt-in."] });
    const groupId = resolveGuestGroup(event.id, body);
    const custom = body.custom_fields && typeof body.custom_fields === "object" ? body.custom_fields : null;
    const db = getDb();
    const ts = nowIso();
    const guestId = Number(
      db
        .prepare(
          `INSERT INTO guests (event_id, group_id, name, phone_e164, phone_raw, email, guest_count, language, custom_fields_json, whatsapp_opt_in, consent_source, consent_at, rsvp_status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
        )
        .run(event.id, groupId, name, phone?.e164 ?? null, phoneRaw, email, guestCount, language, custom ? JSON.stringify(custom) : null, optIn, optIn ? "manual_entry" : null, optIn ? ts : null, ts, ts)
        .lastInsertRowid,
    );
    if (optIn) {
      db.prepare(
        "INSERT INTO consent_records (user_id, event_id, guest_id, channel, purpose, status, source, captured_at, evidence_json) VALUES (?, ?, ?, 'whatsapp', 'event_invitation', 'granted', 'manual_entry', ?, ?)",
      ).run(user.id, event.id, guestId, ts, JSON.stringify({ recordedBy: user.id }));
    }
    logActivity({ actorUserId: user.id, eventId: event.id, action: "guest_added", entityType: "guest", entityId: guestId });
    const row = db.prepare("SELECT * FROM guests WHERE id = ?").get(guestId) as Record<string, unknown>;
    return ok({ guest: { ...row, custom_fields: parseJson(String(custom ?? "{}"), {}) } }, {}, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
