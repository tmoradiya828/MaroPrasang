import type { NextRequest } from "next/server";
import { getUserById, requireRequestUser } from "@/lib/auth";
import { getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok, readJson } from "@/lib/http";
import { normalizePhone } from "@/lib/phone";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    return ok({ user: requireRequestUser(request) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = requireRequestUser(request);
    const body = await readJson<Record<string, unknown>>(request);
    const db = getDb();
    const ts = nowIso();

    const name = typeof body.name === "string" && body.name.trim().length >= 2 ? body.name.trim().slice(0, 120) : user.name;
    let phone = user.phone;
    if (typeof body.phone === "string") {
      if (body.phone.trim() === "") phone = null;
      else {
        const normalized = normalizePhone(body.phone);
        if (!normalized.valid) throw new HttpError(422, "Enter a valid mobile number.", { phone: [normalized.reason ?? "Invalid phone."] });
        phone = normalized.e164;
      }
    }
    if (phone !== user.phone) {
      const clash = db.prepare("SELECT id FROM users WHERE phone = ? AND id != ?").get(phone, user.id) as { id: number } | undefined;
      if (clash) throw new HttpError(409, "That mobile number is already linked to another account.");
    }

    const locale = ["en", "gu", "hi"].includes(String(body.locale)) ? String(body.locale) : user.locale;
    const timezone = typeof body.timezone === "string" && body.timezone.length <= 64 ? body.timezone : user.timezone;
    const country = typeof body.country_code === "string" && body.country_code.length <= 3 ? body.country_code.toUpperCase() : user.country_code;
    const currency = ["INR", "USD", "GBP", "AED"].includes(String(body.currency)) ? String(body.currency) : user.currency;
    const organization = typeof body.organization === "string" ? body.organization.trim().slice(0, 160) || null : user.organization;

    db.prepare("UPDATE users SET name = ?, phone = ?, updated_at = ? WHERE id = ?").run(name, phone, ts, user.id);
    db.prepare(
      "UPDATE user_profiles SET locale = ?, timezone = ?, country_code = ?, currency = ?, organization = ?, updated_at = ? WHERE user_id = ?",
    ).run(locale, timezone, country, currency, organization, ts, user.id);
    logActivity({ actorUserId: user.id, action: "profile.updated", entityType: "user", entityId: user.id });
    return ok({ user: getUserById(user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}
