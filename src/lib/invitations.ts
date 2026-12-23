import { createHmac, timingSafeEqual } from "node:crypto";
import type { EventRow, GuestRow } from "./access";
import { sha256 } from "./crypto";
import { getDb } from "./db";
import { formatEventDate, formatEventTime } from "./design";
import { HttpError } from "./http";
import type { PersonalizationContext } from "./types";
import { appSecret, appUrl } from "./secrets";
import { nowIso, parseJson } from "./utils";

export type InvitationRow = {
  id: number;
  event_id: number;
  guest_id: number;
  design_id: number;
  design_version: number;
  status: "pending" | "generated" | "failed";
  current_version_number: number;
  created_at: string;
  updated_at: string;
};

export type InvitationVersionRow = {
  id: number;
  invitation_id: number;
  version_number: number;
  design_snapshot_json: string;
  event_snapshot_json: string;
  guest_snapshot_json: string;
  png_path: string | null;
  jpg_path: string | null;
  pdf_path: string | null;
  checksum: string | null;
  status: "ready" | "failed";
  error: string | null;
  created_at: string;
};

export function requireOwnedInvitation(userId: number, invitationId: number): InvitationRow {
  const row = getDb()
    .prepare(`SELECT i.* FROM invitations i JOIN events e ON e.id = i.event_id WHERE i.id = ? AND e.owner_user_id = ?`)
    .get(invitationId, userId) as InvitationRow | undefined;
  if (!row) throw new HttpError(404, "Invitation not found.");
  return row;
}

export function rsvpTokenFor(invitationId: number, guestId: number): string {
  return createHmac("sha256", appSecret()).update(`rsvp:${invitationId}:${guestId}`).digest("base64url");
}

export function rsvpTokenHash(token: string): string {
  return sha256(token);
}

export function rsvpUrlFor(token: string): string {
  return `${appUrl()}/rsvp/${token}`;
}

export function rsvpPathForDisplay(token: string): string {
  return `maroprasang.in/rsvp/${token.slice(0, 10)}…`;
}

/** Ensures a hash-only RSVP token row exists for the invitation and returns the raw token (never stored). */
export function ensureRsvpToken(invitation: { id: number; guest_id: number; event_id: number }): { token: string; url: string } {
  const token = rsvpTokenFor(invitation.id, invitation.guest_id);
  const hash = rsvpTokenHash(token);
  const db = getDb();
  const existing = db.prepare("SELECT id FROM rsvp_tokens WHERE invitation_id = ?").get(invitation.id) as { id: number } | undefined;
  if (!existing) {
    const deadline = db.prepare("SELECT rsvp_deadline FROM events WHERE id = ?").get(invitation.event_id) as { rsvp_deadline: string | null } | undefined;
    db.prepare("INSERT INTO rsvp_tokens (invitation_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)").run(invitation.id, hash, deadline?.rsvp_deadline ?? null, nowIso());
  }
  return { token, url: rsvpUrlFor(token) };
}

export function findInvitationByRsvpToken(token: string): { invitation: InvitationRow; revoked: boolean; expired: boolean } | null {
  if (!token || token.length < 20 || token.length > 200) return null;
  const db = getDb();
  const row = db
    .prepare("SELECT rt.token_hash, rt.expires_at, rt.revoked_at, i.* FROM rsvp_tokens rt JOIN invitations i ON i.id = rt.invitation_id WHERE rt.token_hash = ?")
    .get(rsvpTokenHash(token)) as (InvitationRow & { token_hash: string; expires_at: string | null; revoked_at: string | null }) | undefined;
  if (!row) return null;
  const expected = Buffer.from(row.token_hash, "hex");
  const actual = Buffer.from(rsvpTokenHash(token), "hex");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  const expired = Boolean(row.expires_at && row.expires_at < nowIso());
  return {
    invitation: {
      id: Number(row.id),
      event_id: Number(row.event_id),
      guest_id: Number(row.guest_id),
      design_id: Number(row.design_id),
      design_version: Number(row.design_version),
      status: row.status,
      current_version_number: Number(row.current_version_number),
      created_at: row.created_at,
      updated_at: row.updated_at,
    },
    revoked: Boolean(row.revoked_at),
    expired,
  };
}

