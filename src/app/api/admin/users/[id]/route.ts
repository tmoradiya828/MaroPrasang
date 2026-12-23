import type { NextRequest } from "next/server";
import { getUserById, requireAdmin } from "@/lib/auth";
import { getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok, readJson } from "@/lib/http";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

const ROLES = ["user", "support_admin", "template_manager", "finance_admin", "super_admin"];
const STATUSES = ["active", "suspended"];

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = requireAdmin(request);
    const { id } = await params;
    const targetId = Number(id);
    const db = getDb();
    const target = db.prepare("SELECT id, name, role, status FROM users WHERE id = ?").get(targetId) as { id: number; name: string; role: string; status: string } | undefined;
    if (!target) throw new HttpError(404, "User not found.");
    const body = await readJson<{ role?: string; status?: string }>(request);

    if (body.role !== undefined) {
      if (admin.role !== "super_admin") throw new HttpError(403, "Only a super admin can change roles.");
      if (!ROLES.includes(String(body.role))) throw new HttpError(422, "Invalid role.");
      if (targetId === admin.id && body.role !== admin.role) throw new HttpError(422, "You cannot change your own role.");
      db.prepare("UPDATE users SET role = ?, updated_at = ? WHERE id = ?").run(String(body.role), nowIso(), targetId);
    }
    if (body.status !== undefined) {
      if (!STATUSES.includes(String(body.status))) throw new HttpError(422, "Invalid status.");
      if (targetId === admin.id) throw new HttpError(422, "You cannot suspend your own account.");
      db.prepare("UPDATE users SET status = ?, updated_at = ? WHERE id = ?").run(String(body.status), nowIso(), targetId);
      if (body.status === "suspended") db.prepare("DELETE FROM sessions WHERE user_id = ?").run(targetId);
    }
    logActivity({ actorUserId: admin.id, action: "admin.user_updated", entityType: "user", entityId: targetId, metadata: { role: body.role, status: body.status } });
    const updated = db.prepare("SELECT id, name, email, phone, role, status, created_at FROM users WHERE id = ?").get(targetId);
    return ok({ user: updated, viewer: getUserById(admin.id) });
  } catch (error) {
    return errorResponse(error);
  }
}
