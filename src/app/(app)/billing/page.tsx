"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badges";
import { toast } from "@/components/ui/Toaster";
import { api, errorText, notifyUserChanged } from "@/lib/client";
import { formatDateTimeShort, formatMoney } from "@/lib/utils";

type Plan = {
  id: number;
  slug: string;
  name: string;
  price_minor: number;
  currency: string;
  billing_period: string;
  features: string[];
  credits: number;
};

type Pack = { slug: string; name: string; credits: number; price_minor: number; currency: string; description: string };

type PlansResponse = { plans: Plan[]; packs: Pack[]; razorpayConfigured: boolean };

type Transaction = { id: number; type: string; quantity: number; description: string | null; balance_after: number; created_at: string };

type Payment = { id: number; provider: string; provider_payment_id: string | null; amount_minor: number; currency: string; status: string; created_at: string };

type Subscription = { plan_name: string; plan_slug: string; price_minor: number; billing_period: string; status: string; current_period_end: string | null; created_at: string } | null;

type SummaryResponse = { balance: number; transactions: Transaction[]; payments: Payment[]; subscription: Subscription };

type CheckoutResponse = {
  paymentId: number;
  status: string;
  provider: string;
  amountMinor: number;
  currency: string;
  credits: number;
  simulated: boolean;
  razorpay: { keyId: string; orderId: string; amount: number; currency: string; name: string; description: string } | null;
  note: string;
};

const PERIOD_LABEL: Record<string, string> = { monthly: "/month", yearly: "/year", annual: "/year", one_time: " one-time" };

const PAYMENT_TONE: Record<string, "green" | "amber" | "red" | "grey"> = { paid: "green", created: "amber", failed: "red", refunded: "grey" };