export function buildPersonalizationContext(
  event: Pick<EventRow, "title" | "event_date" | "venue_name" | "venue_address" | "host_name" | "preferred_language">,
  guest: Pick<GuestRow, "name" | "guest_count" | "language" | "custom_fields_json">,
  rsvpUrl: string,
): PersonalizationContext {
  const language = guest.language || event.preferred_language || "en";
  const custom = parseJson<Record<string, string>>(guest.custom_fields_json, {});
  return {
    guest_name: guest.name,
    guest_count: String(guest.guest_count ?? 1),
    event_name: event.title || "",
    event_date: formatEventDate(event.event_date, language),
    event_time: formatEventTime(event.event_date, language),
    venue_name: event.venue_name || "",
    venue_address: event.venue_address || "",
    host_name: event.host_name || "",
    rsvp_url: rsvpUrl,
    custom,
  };
}

export function ensureInvitation(eventId: number, guestId: number, designId: number, designVersion: number): InvitationRow {
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM invitations WHERE event_id = ? AND guest_id = ? AND design_id = ? AND design_version = ?")
    .get(eventId, guestId, designId, designVersion) as InvitationRow | undefined;
  if (existing) return existing;
  const ts = nowIso();
  const id = Number(
    db
      .prepare("INSERT INTO invitations (event_id, guest_id, design_id, design_version, status, current_version_number, created_at, updated_at) VALUES (?, ?, ?, ?, 'pending', 0, ?, ?)")
      .run(eventId, guestId, designId, designVersion, ts, ts).lastInsertRowid,
  );
  return db.prepare("SELECT * FROM invitations WHERE id = ?").get(id) as unknown as InvitationRow;
}

export function latestVersion(invitationId: number): InvitationVersionRow | null {
  const row = getDb()
    .prepare("SELECT * FROM invitation_versions WHERE invitation_id = ? ORDER BY version_number DESC LIMIT 1")
    .get(invitationId) as InvitationVersionRow | undefined;
  return row ?? null;
}

export type ShareMessageInput = {
  guestName: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  venueName: string;
  hostName: string;
  rsvpUrl: string;
  language: string;
  kind: "invitation" | "reminder";
};

/** Builds a short WhatsApp message the host can send manually along with the invitation image/file. */
export function buildShareMessage(input: ShareMessageInput): string {
  const lang = input.language === "gu" || input.language === "hi" ? input.language : "en";
  const when = [input.eventDate, input.eventTime].filter(Boolean).join(" · ");
  const venue = input.venueName ? input.venueName : "";
  if (lang === "gu") {
    const lines = [
      `આદરણીય ${input.guestName},`,
      input.kind === "reminder" ? `યાદ અપાવીએ છીએ — ${input.eventTitle}` : `આપને ${input.eventTitle} માં હાર્દિક આમંત્રણ છે.`,
      when ? `તારીખ: ${when}` : "",
      venue ? `સ્થળ: ${venue}` : "",
      input.hostName ? `આતિથ્ય: ${input.hostName}` : "",
      `કૃપા કરીને નીચેની લિંકથી હાજરી જણાવો: ${input.rsvpUrl}`,
      "આમંત્રણ કાર્ડ આ સંદેશ સાથે જોડેલું છે.",
    ];
    return lines.filter(Boolean).join("\n");
  }
  if (lang === "hi") {
    const lines = [
      `आदरणीय ${input.guestName},`,
      input.kind === "reminder" ? `याद दिलाना चाहते हैं — ${input.eventTitle}` : `आपको ${input.eventTitle} में सादर आमंत्रित किया जाता है।`,
      when ? `दिनांक: ${when}` : "",
      venue ? `स्थान: ${venue}` : "",
      input.hostName ? `आतिथ्य: ${input.hostName}` : "",
      `कृपया नीचे दिए लिंक से उपस्थिति दर्ज करें: ${input.rsvpUrl}`,
      "निमंत्रण कार्ड इस संदेश के साथ संलग्न है।",
    ];
    return lines.filter(Boolean).join("\n");
  }
  const lines = [
    `Dear ${input.guestName},`,
    input.kind === "reminder" ? `A gentle reminder — ${input.eventTitle}` : `You are warmly invited to ${input.eventTitle}.`,
    when ? `When: ${when}` : "",
    venue ? `Where: ${venue}` : "",
    input.hostName ? `Hosted by: ${input.hostName}` : "",
    `Kindly confirm your presence here: ${input.rsvpUrl}`,
    "The invitation card is attached with this message.",
  ];
  return lines.filter(Boolean).join("\n");
}

/** Builds a wa.me click-to-chat link. The host still has to press send and attach the card inside WhatsApp. */
export function whatsappManualUrl(phoneE164: string | null | undefined, message: string): string {
  const digits = (phoneE164 ?? "").replace(/[^\d]/g, "");
  const text = encodeURIComponent(message);
  return digits ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/?text=${text}`;
}
