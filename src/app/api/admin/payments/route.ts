import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { errorResponse, ok } from "@/lib/http";

export const runtime = "nodejs";

export function GET(request: NextRequest) {
  try {
    requireAdmin(request);
    const payments = getDb()
      .prepare(
        `SELECT p.id, p.provider, p.provider_payment_id, p.amount_minor, p.currency, p.status, p.metadata_json, p.created_at, p.updated_at,
           u.name AS user_name, u.email AS user_email, pl.name AS plan_name
         FROM payments p JOIN users u ON u.id = p.user_id LEFT JOIN plans pl ON pl.id = p.plan_id
         ORDER BY p.id DESC LIMIT 100`,
      )
      .all();
    return ok({ payments });
  } catch (error) {
    return errorResponse(error);
  }
}
