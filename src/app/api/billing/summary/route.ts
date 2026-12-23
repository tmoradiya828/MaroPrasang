import type { NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { getBillingSummary } from "@/lib/billing";
import { errorResponse, ok } from "@/lib/http";

export const runtime = "nodejs";

export function GET(request: NextRequest) {
  try {
    const user = requireRequestUser(request);
    return ok(getBillingSummary(user.id));
  } catch (error) {
    return errorResponse(error);
  }
}
