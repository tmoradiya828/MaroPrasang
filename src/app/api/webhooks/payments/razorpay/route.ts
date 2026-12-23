import { NextResponse, type NextRequest } from "next/server";
import { completePayment, verifyRazorpaySignature, type RazorpayWebhookPayload } from "@/lib/billing";
import { getDb, logActivity } from "@/lib/db";
import { nowIso, parseJson } from "@/lib/utils";

export const runtime = "nodejs";

/**
 * Razorpay webhook receiver. Signature is verified with RAZORPAY_WEBHOOK_SECRET before any state changes.
 * Credits are granted only when the signed payload confirms a captured payment for a known order.
 */
export async function POST(request: NextRequest) {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) return NextResponse.json({ received: false, reason: "webhook_not_configured" }, { status: 503 });
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature");
    if (!verifyRazorpaySignature(rawBody, signature, secret)) return NextResponse.json({ received: false, reason: "invalid_signature" }, { status: 401 });

    const payload = parseJson<RazorpayWebhookPayload>(rawBody, {});
    const event = String(payload.event ?? "unknown");
    const entity = payload.payload?.payment?.entity;
    const db = getDb();
    let applied = 0;

    if (entity?.order_id && ["payment.captured", "order.paid", "payment.authorized"].includes(event)) {
      if (event === "payment.authorized") {
        // Authorised is not captured; wait for capture before granting credits.
      } else {
        const payment = db.prepare("SELECT id, user_id FROM payments WHERE provider = 'razorpay' AND json_extract(metadata_json, '$.razorpay_order_id') = ?").get(entity.order_id) as { id: number; user_id: number } | undefined;
        if (payment && completePayment(Number(payment.id), entity.id ?? null, "razorpay")) applied = 1;
      }
    }
    if (entity?.order_id && event === "payment.failed") {
      const payment = db.prepare("SELECT id FROM payments WHERE provider = 'razorpay' AND status = 'created' AND json_extract(metadata_json, '$.razorpay_order_id') = ?").get(entity.order_id) as { id: number } | undefined;
      if (payment) {
        db.prepare("UPDATE payments SET status = 'failed', updated_at = ? WHERE id = ?").run(nowIso(), payment.id);
        applied = 1;
      }
    }
    db.prepare("INSERT OR IGNORE INTO webhook_events (provider, external_event_id, event_type, payload_json, processed_at, status, created_at) VALUES ('razorpay', ?, ?, ?, ?, 'processed', ?)").run(
      `${event}:${entity?.id ?? entity?.order_id ?? "na"}`,
      event,
      rawBody.slice(0, 20000),
      nowIso(),
      nowIso(),
    );
    if (applied) logActivity({ action: "razorpay_webhook_processed", entityType: "payment", metadata: { event } });
    return NextResponse.json({ received: true, applied });
  } catch {
    return NextResponse.json({ received: true, applied: 0 });
  }
}
