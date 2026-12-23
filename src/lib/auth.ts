import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { randomToken, sha256 } from "./crypto";
import { getCreditBalance, getDb } from "./db";
import { HttpError } from "./http";
import type { UserView } from "./types";
import { nowIso, parseJson } from "./utils";

export const SESSION_COOKIE = "mp_session";
const SESSION_DAYS = 30;

type UserRow = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
  status: string;
  locale?: string | null;
  timezone?: string | null;
  country_code?: string | null;
  currency?: string | null;
  organization?: string | null;
};

function toUserView(row: UserRow): UserView {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    status: row.status,
    credits: getCreditBalance(Number(row.id)),
    locale: row.locale || "en",
    timezone: row.timezone || "Asia/Kolkata",
    country_code: row.country_code || "IN",
    currency: row.currency || "INR",
    organization: row.organization || null,
  };
}

const USER_SELECT = `
  SELECT u.id, u.name, u.email, u.phone, u.role, u.status,
         p.locale, p.timezone, p.country_code, p.currency, p.organization
  FROM users u
  LEFT JOIN user_profiles p ON p.user_id = u.id
`;

export function createSession(userId: number, meta: { ip?: string | null; userAgent?: string | null } = {}): { token: string; expiresAt: string } {
  const db = getDb();
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  db.prepare("INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at, ip, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
    randomToken(12),
    userId,
    sha256(token),
    expiresAt,
    nowIso(),
    meta.ip ?? null,
    meta.userAgent?.slice(0, 300) ?? null,
  );
  return { token, expiresAt };
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: (process.env.APP_URL || "").startsWith("https://"),
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}

export function userFromToken(token: string | undefined | null): UserView | null {
  if (!token) return null;
  const db = getDb();
  const row = db
    .prepare(
      `${USER_SELECT}
       JOIN sessions s ON s.user_id = u.id
       WHERE s.token_hash = ? AND s.expires_at > ? AND u.status = 'active'`,
    )
    .get(sha256(token), nowIso()) as UserRow | undefined;
  return row ? toUserView(row) : null;
}

export function getUserById(userId: number): UserView | null {
  const row = getDb().prepare(`${USER_SELECT} WHERE u.id = ?`).get(userId) as UserRow | undefined;
  return row ? toUserView(row) : null;
}

export function getRequestUser(request: NextRequest): UserView | null {
  return userFromToken(request.cookies.get(SESSION_COOKIE)?.value);
}

export function requireRequestUser(request: NextRequest): UserView {
  const user = getRequestUser(request);
  if (!user) throw new HttpError(401, "Please sign in to continue.");
  return user;
}

export async function getServerUser(): Promise<UserView | null> {
  const store = await cookies();
  return userFromToken(store.get(SESSION_COOKIE)?.value);
}

export function revokeRequestSession(request: NextRequest): void {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return;
  getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256(token));
}

export const ADMIN_ROLES = new Set(["super_admin", "support_admin", "template_manager", "finance_admin"]);

export function isAdmin(user: UserView | null | undefined): boolean {
  return Boolean(user && ADMIN_ROLES.has(user.role));
}

export function requireAdmin(request: NextRequest): UserView {
  const user = requireRequestUser(request);
  if (!isAdmin(user)) throw new HttpError(403, "Administrator access is required.");
  return user;
}

export function readPrefs(raw: string | null | undefined): Record<string, unknown> {
  return parseJson<Record<string, unknown>>(raw, {});
}
