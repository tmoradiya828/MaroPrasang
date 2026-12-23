import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { errorResponse, ok } from "@/lib/http";

export const runtime = "nodejs";

export function GET(request: NextRequest) {
  try {
    requireAdmin(request);
    const q = (request.nextUrl.searchParams.get("q") ?? "").trim();
    const like = `%${q}%`;
    const rows = getDb()
      .prepare(
        `SELECT u.id, u.name, u.email, u.phone, u.role, u.status, u.created_at,
           (SELECT COALESCE(SUM(quantity), 0) FROM credit_transactions c WHERE c.user_id = u.id) AS credits,
           (SELECT COUNT(*) FROM events e WHERE e.owner_user_id = u.id) AS events_count,
           (SELECT COUNT(*) FROM invitations i JOIN events e ON e.id = i.event_id WHERE e.owner_user_id = u.id AND i.status = 'generated') AS cards_generated
         FROM users u
         WHERE (? = '' OR u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)
         ORDER BY u.id DESC LIMIT 100`,
      )
      .all(q, like, like, like);
    return ok({ users: rows });
  } catch (error) {
    return errorResponse(error);
  }
}
