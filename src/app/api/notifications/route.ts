import type { NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { errorResponse, ok, readJson } from "@/lib/http";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

export function GET(request: NextRequest) {
  try {
    const user = requireRequestUser(request);
    const db = getDb();
    const notifications = db.prepare("SELECT id, type, title, body, read_at, metadata_json, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 30").all(user.id);
    const unread = db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL").get(user.id) as { n: number };
    return ok({ notifications, unread: Number(unread.n) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = requireRequestUser(request);
    const body = await readJson<{ id?: number; all?: boolean }>(request).catch(() => ({} as { id?: number; all?: boolean }));
    const db = getDb();
    const ts = nowIso();
    if (body.all) db.prepare("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL").run(ts, user.id);
    else if (body.id) db.prepare("UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ? AND read_at IS NULL").run(ts, Number(body.id), user.id);
    return ok({ updated: true });
  } catch (error) {
    return errorResponse(error);
  }
}
