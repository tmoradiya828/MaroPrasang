"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badges";
import { toast } from "@/components/ui/Toaster";
import { api, errorText } from "@/lib/client";

type Account = {
  id: number;
  status: string;
  mode: "mock" | "cloud_api" | string;
  displayPhone: string | null;
  businessName: string | null;
  phoneNumberId?: string | null;
  connectedAt: string | null;
};

type TemplateItem = { name: string; language: string; category: string; approvalStatus: string; bodyPreview: string };

type StatusResponse = { account: Account | null; templates: TemplateItem[]; cloudApiConfigured: boolean; note: string };

const APPROVAL_TONE: Record<string, "green" | "amber" | "red" | "grey"> = {
  approved: "green",
  pending: "amber",
  rejected: "red",
  simulated: "grey",
};

export default function WhatsAppPage() {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<"mock" | "cloud_api" | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);
  const [displayPhone, setDisplayPhone] = useState("");
  const [businessName, setBusinessName] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await api<StatusResponse>("/api/integrations/whatsapp/status");
      setStatus(data);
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

  async function connect(mode: "mock" | "cloud_api") {
    setConnecting(mode);
    try {
      const data = await api<{ account: Account; templates: TemplateItem[]; note: string }>("/api/integrations/whatsapp/connect", {
        body: { mode, display_phone: displayPhone.trim() || undefined, business_name: businessName.trim() || undefined },
      });
      toast(data.note, "success");
      await load();
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setConnecting(null);
    }
  }

  async function disconnect() {
    if (!window.confirm("Disconnect WhatsApp from your account?\n\nExisting campaigns and history are kept, but you cannot start new campaigns until you reconnect.")) return;
    setDisconnecting(true);
    try {
      await api("/api/integrations/whatsapp/disconnect", { body: {} });
      toast("WhatsApp disconnected.", "success");
      await load();
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setDisconnecting(false);
    }
  }

  function submitMock(event: FormEvent) {
    event.preventDefault();
    void connect("mock");
  }

  if (loading) {
    return (
      <div className="page">
        <div className="loading-block">
          <span className="spinner" /> Loading WhatsApp settings…
        </div>
      </div>
    );
  }

  if (error || !status) {
    return (
      <div className="page">
        <div className="alert alert-error">
          <span>{error ?? "Could not load WhatsApp settings."}</span>
          <button type="button" className="btn-link" onClick={() => void load()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const account = status.account;
  const connected = Boolean(account && account.status === "connected");
  const isMock = connected && account?.mode !== "cloud_api";

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>WhatsApp connection</h1>
          <p className="sub">Connect a sending account for automated template campaigns, or keep sharing cards manually from each event&apos;s Invitations page.</p>
        </div>
      </div>

      <div className="stack-lg">
        {/* Current state */}
        {connected && account ? (
          <div className="card card-pad">
            <div className="row between top" style={{ gap: "1rem" }}>
              <div className="row top" style={{ gap: "1rem" }}>
                <div className="feature-icon" style={{ marginBottom: 0, background: isMock ? "var(--amber-100)" : "var(--green-100)", color: isMock ? "var(--amber-700)" : "var(--green-600)" }}>
                  {isMock ? "🧪" : "✓"}
                </div>
                <div>
                  <div className="row tight">
                    <h3 className="mb-0">{account.businessName || "WhatsApp account"}</h3>
                    <Badge tone="green">Connected</Badge>
                    {isMock ? <Badge tone="amber">Mock mode · simulated</Badge> : <Badge tone="purple">Official WhatsApp Cloud API</Badge>}
                  </div>
                  <p className="muted small mb-0 mt-1">
                    {account.displayPhone ? `${account.displayPhone} · ` : ""}
                    {account.mode === "cloud_api" ? `Phone number ID ${account.phoneNumberId ?? "—"} · ` : "No real WhatsApp number is attached in Mock mode · "}
                    connected {account.connectedAt ? new Date(account.connectedAt.replace(" ", "T")).toLocaleString() : "recently"}
                  </p>
                </div>
              </div>
              <button type="button" className="btn btn-danger" disabled={disconnecting} onClick={() => void disconnect()}>
                {disconnecting ? <span className="spinner" /> : null}
                Disconnect
              </button>
            </div>

            {isMock ? (
              <div className="alert alert-warn mt-3">
                <span>🧪</span>
                <div>
                  <strong>Simulation mode.</strong> Campaigns you start in Mock mode do not contact WhatsApp and cannot deliver any message. After you press start, each message is marked “sent”, then
                  “delivered”, then “read” on a short timer purely to demonstrate the campaign workflow. Every status shown in Mock mode is simulated.
                </div>
              </div>
            ) : (
              <div className="alert alert-success mt-3">
                <span>✓</span>
                <div>
                  <strong>Official WhatsApp Cloud API.</strong> Campaigns are sent as approved template messages through Meta&apos;s Graph API. Delivery statuses come from WhatsApp webhooks; a message
                  stays “submitted” until Meta confirms it.
                </div>
              </div>
            )}

            {isMock && status.cloudApiConfigured && (
              <div className="alert alert-info mt-2">
                <span>ℹ️</span>
                <div className="row between grow">
                  <span>This server has official Cloud API credentials configured. You can switch this account to live sending.</span>
                  <button type="button" className="btn btn-sm btn-primary" disabled={connecting !== null} onClick={() => void connect("cloud_api")}>
                    {connecting === "cloud_api" ? <span className="spinner light" /> : null}
                    Switch to Cloud API
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            {account && account.status === "disconnected" && (
              <div className="alert alert-info">
                <span>ℹ️</span>
                <div>Your WhatsApp account is disconnected. Reconnect below to run campaigns again.</div>
              </div>
            )}

            <div className="grid-2">
              <div className="card card-pad">
                <div className="row tight mb-1">
                  <span className="feature-icon" style={{ marginBottom: 0, background: "var(--amber-100)", color: "var(--amber-700)" }}>
                    🧪
                  </span>
                  <h3 className="mb-0">Mock mode</h3>
                  <Badge tone="amber">Simulated</Badge>
                </div>
                <p className="muted small">
                  For exploring the campaign workflow without a WhatsApp Business account. Messages are never sent anywhere — statuses are simulated on a timer and labelled “simulated” throughout
                  the app. Best for demos and testing with sample guests.
                </p>
                <form onSubmit={submitMock} className="mt-2">
                  <div className="grid-2" style={{ gap: "0.7rem" }}>
                    <div className="field mb-1">
                      <label htmlFor="wa-phone">Display phone (optional)</label>
                      <input id="wa-phone" className="input input-sm" placeholder="+91 98765 43210" value={displayPhone} onChange={(e) => setDisplayPhone(e.target.value)} />
                    </div>
                    <div className="field mb-1">
                      <label htmlFor="wa-business">Business name (optional)</label>
                      <input id="wa-business" className="input input-sm" placeholder="Mehta Events" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-gold" disabled={connecting !== null}>
                    {connecting === "mock" ? <span className="spinner" /> : null}
                    Connect in Mock mode (simulated)
                  </button>
                </form>
              </div>

              <div className="card card-pad">
                <div className="row tight mb-1">
                  <span className="feature-icon" style={{ marginBottom: 0, background: "var(--green-100)", color: "var(--green-600)" }}>
                    ✓
                  </span>
                  <h3 className="mb-0">Official WhatsApp Cloud API</h3>
                  {status.cloudApiConfigured ? <Badge tone="green">Server ready</Badge> : <Badge tone="grey">Not configured</Badge>}
                </div>
                <p className="muted small">
                  Uses Meta&apos;s official WhatsApp Business Cloud API with approved message templates. MaroPrasang never automates WhatsApp Web or uses unofficial libraries. You need a Meta
                  Business account, an approved template, and server credentials.
                </p>
                {status.cloudApiConfigured ? (
                  <button type="button" className="btn btn-primary mt-2" disabled={connecting !== null} onClick={() => void connect("cloud_api")}>
                    {connecting === "cloud_api" ? <span className="spinner light" /> : null}
                    Connect with Cloud API
                  </button>
                ) : (
                  <>
                    <div className="alert alert-warn mt-2" style={{ fontSize: "0.8rem" }}>
                      <span>🔒</span>
                      <div>
                        Live sending is switched off on this server. A server administrator must set <code>WHATSAPP_ACCESS_TOKEN</code>, <code>WHATSAPP_PHONE_NUMBER_ID</code> and{" "}
                        <code>WHATSAPP_WEBHOOK_VERIFY_TOKEN</code> in the environment (see README) before an account can be connected here.
                      </div>
                    </div>
                    <button type="button" className="btn btn-outline mt-2" disabled>
                      Cloud API unavailable
                    </button>
                  </>
                )}
              </div>
            </div>
          </>
        )}

        {/* Templates */}
        {status.templates.length > 0 && (
          <div className="card">
            <div className="card-head">
              <div>
                <h3>Message templates</h3>
                <div className="tiny muted">Campaigns always send an approved template message. Template bodies are fixed by WhatsApp; guest details fill the variables.</div>
              </div>
              <Badge tone={isMock ? "amber" : "purple"}>{isMock ? "Simulated templates (Mock mode)" : "Templates"}</Badge>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Template name</th>
                    <th>Language</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Body preview</th>
                  </tr>
                </thead>
                <tbody>
                  {status.templates.map((template) => (
                    <tr key={`${template.name}-${template.language}`}>
                      <td className="mono small">{template.name}</td>
                      <td>{template.language.toUpperCase()}</td>
                      <td className="small">{template.category}</td>
                      <td>
                        <Badge tone={isMock ? "grey" : (APPROVAL_TONE[template.approvalStatus] ?? "grey")}>
                          {isMock ? `simulated · ${template.approvalStatus}` : template.approvalStatus}
                        </Badge>
                      </td>
                      <td className="small muted" style={{ maxWidth: 420 }}>
                        {template.bodyPreview}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {status.account?.mode === "cloud_api" && (
              <div className="card-body" style={{ paddingTop: "0.9rem" }}>
                <p className="tiny muted mb-0">
                  The template names above must exist and be approved in your WhatsApp Business account with matching variable order. Create them in Meta Business Manager before starting a live
                  campaign.
                </p>
              </div>
            )}
          </div>
        )}

        <div className="grid-2">
          <div className="card card-pad">
            <h3>Automatic campaigns (opt-in only)</h3>
            <p className="muted small mb-0">
              A guest is included in a campaign only when <strong>all three</strong> are true: the account is connected, the guest has a generated invitation card for the current design, and the
              guest&apos;s WhatsApp opt-in was recorded. Opt-in is never inferred from a phone number, and a guest can be removed from campaigns by clearing their opt-in on the guest list.
            </p>
            <div className="row mt-2">
              <Link href="/events" className="btn btn-outline btn-sm">
                Go to your events →
              </Link>
            </div>
          </div>
          <div className="card card-pad">
            <h3>Manual sharing needs no connection</h3>
            <p className="muted small mb-0">
              Every generated card can be shared by hand: open the event&apos;s <strong>Invitations</strong> tab, choose “Share…”, download the card, and open WhatsApp with a pre-filled message
              for that guest. Manual shares are recorded as “Marked sent by you” — a note you control, not a delivery confirmation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
