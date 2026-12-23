import type { NextRequest } from "next/server";
import { requireOwnedGuest } from "@/lib/access";
import { requireRequestUser } from "@/lib/auth";
import { getDb, logActivity } from "@/lib/db";
import { resolveGuestGroup } from "@/lib/guests";
import { errorResponse, HttpError, ok, optionalString, readJson } from "@/lib/http";
import { normalizeEmail, normalizeLanguage, normalizePhone } from "@/lib/phone";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Ctx) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const guest = requireOwnedGuest(user.id, Number(id));
    const body = await readJson<Record<string, unknown>>(request);
    const db = getDb();
    const ts = nowIso();

    const name = body.name !== undefined ? String(body.name).trim().slice(0, 190) : guest.name;
    if (name.length < 1) throw new HttpError(422, "Guest name is required.", { name: ["Enter the guest's name."] });

    let phoneRaw = guest.phone_raw;
    let phoneE164 = guest.phone_e164;
    if (body.phone !== undefined) {
      phoneRaw = optionalString(body.phone, 40);
      if (phoneRaw) {
        const normalized = normalizePhone(phoneRaw);
        if (!normalized.valid) throw new HttpError(422, normalized.reason ?? "Enter a valid phone number.", { phone: [normalized.reason ?? "Invalid phone number."] });
        phoneE164 = normalized.e164;
      } else {
        phoneE164 = null;
      }
    }

    let email = guest.email;
    if (body.email !== undefined) {
      const raw = optionalString(body.email, 190);
      if (raw) {
        email = normalizeEmail(raw);
        if (!email) throw new HttpError(422, "Enter a valid email address.", { email: ["Enter a valid email address."] });
      } else {
        email = null;
      }
    }

    const guestCount = body.guest_count !== undefined ? Math.min(20, Math.max(1, Math.round(Number(body.guest_count) || 1))) : guest.guest_count;
    const language = normalizeLanguage(body.language ?? guest.language, guest.language);
    let optIn = guest.whatsapp_opt_in;
    let consentSource = guest.consent_source;
    let consentAt = guest.consent_at;
    if (body.whatsapp_opt_in !== undefined) {
      const next = body.whatsapp_opt_in === true || body.whatsapp_opt_in === 1 || body.whatsapp_opt_in === "1" ? 1 : 0;
      if (next && !phoneE164) throw new HttpError(422, "A valid WhatsApp number is required to record opt-in.", { phone: ["Add a phone number before recording WhatsApp opt-in."] });
      if (next !== optIn) {
        optIn = next;
        consentSource = next ? "manual_entry" : consentSource;
        consentAt = next ? ts : consentAt;
        db.prepare(
          "INSERT INTO consent_records (user_id, event_id, guest_id, channel, purpose, status, source, captured_at, revoked_at, evidence_json) VALUES (?, ?, ?, 'whatsapp', 'event_invitation', ?, 'manual_entry', ?, ?, ?)",
        ).run(user.id, guest.event_id, guest.id, next ? "granted" : "revoked", ts, next ? null : ts, JSON.stringify({ recordedBy: user.id }));
      }
    }

    let groupId = guest.group_id;
    if (body.group_id !== undefined || body.group !== undefined) {
      groupId = resolveGuestGroup(guest.event_id, body);
    }
    const customFields = body.custom_fields !== undefined ? JSON.stringify(body.custom_fields ?? {}) : guest.custom_fields_json;
    const rsvpStatus = ["pending", "attending", "declined", "maybe"].includes(String(body.rsvp_status)) ? String(body.rsvp_status) : guest.rsvp_status;

    db.prepare(
      `UPDATE guests SET group_id = ?, name = ?, phone_e164 = ?, phone_raw = ?, email = ?, guest_count = ?, language = ?, custom_fields_json = ?, whatsapp_opt_in = ?, consent_source = ?, consent_at = ?, rsvp_status = ?, updated_at = ? WHERE id = ?`,
    ).run(groupId, name, phoneE164, phoneRaw, email, guestCount, language, customFields, optIn, consentSource, consentAt, rsvpStatus, ts, guest.id);
    logActivity({ actorUserId: user.id, eventId: guest.event_id, action: "guest_updated", entityType: "guest", entityId: guest.id });
    return ok({ guest: db.prepare("SELECT * FROM guests WHERE id = ?").get(guest.id) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const guest = requireOwnedGuest(user.id, Number(id));
    getDb().prepare("DELETE FROM guests WHERE id = ?").run(guest.id);
    logActivity({ actorUserId: user.id, eventId: guest.event_id, action: "guest_deleted", entityType: "guest", entityId: guest.id });
    return ok({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}