type RazorpayInstance = { open: () => void };
type RazorpayCtor = new (options: Record<string, unknown>) => RazorpayInstance;

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    const w = window as unknown as { Razorpay?: RazorpayCtor };
    if (w.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(w.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(w.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function transactionSign(quantity: number): string {
  return quantity > 0 ? `+${quantity}` : String(quantity);
}

export default function BillingPage() {
  const [plansData, setPlansData] = useState<PlansResponse | null>(null);
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [provider, setProvider] = useState<"mock" | "razorpay">("mock");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const [plans, sum] = await Promise.all([api<PlansResponse>("/api/billing/plans"), api<SummaryResponse>("/api/billing/summary")]);
      setPlansData(plans);
      setSummary(sum);
      setError(null);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const razorpayReady = Boolean(plansData?.razorpayConfigured);

  async function buy(label: string, body: { plan_slug?: string; pack_slug?: string }) {
    setBusy(label);
    try {
      const data = await api<CheckoutResponse>("/api/billing/checkout", { body: { ...body, provider } });
      if (data.simulated) {
        toast(data.note, "success");
        notifyUserChanged();
        await load(true);
        return;
      }
      if (data.razorpay) {
        const loaded = await loadRazorpayScript();
        if (!loaded) {
          toast("Could not load Razorpay Checkout. Check your connection and try again.", "error");
          await load(true);
          return;
        }
        const w = window as unknown as { Razorpay: RazorpayCtor };
        const rzp = new w.Razorpay({
          key: data.razorpay.keyId,
          order_id: data.razorpay.orderId,
          amount: data.razorpay.amount,
          currency: data.razorpay.currency,
          name: data.razorpay.name,
          description: data.razorpay.description,
          handler: () => {
            toast("Payment submitted to Razorpay. Credits are added as soon as Razorpay's signed webhook confirms the payment.", "success");
            notifyUserChanged();
            void load(true);
          },
          modal: {
            ondismiss: () => toast("Razorpay checkout closed. No credits were added.", "info"),
          },
        });
        rzp.open();
        await load(true);
        return;
      }
      toast(data.note, "info");
      await load(true);
    } catch (err) {
      toast(errorText(err), "error");
      await load(true);
    } finally {
      setBusy(null);
    }
  }

  if (loading && !plansData) {
    return (
      <div className="page">
        <div className="loading-block">
          <span className="spinner" /> Loading billing…
        </div>
      </div>
    );
  }

  if (error || !plansData || !summary) {
    return (
      <div className="page">
        <div className="alert alert-error">
          <span>{error ?? "Could not load billing information."}</span>
          <button type="button" className="btn-link" onClick={() => void load()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const currentSlug = summary.subscription?.plan_slug ?? "free";
  const paidPayments = summary.payments.filter((p) => p.status === "paid");
  const totalPaid = paidPayments.reduce((sum, p) => sum + p.amount_minor, 0);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Billing &amp; credits</h1>
          <p className="sub">Credits power premium templates and personalised card generation. Choose a plan or top up a pack whenever you need more.</p>
        </div>
      </div>

      <div className="stack-lg">
        <div className="stat-grid">
          <div className="stat accent">
            <div className="stat-label">Credit balance</div>
            <div className="stat-value">{summary.balance}</div>
            <div className="stat-foot">1 credit per generated card · 5 per premium template</div>
          </div>
          <div className="stat">
            <div className="stat-label">Current plan</div>
            <div className="stat-value" style={{ fontSize: "1.3rem" }}>
              {summary.subscription?.plan_name ?? "Free"}
            </div>
            <div className="stat-foot">
              {summary.subscription ? `${summary.subscription.status}${summary.subscription.current_period_end ? ` · renews ${formatDateTimeShort(summary.subscription.current_period_end)}` : ""}` : "Pay-as-you-go with credit packs"}
            </div>
          </div>
          <div className="stat">
            <div className="stat-label">Paid so far</div>
            <div className="stat-value" style={{ fontSize: "1.3rem" }}>
              {formatMoney(totalPaid)}
            </div>
            <div className="stat-foot">{paidPayments.length} successful payment{paidPayments.length === 1 ? "" : "s"} in recent history</div>
          </div>
          <div className="stat">
            <div className="stat-label">Payment mode</div>
            <div className="stat-value" style={{ fontSize: "1.3rem" }}>
              {razorpayReady ? "Razorpay ready" : "Mock (simulated)"}
            </div>
            <div className="stat-foot">{razorpayReady ? "live checkout available on this server" : "no real money moves"}</div>
          </div>
        </div>

        {/* Payment provider */}
        <div className="card card-pad-sm">
          <div className="row between">
            <div className="grow" style={{ minWidth: 240 }}>
              <div className="strong small">Checkout provider</div>
              <div className="tiny muted">
                {provider === "mock"
                  ? "Mock mode simulates a successful payment instantly and adds credits. No real money moves and no card details are collected."
                  : razorpayReady
                    ? "Razorpay opens its secure checkout. Credits are added only after Razorpay confirms the payment through its signed webhook."
                    : "Razorpay is not configured on this server, so live checkout is unavailable."}
              </div>
            </div>
            <div className="seg" style={{ minWidth: 260 }} role="group" aria-label="Checkout provider">
              <button type="button" className={provider === "mock" ? "on" : ""} onClick={() => setProvider("mock")}>
                Mock · simulated
              </button>
              <button type="button" className={provider === "razorpay" ? "on" : ""} disabled={!razorpayReady} onClick={() => setProvider("razorpay")} title={razorpayReady ? undefined : "Requires RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the server"}>
                Razorpay{razorpayReady ? "" : " (not configured)"}
              </button>
            </div>
          </div>
        </div>

        {provider === "mock" && (
          <div className="alert alert-gold">
            <span>🧪</span>
            <div>
              <strong>Mock payments are simulated.</strong> Every checkout in Mock mode settles immediately, grants the credits shown below and is labelled “mock” in your payment history. Use it to explore
              plans and packs. Add Razorpay keys in the server environment to accept real payments (see README).
            </div>
          </div>
        )}

        {/* Plans */}
        <section>
          <div className="row between mb-2">
            <div>
              <h2 className="mb-0">Plans</h2>
              <p className="muted small mb-0">Each plan includes a credit grant every billing period. Switch or upgrade at any time.</p>
            </div>
          </div>
          <div className="price-grid">
            {plansData.plans.map((plan) => {
              const isCurrent = plan.slug === currentSlug;
              const featured = plan.slug === "premium";
              const isFree = plan.price_minor <= 0;
              const period = PERIOD_LABEL[plan.billing_period] ?? "";
              return (
                <div key={plan.id} className={`price-card ${featured ? "featured" : ""}`}>
                  <div className="row between tight">
                    <h3 className="mb-0">{plan.name}</h3>
                    {isCurrent && <Badge tone="green">Current plan</Badge>}
                  </div>
                  <div className="price">
                    {isFree ? "Free" : formatMoney(plan.price_minor, plan.currency)}
                    {!isFree && <small>{period}</small>}
                  </div>
                  <div className="tiny muted">{plan.credits} credits included</div>
                  <ul>
                    {plan.features.map((feature, index) => (
                      <li key={index}>{feature}</li>
                    ))}
                  </ul>
                  {isCurrent ? (
                    <button type="button" className="btn btn-outline btn-block" disabled>
                      Your current plan
                    </button>
                  ) : isFree ? (
                    <button type="button" className="btn btn-outline btn-block" disabled>
                      Included for every account
                    </button>
                  ) : (
                    <button type="button" className="btn btn-primary btn-block" disabled={busy !== null} onClick={() => void buy(`plan-${plan.slug}`, { plan_slug: plan.slug })}>
                      {busy === `plan-${plan.slug}` ? <span className="spinner light" /> : null}
                      {provider === "mock" ? "Choose plan (mock payment)" : `Choose ${plan.name}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Credit packs */}
        <section>
          <div className="mb-2">
            <h2 className="mb-0">Credit packs</h2>
            <p className="muted small mb-0">One-time top-ups for a single celebration or a busy wedding season. Credits do not expire.</p>
          </div>
          <div className="grid-3">
            {plansData.packs.map((pack) => (
              <div key={pack.slug} className="card card-pad">
                <div className="row between tight mb-1">
                  <h3 className="mb-0">{pack.name}</h3>
                  <Badge tone="gold">{pack.credits} credits</Badge>
                </div>
                <div className="price" style={{ fontFamily: "var(--font-display)", fontSize: "1.7rem", fontWeight: 700 }}>
                  {formatMoney(pack.price_minor, pack.currency)}
                </div>
                <p className="muted small">{pack.description}</p>
                <button type="button" className="btn btn-gold btn-block" disabled={busy !== null} onClick={() => void buy(`pack-${pack.slug}`, { pack_slug: pack.slug })}>
                  {busy === `pack-${pack.slug}` ? <span className="spinner" /> : null}
                  {provider === "mock" ? `Buy ${pack.credits} credits (mock payment)` : `Buy ${pack.credits} credits`}
                </button>
                <p className="tiny muted center mt-1 mb-0">
                  {formatMoney(Math.round(pack.price_minor / pack.credits), pack.currency)} per credit
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* History */}
        <div className="grid-2" style={{ alignItems: "start" }}>
          <div className="card">
            <div className="card-head">
              <h3>Credit history</h3>
              <span className="muted small">latest {summary.transactions.length}</span>
            </div>
            {summary.transactions.length === 0 ? (
              <div className="table-empty">No credit activity yet.</div>
            ) : (
              <div className="table-wrap" style={{ maxHeight: 420, overflowY: "auto" }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Description</th>
                      <th className="right">Credits</th>
                      <th className="right">Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="nowrap small muted">{formatDateTimeShort(tx.created_at)}</td>
                        <td className="small">
                          <div>{tx.description || tx.type}</div>
                          <div className="tiny muted mono">{tx.type}</div>
                        </td>
                        <td className="right nowrap strong" style={{ color: tx.quantity > 0 ? "var(--green-600)" : "var(--ink)" }}>
                          {transactionSign(tx.quantity)}
                        </td>
                        <td className="right nowrap">{tx.balance_after}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-head">
              <h3>Payment history</h3>
              <span className="muted small">latest {summary.payments.length}</span>
            </div>
            {summary.payments.length === 0 ? (
              <div className="table-empty">No payments yet. Mock checkouts appear here, clearly labelled.</div>
            ) : (
              <div className="table-wrap" style={{ maxHeight: 420, overflowY: "auto" }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Provider</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.payments.map((payment) => (
                      <tr key={payment.id}>
                        <td className="nowrap small muted">{formatDateTimeShort(payment.created_at)}</td>
                        <td>
                          {payment.provider === "mock" ? <Badge tone="amber">Mock · simulated</Badge> : <Badge tone="purple">Razorpay</Badge>}
                          {payment.provider_payment_id && <div className="tiny muted mono" style={{ marginTop: 2 }}>{payment.provider_payment_id}</div>}
                        </td>
                        <td className="nowrap">{formatMoney(payment.amount_minor, payment.currency)}</td>
                        <td>
                          <Badge tone={PAYMENT_TONE[payment.status] ?? "grey"}>{payment.status}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
