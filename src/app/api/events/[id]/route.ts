import type { NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { getLatestDesign, requireOwnedEvent } from "@/lib/access";
import { getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok, optionalString, readJson } from "@/lib/http";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Ctx) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const db = getDb();
    const sessions = db.prepare("SELECT * FROM event_sessions WHERE event_id = ? ORDER BY sort_order, starts_at").all(event.id);
    const design = getLatestDesign(event.id);
    return ok({ event, sessions, designId: design?.id ?? null });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const body = await readJson<Record<string, unknown>>(request);
    const db = getDb();

    const title = body.title !== undefined ? String(body.title).trim() : event.title;
    if (title.length < 2 || title.length > 140) throw new HttpError(422, "Event title must be between 2 and 140 characters.", { title: ["Enter a valid event title."] });
    const eventDate = body.event_date !== undefined ? String(body.event_date) : event.event_date;
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(eventDate)) throw new HttpError(422, "Choose a valid event date and time.", { event_date: ["Choose a valid date and time."] });
    const status = body.status !== undefined ? String(body.status) : event.status;
    if (!["active", "archived"].includes(status)) throw new HttpError(422, "Invalid event status.");
    const language = body.preferred_language !== undefined && ["en", "gu", "hi"].includes(String(body.preferred_language)) ? String(body.preferred_language) : event.preferred_language;
    const rsvpEnabled = body.rsvp_enabled !== undefined ? (body.rsvp_enabled === false || body.rsvp_enabled === 0 || body.rsvp_enabled === "0" ? 0 : 1) : event.rsvp_enabled;
    const maxGuests = body.max_guest_count !== undefined ? Math.min(20, Math.max(1, Math.round(Number(body.max_guest_count) || 4))) : event.max_guest_count;

    db.prepare(
      `UPDATE events SET title = ?, category = ?, host_name = ?, timezone = ?, event_date = ?, preferred_language = ?, venue_name = ?, venue_address = ?, map_url = ?, rsvp_enabled = ?, rsvp_deadline = ?, max_guest_count = ?, status = ?, updated_at = ? WHERE id = ?`,
    ).run(
      title,
      body.category !== undefined ? String(body.category).trim().toLowerCase().slice(0, 60) : event.category,
      body.host_name !== undefined ? optionalString(body.host_name, 160) : event.host_name,
      body.timezone !== undefined ? optionalString(body.timezone, 64) ?? event.timezone : event.timezone,
      eventDate.slice(0, 16),
      language,
      body.venue_name !== undefined ? optionalString(body.venue_name, 180) : event.venue_name,
      body.venue_address !== undefined ? optionalString(body.venue_address, 400) : event.venue_address,
      body.map_url !== undefined ? optionalString(body.map_url, 500) : event.map_url,
      rsvpEnabled,
      body.rsvp_deadline !== undefined ? optionalString(body.rsvp_deadline, 32) : event.rsvp_deadline,
      maxGuests,
      status,
      nowIso(),
      event.id,
    );
    logActivity({ actorUserId: user.id, eventId: event.id, action: "event_updated", entityType: "event", entityId: event.id, metadata: { status } });
    return ok({ event: requireOwnedEvent(user.id, event.id) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const db = getDb();
    const permanent = request.nextUrl.searchParams.get("permanent") === "1";
    if (permanent) {
      db.prepare("DELETE FROM events WHERE id = ?").run(event.id);
      logActivity({ actorUserId: user.id, action: "event_deleted_permanently", entityType: "event", entityId: event.id });
      return ok({ deleted: true, permanent: true });
    }
    const nextStatus = event.status === "active" ? "archived" : "active";
    db.prepare("UPDATE events SET status = ?, updated_at = ? WHERE id = ?").run(nextStatus, nowIso(), event.id);
    logActivity({ actorUserId: user.id, eventId: event.id, action: nextStatus === "archived" ? "event_archived" : "event_restored", entityType: "event", entityId: event.id });
    return ok({ archived: nextStatus === "archived", status: nextStatus });
  } catch (error) {
    return errorResponse(error);
  }
}
