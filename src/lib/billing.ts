import { createHmac, timingSafeEqual } from "node:crypto";
import { addCredits, getCreditBalance, getDb } from "./db";
import { HttpError } from "./http";
import { nowIso, parseJson } from "./utils";

export type PlanRow = {
  id: number;
  slug: string;
  name: string;
  price_minor: number;
  currency: string;
  billing_period: string;
  features_json: string;
  status: string;
  sort_order: number;
};

export type CreditPack = { slug: string; name: string; credits: number; price_minor: number; currency: string; description: string };

export const CREDIT_PACKS: Record<string, CreditPack> = {
  "credits-50": { slug: "credits-50", name: "50 AI credits", credits: 50, price_minor: 19900, currency: "INR", description: "Top-up for wording help, premium templates and personalised cards." },
  "credits-150": { slug: "credits-150", name: "150 AI credits", credits: 150, price_minor: 49900, currency: "INR", description: "Best for a full wedding with several functions." },
  "credits-500": { slug: "credits-500", name: "500 AI credits", credits: 500, price_minor: 149900, currency: "INR", description: "For planners managing multiple events." },
};

export const PLAN_CREDITS: Record<string, number> = {
  free: 20,
  starter: 60,
  premium: 200,
  business: 1000,
};

export function razorpayConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function listPlans(): Array<PlanRow & { features: string[]; credits: number }> {
  const rows = getDb().prepare("SELECT * FROM plans WHERE status = 'active' ORDER BY sort_order").all() as PlanRow[];
  return rows.map((row) => ({ ...row, features: parseJson<string[]>(row.features_json, []), credits: PLAN_CREDITS[row.slug] ?? 0 }));
}

export function checkout(input: { userId: number; planSlug?: string | null; packSlug?: string | null; provider?: string }): {
  paymentId: number;
  status: string;
  provider: "mock" | "razorpay";
  amountMinor: number;
  currency: string;
  credits: number;
  simulated: boolean;
  checkout?: { keyId: string; orderId: string; amount: number; currency: string; name: string; description: string };
  message: string;
} {
  const db = getDb();
  const provider = input.provider === "razorpay" ? "razorpay" : "mock";
  let amountMinor = 0;
  let currency = "INR";
  let credits = 0;
  let description = "";
  let planId: number | null = null;
  const metadata: Record<string, unknown> = {};

  if (input.packSlug) {
    const pack = CREDIT_PACKS[input.packSlug];
    if (!pack) throw new HttpError(404, "Credit pack not found.");
    amountMinor = pack.price_minor;
    currency = pack.currency;
    credits = pack.credits;
    description = pack.name;
    metadata.pack_slug = pack.slug;
    metadata.credits = pack.credits;
    metadata.kind = "credit_pack";
  } else if (input.planSlug) {
    const plan = db.prepare("SELECT * FROM plans WHERE slug = ? AND status = 'active'").get(input.planSlug) as PlanRow | undefined;
    if (!plan) throw new HttpError(404, "Plan not found.");
    if (plan.price_minor <= 0) throw new HttpError(422, "The Free plan does not need checkout.");
    planId = plan.id;
    amountMinor = plan.price_minor;
    currency = plan.currency;
    credits = PLAN_CREDITS[plan.slug] ?? 0;
    description = `${plan.name} plan (${plan.billing_period})`;
    metadata.plan_slug = plan.slug;
    metadata.credits = credits;
    metadata.kind = "plan";
  } else {
    throw new HttpError(422, "Choose a plan or a credit pack.");
  }

  const ts = nowIso();
  const paymentId = Number(
    db
      .prepare("INSERT INTO payments (user_id, provider, plan_id, amount_minor, currency, status, metadata_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'created', ?, ?, ?)")
      .run(input.userId, provider, planId, amountMinor, currency, JSON.stringify(metadata), ts, ts).lastInsertRowid,
  );

  if (provider === "mock") {
    completePayment(paymentId, `mock_pay_${paymentId}_${Date.now()}`, "mock");
    return {
      paymentId,
      status: "paid",
      provider,
      amountMinor,
      currency,
      credits,
      simulated: true,
      message: `Mock payment simulated successfully. ${credits ? `${credits} credits were added to your balance.` : ""} No real money moved. Configure Razorpay on the server to accept live payments.`.trim(),
    };
  }

  if (!razorpayConfigured()) {
    db.prepare("UPDATE payments SET status = 'failed', updated_at = ? WHERE id = ?").run(nowIso(), paymentId);
    throw new HttpError(422, "Razorpay is not configured on this server. Add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET to enable live checkout, or use Mock mode to explore the flow.");
  }
  return {
    paymentId,
    status: "created",
    provider,
    amountMinor,
    currency,
    credits,
    simulated: false,
    message: "Razorpay order created. Complete payment in the Razorpay checkout; credits are granted after the signed webhook confirms payment.",
  };
}

