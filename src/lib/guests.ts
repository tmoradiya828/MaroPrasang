import { getDb } from "./db";
import { HttpError, optionalString } from "./http";

export type GuestWithMeta = {
  id: number;
  event_id: number;
  group_id: number | null;
  group_name: string | null;
  name: string;
  phone_e164: string | null;
  phone_raw: string | null;
  email: string | null;
  guest_count: number;
  language: string;
  custom_fields_json: string | null;
  whatsapp_opt_in: number;
  consent_source: string | null;
  consent_at: string | null;
  rsvp_status: string;
  invitation_id: number | null;
  invitation_status: string | null;
  version_number: number | null;
  share_status: string | null;
  created_at: string;
  updated_at: string;
};

export function listGuests(eventId: number): GuestWithMeta[] {
  return getDb()
    .prepare(
      `SELECT g.*, gg.name AS group_name,
        (SELECT i.id FROM invitations i WHERE i.guest_id = g.id ORDER BY i.id DESC LIMIT 1) AS invitation_id,
        (SELECT i.status FROM invitations i WHERE i.guest_id = g.id ORDER BY i.id DESC LIMIT 1) AS invitation_status,
        (SELECT i.current_version_number FROM invitations i WHERE i.guest_id = g.id ORDER BY i.id DESC LIMIT 1) AS version_number,
        (SELECT s.status FROM share_events s WHERE s.invitation_id = (SELECT i.id FROM invitations i WHERE i.guest_id = g.id ORDER BY i.id DESC LIMIT 1) ORDER BY s.id DESC LIMIT 1) AS share_status
       FROM guests g LEFT JOIN guest_groups gg ON gg.id = g.group_id
       WHERE g.event_id = ?
       ORDER BY g.name COLLATE NOCASE ASC`,
    )
    .all(eventId) as unknown as GuestWithMeta[];
}

export function resolveGuestGroup(eventId: number, body: Record<string, unknown>): number | null {
  const db = getDb();
  const groupId = body.group_id !== undefined && body.group_id !== "" && body.group_id !== null ? Number(body.group_id) : null;
  if (groupId) {
    const exists = db.prepare("SELECT id FROM guest_groups WHERE id = ? AND event_id = ?").get(groupId, eventId) as { id: number } | undefined;
    if (!exists) throw new HttpError(422, "Selected guest group does not belong to this event.");
    return groupId;
  }
  const groupName = optionalString(body.group, 80);
  if (!groupName) return null;
  const existing = db.prepare("SELECT id FROM guest_groups WHERE event_id = ? AND lower(name) = lower(?)").get(eventId, groupName) as { id: number } | undefined;
  if (existing) return Number(existing.id);
  return Number(db.prepare("INSERT INTO guest_groups (event_id, name, description) VALUES (?, ?, ?)").run(eventId, groupName, null).lastInsertRowid);
}

export function getGuestGroups(eventId: number): Array<{ id: number; name: string; description: string | null }> {
  return getDb().prepare("SELECT id, name, description FROM guest_groups WHERE event_id = ? ORDER BY name COLLATE NOCASE").all(eventId) as unknown as Array<{
    id: number;
    name: string;
    description: string | null;
  }>;
}
