import type { NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { checkout, createRazorpayOrder } from "@/lib/billing";
import { logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok, readJson } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const user = requireRequestUser(request);
    const body = await readJson<{ plan_slug?: string; pack_slug?: string; provider?: string }>(request);
    const provider = body.provider === "razorpay" ? "razorpay" : "mock";
    const result = checkout({
      userId: user.id,
      planSlug: body.plan_slug ? String(body.plan_slug) : null,
      packSlug: body.pack_slug ? String(body.pack_slug) : null,
      provider,
    });
    let checkoutPayload = result.checkout;
    if (provider === "razorpay" && !result.simulated) {
      checkoutPayload = await createRazorpayOrder(result.paymentId, user.id, result.message);
    }
    logActivity({ actorUserId: user.id, action: result.simulated ? "mock_checkout" : "razorpay_order_created", entityType: "payment", entityId: result.paymentId, metadata: { provider, amountMinor: result.amountMinor } });
    return ok(
      {
        paymentId: result.paymentId,
        status: result.status,
        provider: result.provider,
        amountMinor: result.amountMinor,
        currency: result.currency,
        credits: result.credits,
        simulated: result.simulated,
        razorpay: checkoutPayload ?? null,
        note: result.message,
      },
      {},
      201,
    );
  } catch (error) {
    if (error instanceof HttpError) return errorResponse(error);
    return errorResponse(error instanceof Error ? new HttpError(502, error.message) : error);
  }
}
