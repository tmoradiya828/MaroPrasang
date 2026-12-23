import type { NextRequest } from "next/server";
import type { EventRow, GuestRow } from "@/lib/access";
import { getDb, logActivity } from "@/lib/db";
import { formatEventDate, formatEventTime } from "@/lib/design";
import { errorResponse, HttpError, ok, readJson } from "@/lib/http";
import { findInvitationByRsvpToken } from "@/lib/invitations";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ token: string }> };

function loadPublicRsvp(token: string) {
  const found = findInvitationByRsvpToken(token);
  if (!found) throw new HttpError(404, "This RSVP link is not valid. Please check the link in your invitation.");
  if (found.revoked) throw new HttpError(410, "This RSVP link has been revoked by the host.");
  const db = getDb();
  const event = db.prepare("SELECT * FROM events WHERE id = ?").get(found.invitation.event_id) as EventRow | undefined;
  const guest = db.prepare("SELECT id, name, guest_count, language, rsvp_status FROM guests WHERE id = ?").get(found.invitation.guest_id) as
    | Pick<GuestRow, "id" | "name" | "guest_count" | "language" | "rsvp_status">
    | undefined;
  if (!event || !guest) throw new HttpError(404, "This invitation is no longer available.");
  const response = db.prepare("SELECT response, attending_count, note, responded_at FROM rsvp_responses WHERE invitation_id = ? ORDER BY id DESC LIMIT 1").get(found.invitation.id);
  const expired = Boolean(found.expired || (event.rsvp_deadline && event.rsvp_deadline < nowIso().slice(0, 16)));
  const canRespond = Boolean(Number(event.rsvp_enabled) === 1 && !expired);
  return { found, event, guest, response: response ?? null, expired, canRespond };
}

function publicPayload(state: ReturnType<typeof loadPublicRsvp>) {
  const { event, guest, response, expired, canRespond, found } = state;
  return {
    event: {
      title: event.title,
      hostName: event.host_name,
      category: event.category,
      date: formatEventDate(event.event_date, guest.language),
      time: formatEventTime(event.event_date, guest.language),
      venueName: event.venue_name,
      venueAddress: event.venue_address,
      mapUrl: event.map_url,
      rsvpDeadline: event.rsvp_deadline,
      language: guest.language,
    },
    guest: { name: guest.name, allowedCount: guest.guest_count, rsvpStatus: guest.rsvp_status },
    response: response ?? null,
    canRespond,
    reason: !Number(event.rsvp_enabled) ? "The host has turned off RSVP for this event." : expired ? "The RSVP window for this event has closed." : null,
    invitation: { id: found.invitation.id, versionNumber: found.invitation.current_version_number },
  };
}

export async function GET(_request: NextRequest, { params }: Ctx) {
  try {
    const { token } = await params;
    return ok(publicPayload(loadPublicRsvp(token)));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest, { params }: Ctx) {
  try {
    const { token } = await params;
    const state = loadPublicRsvp(token);
    if (!state.canRespond) throw new HttpError(409, state.expired ? "The RSVP window for this event has closed." : "RSVP is turned off for this event.");
    const body = await readJson<{ response?: string; attending_count?: number; note?: string }>(request);
    const response = String(body.response ?? "");
    if (!["attending", "declined", "maybe"].includes(response)) throw new HttpError(422, "Choose attending, declined or maybe.");
    const allowed = Math.max(1, Number(state.guest.guest_count));
    let attendingCount = 0;
    if (response === "attending") {
      attendingCount = Math.round(Number(body.attending_count ?? allowed));
      if (!Number.isFinite(attendingCount) || attendingCount < 1 || attendingCount > allowed) {
        throw new HttpError(422, `You can confirm between 1 and ${allowed} guest${allowed === 1 ? "" : "s"} for this invitation.`, { attending_count: [`Enter a number between 1 and ${allowed}.`] });
      }
    }
    const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) || null : null;
    const db = getDb();
    const ts = nowIso();
    db.exec("BEGIN");
    try {
      db.prepare("INSERT INTO rsvp_responses (invitation_id, guest_id, response, attending_count, note, responded_at) VALUES (?, ?, ?, ?, ?, ?)").run(
        state.found.invitation.id,
        state.guest.id,
        response,
        attendingCount,
        note,
        ts,
      );
      db.prepare("UPDATE guests SET rsvp_status = ?, updated_at = ? WHERE id = ?").run(response, ts, state.guest.id);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    const label = response === "attending" ? "accepted" : response === "declined" ? "declined" : "tentatively accepted";
    db.prepare("INSERT INTO notifications (user_id, type, title, body, metadata_json, created_at) VALUES (?, 'rsvp', ?, ?, ?, ?)").run(
      state.event.owner_user_id,
      `RSVP: ${state.guest.name} ${label}`,
      `${state.guest.name} responded to ${state.event.title}${response === "attending" ? ` for ${attendingCount} guest${attendingCount === 1 ? "" : "s"}` : ""}.`,
      JSON.stringify({ eventId: state.event.id, guestId: state.guest.id, response }),
      ts,
    );
    logActivity({ eventId: state.event.id, action: "rsvp_submitted", entityType: "guest", entityId: state.guest.id, metadata: { response, attendingCount } });
    return ok(publicPayload(loadPublicRsvp(token)));
  } catch (error) {
    return errorResponse(error);
  }
}
