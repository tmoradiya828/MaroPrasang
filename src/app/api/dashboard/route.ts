import type { NextRequest } from "next/server";
import { isAdmin, requireRequestUser } from "@/lib/auth";
import { getCreditBalance, getDb } from "@/lib/db";
import { formatEventDate, formatEventTime } from "@/lib/design";
import { errorResponse, ok } from "@/lib/http";

export const runtime = "nodejs";

export function GET(request: NextRequest) {
  try {
    const user = requireRequestUser(request);
    const db = getDb();
    const eventCounts = db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM events WHERE owner_user_id = ? AND status = 'active') AS active_events,
          (SELECT COUNT(*) FROM events WHERE owner_user_id = ? AND status = 'archived') AS archived_events,
          (SELECT COUNT(*) FROM guests g JOIN events e ON e.id = g.event_id WHERE e.owner_user_id = ?) AS guests,
          (SELECT COALESCE(SUM(g.guest_count), 0) FROM guests g JOIN events e ON e.id = g.event_id WHERE e.owner_user_id = ?) AS invited_heads,
          (SELECT COUNT(*) FROM invitations i JOIN events e ON e.id = i.event_id WHERE e.owner_user_id = ? AND i.status = 'generated') AS cards_generated,
          (SELECT COUNT(*) FROM share_events s JOIN invitations i ON i.id = s.invitation_id JOIN events e ON e.id = i.event_id WHERE e.owner_user_id = ? AND s.status = 'user_marked_sent') AS marked_sent,
          (SELECT COUNT(*) FROM guests g JOIN events e ON e.id = g.event_id WHERE e.owner_user_id = ? AND g.rsvp_status = 'attending') AS attending,
          (SELECT COALESCE(SUM(g.guest_count), 0) FROM guests g JOIN events e ON e.id = g.event_id WHERE e.owner_user_id = ? AND g.rsvp_status = 'attending') AS attending_heads,
          (SELECT COUNT(*) FROM guests g JOIN events e ON e.id = g.event_id WHERE e.owner_user_id = ? AND g.rsvp_status != 'pending') AS rsvp_responses`,
      )
      .get(user.id, user.id, user.id, user.id, user.id, user.id, user.id, user.id, user.id) as Record<string, number>;

    const upcomingRows = db
      .prepare(
        `SELECT e.*,
          (SELECT COUNT(*) FROM guests g WHERE g.event_id = e.id) AS guest_rows,
          (SELECT COUNT(*) FROM invitations i WHERE i.event_id = e.id AND i.status = 'generated') AS card_count
         FROM events e WHERE e.owner_user_id = ? AND e.status = 'active' ORDER BY e.event_date ASC LIMIT 3`,
      )
      .all(user.id) as Array<Record<string, unknown>>;

    const recent = db
      .prepare(
        `SELECT a.id, a.action, a.entity_type, a.entity_id, a.event_id, a.created_at, e.title AS event_title
         FROM activity_logs a LEFT JOIN events e ON e.id = a.event_id
         WHERE a.actor_user_id = ? ORDER BY a.id DESC LIMIT 8`,
      )
      .all(user.id);

    const rsvpRecent = db
      .prepare(
        `SELECT r.id, r.response, r.attending_count, r.note, r.responded_at, g.name AS guest_name, e.title AS event_title
         FROM rsvp_responses r JOIN guests g ON g.id = r.guest_id JOIN invitations i ON i.id = r.invitation_id JOIN events e ON e.id = i.event_id
         WHERE e.owner_user_id = ? ORDER BY r.id DESC LIMIT 6`,
      )
      .all(user.id);

    return ok({
      user: { id: user.id, name: user.name, role: user.role, organization: user.organization, isAdmin: isAdmin(user) },
      credits: getCreditBalance(user.id),
      stats: {
        activeEvents: Number(eventCounts.active_events ?? 0),
        archivedEvents: Number(eventCounts.archived_events ?? 0),
        guests: Number(eventCounts.guests ?? 0),
        invitedHeads: Number(eventCounts.invited_heads ?? 0),
        cardsGenerated: Number(eventCounts.cards_generated ?? 0),
        markedSent: Number(eventCounts.marked_sent ?? 0),
        attending: Number(eventCounts.attending ?? 0),
        attendingHeads: Number(eventCounts.attending_heads ?? 0),
        rsvpResponses: Number(eventCounts.rsvp_responses ?? 0),
      },
      upcoming: upcomingRows.map((row) => ({
        id: Number(row.id),
        title: String(row.title),
        category: String(row.category),
        event_date: String(row.event_date),
        dateLabel: formatEventDate(String(row.event_date), String(row.preferred_language)),
        timeLabel: formatEventTime(String(row.event_date), String(row.preferred_language)),
        venue_name: row.venue_name,
        guest_rows: Number(row.guest_rows),
        card_count: Number(row.card_count),
        status: row.status,
      })),
      recentActivity: recent,
      recentRsvps: rsvpRecent,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