/** Creates a Razorpay order for an existing payment. Kept separate so checkout() stays synchronous for mock payments. */
export async function createRazorpayOrder(paymentId: number, userId: number, description: string): Promise<{ keyId: string; orderId: string; amount: number; currency: string; name: string; description: string }> {
  const keyId = process.env.RAZORPAY_KEY_ID!;
  const keySecret = process.env.RAZORPAY_KEY_SECRET!;
  const db = getDb();
  const payment = db.prepare("SELECT * FROM payments WHERE id = ? AND user_id = ?").get(paymentId, userId) as { id: number; amount_minor: number; currency: string; metadata_json: string | null } | undefined;
  if (!payment) throw new HttpError(404, "Payment not found.");
  const meta = parseJson<Record<string, unknown>>(payment.metadata_json, {});
  if (meta.razorpay_order_id) {
    return { keyId, orderId: String(meta.razorpay_order_id), amount: payment.amount_minor, currency: payment.currency, name: "MaroPrasang", description };
  }
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ amount: payment.amount_minor, currency: payment.currency, receipt: `mp_pay_${payment.id}`, notes: { payment_id: String(payment.id) } }),
  });
  const payload = (await response.json().catch(() => ({}))) as { id?: string; error?: { description?: string } };
  if (!response.ok || !payload.id) throw new HttpError(502, payload.error?.description || "Razorpay order could not be created.");
  meta.razorpay_order_id = payload.id;
  db.prepare("UPDATE payments SET metadata_json = ?, updated_at = ? WHERE id = ?").run(JSON.stringify(meta), nowIso(), payment.id);
  return { keyId, orderId: payload.id, amount: payment.amount_minor, currency: payment.currency, name: "MaroPrasang", description };
}

/** Marks a payment paid and grants its credits exactly once. */
export function completePayment(paymentId: number, providerPaymentId: string | null, provider: "mock" | "razorpay"): boolean {
  const db = getDb();
  const payment = db.prepare("SELECT * FROM payments WHERE id = ?").get(paymentId) as
    | { id: number; user_id: number; plan_id: number | null; amount_minor: number; currency: string; status: string; metadata_json: string | null }
    | undefined;
  if (!payment) return false;
  if (payment.status === "paid") return false; // idempotent: webhooks may be delivered more than once
  const ts = nowIso();
  db.prepare("UPDATE payments SET status = 'paid', provider_payment_id = ?, updated_at = ? WHERE id = ?").run(providerPaymentId, ts, payment.id);
  const meta = parseJson<Record<string, unknown>>(payment.metadata_json, {});
  const credits = Math.max(0, Math.round(Number(meta.credits) || 0));
  if (credits > 0) {
    addCredits({
      userId: Number(payment.user_id),
      quantity: credits,
      type: "purchase",
      description: `${provider === "mock" ? "Mock purchase" : "Purchase"}: ${String(meta.plan_slug ?? meta.pack_slug ?? "credits")} (payment #${payment.id})`,
      referenceType: "payment",
      referenceId: String(payment.id),
    });
  }
  if (payment.plan_id) {
    db.prepare("INSERT INTO subscriptions (user_id, plan_id, provider, provider_subscription_id, status, current_period_end, created_at) VALUES (?, ?, ?, ?, 'active', NULL, ?)").run(
      Number(payment.user_id),
      Number(payment.plan_id),
      provider,
      providerPaymentId,
      ts,
    );
  }
  db.prepare("INSERT INTO notifications (user_id, type, title, body, created_at) VALUES (?, 'payment', ?, ?, ?)").run(
    Number(payment.user_id),
    provider === "mock" ? "Mock payment successful" : "Payment successful",
    `${credits > 0 ? `${credits} credits added. ` : ""}Payment #${payment.id} is marked paid${provider === "mock" ? " (simulated — no real money moved)" : ""}.`,
    ts,
  );
  return true;
}

export type RazorpayWebhookPayload = {
  event?: string;
  payload?: {
    payment?: { entity?: { id?: string; order_id?: string; amount?: number; status?: string; notes?: Record<string, string> } };
    order?: { entity?: { id?: string } };
  };
};

export function verifyRazorpaySignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function getBillingSummary(userId: number) {
  const db = getDb();
  const transactions = db.prepare("SELECT * FROM credit_transactions WHERE user_id = ? ORDER BY id DESC LIMIT 60").all(userId);
  const payments = db.prepare("SELECT id, provider, provider_payment_id, amount_minor, currency, status, metadata_json, created_at, updated_at FROM payments WHERE user_id = ? ORDER BY id DESC LIMIT 25").all(userId);
  const subscription = db
    .prepare("SELECT s.*, p.name AS plan_name, p.slug AS plan_slug, p.price_minor, p.billing_period FROM subscriptions s JOIN plans p ON p.id = s.plan_id WHERE s.user_id = ? ORDER BY s.id DESC LIMIT 1")
    .get(userId);
  return { balance: getCreditBalance(userId), transactions, payments, subscription: subscription ?? null };
}
