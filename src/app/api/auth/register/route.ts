import type { NextRequest } from "next/server";
import { createSession, getUserById, setSessionCookie } from "@/lib/auth";
import { hashPassword } from "@/lib/crypto";
import { addCredits, getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok, readJson } from "@/lib/http";
import { normalizePhone } from "@/lib/phone";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await readJson<Record<string, unknown>>(request);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const emailRaw = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phoneRaw = typeof body.phone === "string" ? body.phone.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    const errors: Record<string, string[]> = {};
    if (name.length < 2) errors.name = ["Please enter your full name."];
    if (!emailRaw && !phoneRaw) errors.email = ["Enter an email address or mobile number."];
    if (emailRaw && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailRaw)) errors.email = ["Enter a valid email address."];
    const phone = phoneRaw ? normalizePhone(phoneRaw) : null;
    if (phoneRaw && !phone?.valid) errors.phone = [phone?.reason ?? "Enter a valid mobile number."];
    if (password.length < 8) errors.password = ["Password must be at least 8 characters."];
    if (Object.keys(errors).length) throw new HttpError(422, "The submitted data is invalid.", errors);

    const db = getDb();
    const existing = db
      .prepare("SELECT id FROM users WHERE (email IS NOT NULL AND email = ?) OR (phone IS NOT NULL AND phone = ?)")
      .get(emailRaw || null, phone?.e164 ?? null) as { id: number } | undefined;
    if (existing) throw new HttpError(409, "An account already exists with this email or mobile number.");

    const ts = nowIso();
    const userId = Number(
      db
        .prepare(
          "INSERT INTO users (name, email, phone, password_hash, role, status, email_verified_at, phone_verified_at, created_at, updated_at) VALUES (?, ?, ?, ?, 'user', 'active', ?, NULL, ?, ?)",
        )
        .run(name, emailRaw || null, phone?.e164 ?? null, hashPassword(password), ts, ts, ts).lastInsertRowid,
    );
    db.prepare(
      "INSERT INTO user_profiles (user_id, country_code, locale, timezone, currency, created_at, updated_at) VALUES (?, 'IN', 'en', 'Asia/Kolkata', 'INR', ?, ?)",
    ).run(userId, ts, ts);
    addCredits({ userId, quantity: 20, type: "grant", description: "Welcome credits", referenceType: "signup", referenceId: String(userId) });
    db.prepare("INSERT INTO notifications (user_id, type, title, body, created_at) VALUES (?, 'welcome', ?, ?, ?)").run(
      userId,
      "Welcome to MaroPrasang 🎉",
      "You have 20 credits to explore AI wording and personalised invitations.",
      ts,
    );
    logActivity({ actorUserId: userId, action: "account_registered", entityType: "user", entityId: userId });

    const session = createSession(userId, { ip: request.headers.get("x-forwarded-for"), userAgent: request.headers.get("user-agent") });
    const response = ok({ user: getUserById(userId) }, {}, 201);
    setSessionCookie(response, session.token);
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
