import { CREDIT_PACKS, listPlans, razorpayConfigured } from "@/lib/billing";
import { errorResponse, ok } from "@/lib/http";

export const runtime = "nodejs";

export function GET() {
  try {
    return ok({ plans: listPlans(), packs: Object.values(CREDIT_PACKS), razorpayConfigured: razorpayConfigured() });
  } catch (error) {
    return errorResponse(error);
  }
}
