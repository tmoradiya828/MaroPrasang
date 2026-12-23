import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok, readJson } from "@/lib/http";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = requireAdmin(request);
    if (!["super_admin", "template_manager"].includes(admin.role)) throw new HttpError(403, "Template manager access is required.");
    const { id } = await params;
    const db = getDb();
    const row = db.prepare("SELECT id, name, status, is_premium FROM templates WHERE id = ?").get(Number(id)) as { id: number; name: string; status: string; is_premium: number } | undefined;
    if (!row) throw new HttpError(404, "Template not found.");
    const body = await readJson<{ status?: string; is_premium?: boolean }>(request);
    const status = body.status !== undefined ? String(body.status) : row.status;
    if (!["draft", "published", "archived"].includes(status)) throw new HttpError(422, "Invalid template status.");
    const premium = body.is_premium !== undefined ? (body.is_premium ? 1 : 0) : row.is_premium;
    db.prepare("UPDATE templates SET status = ?, is_premium = ?, updated_at = ? WHERE id = ?").run(status, premium, nowIso(), row.id);
    logActivity({ actorUserId: admin.id, action: "admin.template_updated", entityType: "template", entityId: row.id, metadata: { status, is_premium: premium } });
    return ok({ template: db.prepare("SELECT id, slug, name, status, is_premium, version, updated_at FROM templates WHERE id = ?").get(row.id) });
  } catch (error) {
    return errorResponse(error);
  }
}
