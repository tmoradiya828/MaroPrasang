import type { NextRequest } from "next/server";
import { requireOwnedEvent } from "@/lib/access";
import { requireRequestUser } from "@/lib/auth";
import { getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok, optionalString, readJson, requireString } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const body = await readJson<Record<string, unknown>>(request);
    const title = requireString(body.title, "title", { min: 2, max: 120 });
    const startsAt = String(body.starts_at ?? "");
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(startsAt)) throw new HttpError(422, "Choose a valid start date and time.", { starts_at: ["Choose a valid start date and time."] });
    const db = getDb();
    const order = (db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS m FROM event_sessions WHERE event_id = ?").get(event.id) as { m: number }).m + 1;
    const sessionId = Number(
      db
        .prepare("INSERT INTO event_sessions (event_id, title, starts_at, ends_at, venue_name, sort_order) VALUES (?, ?, ?, ?, ?, ?)")
        .run(event.id, title, startsAt.slice(0, 16), optionalString(body.ends_at, 32), optionalString(body.venue_name, 180), order).lastInsertRowid,
    );
    logActivity({ actorUserId: user.id, eventId: event.id, action: "event_session_added", entityType: "event_session", entityId: sessionId });
    return ok({ session: db.prepare("SELECT * FROM event_sessions WHERE id = ?").get(sessionId) }, {}, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
