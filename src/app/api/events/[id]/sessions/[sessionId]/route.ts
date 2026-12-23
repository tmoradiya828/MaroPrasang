import type { NextRequest } from "next/server";
import { requireOwnedEvent } from "@/lib/access";
import { requireRequestUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { errorResponse, HttpError, ok, optionalString, readJson } from "@/lib/http";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string; sessionId: string }> };

export async function PATCH(request: NextRequest, { params }: Ctx) {
  try {
    const user = requireRequestUser(request);
    const { id, sessionId } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const db = getDb();
    const existing = db.prepare("SELECT * FROM event_sessions WHERE id = ? AND event_id = ?").get(Number(sessionId), event.id) as
      | { id: number; title: string; starts_at: string; ends_at: string | null; venue_name: string | null }
      | undefined;
    if (!existing) throw new HttpError(404, "Event session not found.");
    const body = await readJson<Record<string, unknown>>(request);
    const startsAt = body.starts_at !== undefined ? String(body.starts_at) : String(existing.starts_at);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(startsAt)) throw new HttpError(422, "Choose a valid start date and time.");
    db.prepare("UPDATE event_sessions SET title = ?, starts_at = ?, ends_at = ?, venue_name = ? WHERE id = ? AND event_id = ?").run(
      body.title !== undefined ? String(body.title).trim().slice(0, 120) || existing.title : existing.title,
      startsAt.slice(0, 16),
      body.ends_at !== undefined ? optionalString(body.ends_at, 32) : existing.ends_at,
      body.venue_name !== undefined ? optionalString(body.venue_name, 180) : existing.venue_name,
      Number(sessionId),
      event.id,
    );
    return ok({ session: db.prepare("SELECT * FROM event_sessions WHERE id = ?").get(Number(sessionId)) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  try {
    const user = requireRequestUser(request);
    const { id, sessionId } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const result = getDb().prepare("DELETE FROM event_sessions WHERE id = ? AND event_id = ?").run(Number(sessionId), event.id);
    if (Number(result.changes) === 0) throw new HttpError(404, "Event session not found.");
    return ok({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}
