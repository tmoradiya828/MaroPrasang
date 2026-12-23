import type { DatabaseSync } from "node:sqlite";
import { getDb } from "./db";
import { parseDesign } from "./design";
import { HttpError } from "./http";
import type { DesignDocument, TemplateView } from "./types";
import { parseJson } from "./utils";

export type EventRow = {
  id: number;
  owner_user_id: number;
  title: string;
  category: string;
  host_name: string | null;
  timezone: string;
  event_date: string;
  preferred_language: string;
  venue_name: string | null;
  venue_address: string | null;
  map_url: string | null;
  rsvp_enabled: number;
  rsvp_deadline: string | null;
  max_guest_count: number;
  status: "active" | "archived";
  created_at: string;
  updated_at: string;
};

export type GuestRow = {
  id: number;
  event_id: number;
  group_id: number | null;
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
  rsvp_status: "pending" | "attending" | "declined" | "maybe";
  created_at: string;
  updated_at: string;
};

export type DesignRow = {
  id: number;
  event_id: number;
  template_id: number | null;
  template_version: number | null;
  name: string;
  design_json: string;
  version: number;
  status: "draft" | "approved";
  created_at: string;
  updated_at: string;
};

export function requireOwnedEvent(userId: number, eventId: number): EventRow {
  const row = getDb().prepare("SELECT * FROM events WHERE id = ? AND owner_user_id = ?").get(eventId, userId) as EventRow | undefined;
  if (!row) throw new HttpError(404, "Event not found.");
  return row;
}

export function requireOwnedGuest(userId: number, guestId: number): GuestRow & { owner_user_id: number } {
  const row = getDb()
    .prepare(
      `SELECT g.*, e.owner_user_id FROM guests g JOIN events e ON e.id = g.event_id WHERE g.id = ? AND e.owner_user_id = ?`,
    )
    .get(guestId, userId) as (GuestRow & { owner_user_id: number }) | undefined;
  if (!row) throw new HttpError(404, "Guest not found.");
  return row;
}

export function requireOwnedDesign(userId: number, eventId: number, designId: number): DesignRow {
  requireOwnedEvent(userId, eventId);
  const row = getDb().prepare("SELECT * FROM event_designs WHERE id = ? AND event_id = ?").get(designId, eventId) as DesignRow | undefined;
  if (!row) throw new HttpError(404, "Design not found.");
  return row;
}

export function getLatestDesign(eventId: number, db: DatabaseSync = getDb()): DesignRow | null {
  const row = db.prepare("SELECT * FROM event_designs WHERE event_id = ? ORDER BY id DESC LIMIT 1").get(eventId) as DesignRow | undefined;
  return row ?? null;
}

export function designFromRow(row: DesignRow): DesignDocument {
  return parseDesign(row.design_json);
}

export function listTemplates(filters: { category?: string; q?: string; includeDrafts?: boolean; db?: DatabaseSync } = {}): TemplateView[] {
  const db = filters.db ?? getDb();
  const where: string[] = [];
  const params: Array<string | number> = [];
  if (!filters.includeDrafts) where.push("t.status = 'published'");
  if (filters.category) {
    where.push("c.slug = ?");
    params.push(filters.category);
  }
  if (filters.q) {
    where.push("(t.name LIKE ? OR t.description LIKE ? OR t.tags_json LIKE ?)");
    const like = `%${filters.q}%`;
    params.push(like, like, like);
  }
  const sql = `
    SELECT t.*, c.name AS category_name, c.slug AS category_slug
    FROM templates t JOIN template_categories c ON c.id = t.category_id
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY c.sort_order ASC, t.id ASC
  `;
  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    id: Number(row.id),
    slug: String(row.slug),
    category_id: Number(row.category_id),
    category_name: String(row.category_name),
    category_slug: String(row.category_slug),
    name: String(row.name),
    description: String(row.description ?? ""),
    design_json: parseDesign(String(row.design_json)),
    version: Number(row.version),
    status: row.status as TemplateView["status"],
    is_premium: Boolean(row.is_premium),
    aspect: String(row.aspect),
    tags: parseJson<string[]>(String(row.tags_json ?? "[]"), []),
  }));
}

export function parseEventRow(row: Record<string, unknown>): EventRow {
  return row as unknown as EventRow;
}
