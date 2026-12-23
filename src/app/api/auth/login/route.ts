import type { NextRequest } from "next/server";
import { createSession, getUserById, setSessionCookie } from "@/lib/auth";
import { verifyPassword } from "@/lib/crypto";
import { getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok, readJson } from "@/lib/http";
import { normalizePhone } from "@/lib/phone";

export const runtime = "nodejs";

type LoginRow = { id: number; password_hash: string; status: string };

export async function POST(request: NextRequest) {
  try {
    const body = await readJson<Record<string, unknown>>(request);
    const identifier = typeof body.identifier === "string" ? body.identifier.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!identifier || !password) throw new HttpError(422, "Enter your email/mobile number and password.");

    const db = getDb();
    const phone = normalizePhone(identifier);
    const row = db
      .prepare(
        `SELECT id, password_hash, status FROM users
         WHERE lower(email) = ? OR phone = ? OR phone = ?
         LIMIT 1`,
      )
      .get(identifier, identifier, phone.e164) as LoginRow | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      throw new HttpError(401, "Those credentials do not match our records.");
    }
    if (row.status !== "active") throw new HttpError(403, "This account is not active. Please contact support.");

    const session = createSession(Number(row.id), {
      ip: request.headers.get("x-forwarded-for"),
      userAgent: request.headers.get("user-agent"),
    });
    logActivity({ actorUserId: Number(row.id), action: "auth.login", entityType: "user", entityId: row.id });
    const response = ok({ user: getUserById(Number(row.id)) });
    setSessionCookie(response, session.token);
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
