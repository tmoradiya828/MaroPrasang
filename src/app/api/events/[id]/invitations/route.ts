import type { NextRequest } from "next/server";
import { getLatestDesign, requireOwnedEvent } from "@/lib/access";
import { requireRequestUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { errorResponse, ok } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const designIdParam = request.nextUrl.searchParams.get("design_id");
    const latest = getLatestDesign(event.id);
    const designId = designIdParam ? Number(designIdParam) : (latest?.id ?? null);
    if (!designId) return ok({ invitations: [], designId: null, summary: { total: 0, generated: 0, pending: 0, failed: 0, shared: 0, markedSent: 0 } });

    const rows = getDb()
      .prepare(
        `SELECT i.*, g.name AS guest_name, g.phone_e164, g.whatsapp_opt_in, g.guest_count, g.language, g.rsvp_status, g.group_id, gg.name AS group_name,
           (SELECT v.id FROM invitation_versions v WHERE v.invitation_id = i.id ORDER BY v.version_number DESC LIMIT 1) AS version_id,
           (SELECT v.created_at FROM invitation_versions v WHERE v.invitation_id = i.id ORDER BY v.version_number DESC LIMIT 1) AS version_created_at,
           (SELECT v.png_path FROM invitation_versions v WHERE v.invitation_id = i.id ORDER BY v.version_number DESC LIMIT 1) AS png_path,
           (SELECT s.status FROM share_events s WHERE s.invitation_id = i.id ORDER BY s.id DESC LIMIT 1) AS share_status,
           (SELECT s.updated_at FROM share_events s WHERE s.invitation_id = i.id ORDER BY s.id DESC LIMIT 1) AS shared_at
         FROM invitations i
         JOIN guests g ON g.id = i.guest_id
         LEFT JOIN guest_groups gg ON gg.id = g.group_id
         WHERE i.event_id = ? AND i.design_id = ?
         ORDER BY g.name COLLATE NOCASE ASC`,
      )
      .all(event.id, designId) as Array<Record<string, unknown>>;

    const invitations = rows.map((row) => ({
      id: Number(row.id),
      event_id: Number(row.event_id),
      guest_id: Number(row.guest_id),
      design_id: Number(row.design_id),
      design_version: Number(row.design_version),
      status: row.status,
      current_version_number: Number(row.current_version_number),
      guest_name: row.guest_name,
      phone_e164: row.phone_e164,
      whatsapp_opt_in: Number(row.whatsapp_opt_in),
      guest_count: Number(row.guest_count),
      language: row.language,
      rsvp_status: row.rsvp_status,
      group_name: row.group_name,
      version_created_at: row.version_created_at,
      share_status: row.share_status ?? null,
      shared_at: row.shared_at ?? null,
      updated_at: row.updated_at,
    }));
    const summary = {
      total: invitations.length,
      generated: invitations.filter((i) => i.status === "generated").length,
      pending: invitations.filter((i) => i.status === "pending").length,
      failed: invitations.filter((i) => i.status === "failed").length,
      shared: invitations.filter((i) => i.share_status === "share_opened" || i.share_status === "user_marked_sent").length,
      markedSent: invitations.filter((i) => i.share_status === "user_marked_sent").length,
    };
    return ok({ invitations, designId, designVersion: latest && latest.id === designId ? latest.version : null, summary });
  } catch (error) {
    return errorResponse(error);
  }
}
