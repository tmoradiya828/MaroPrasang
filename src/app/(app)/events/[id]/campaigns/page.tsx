"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import EventTabs from "@/components/app/EventTabs";
import { Badge, CampaignStatusBadge } from "@/components/ui/Badges";
import Modal from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toaster";
import { api, errorText } from "@/lib/client";
import { formatDateTimeShort } from "@/lib/utils";

type CampaignRow = {
  id: number;
  event_id: number;
  name: string;
  channel: string;
  status: string;
  template_name: string | null;
  template_language: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  total_logs: number;
  sent_logs: number;
  delivered_logs: number;
  read_logs: number;
  failed_logs: number;
  cancelled_logs: number;
  pending_logs: number;
};

type AccountStatus = {
  account: { id: number; status: string; mode: string; displayPhone: string | null; businessName: string | null } | null;
  templates: Array<{ name: string; language: string; category: string; approvalStatus: string; bodyPreview: string }>;
  cloudApiConfigured: boolean;
  note: string;
};

type EligibleGuest = { id: number; name: string; phone: string; reason?: string };

const CREATE_NOTE = "A guest is eligible only with recorded WhatsApp opt-in, a valid phone number and a generated card for the latest design.";

export default function CampaignsPage() {
  const params = useParams<{ id: string }>();
  const eventId = Number(params?.id);
  const router = useRouter();

  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [wa, setWa] = useState<AccountStatus | null>(null);
  const [eligibleGuests, setEligibleGuests] = useState<EligibleGuest[]>([]);
  const [skippedNoOptIn, setSkippedNoOptIn] = useState(0);
  const [skippedNoCard, setSkippedNoCard] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [templateName, setTemplateName] = useState("");
  const [language, setLanguage] = useState("auto");
  const [excluded, setExcluded] = useState<Set<number>>(new Set());
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    if (!Number.isFinite(eventId)) return;
    try {
      const [campaignData, waData, guestData, invData] = await Promise.all([
        api<{ campaigns: CampaignRow[] }>(`/api/events/${eventId}/campaigns`),
        api<AccountStatus>("/api/integrations/whatsapp/status").catch(() => null),
        api<{ guests: Array<{ id: number; name: string; phone_e164: string | null; whatsapp_opt_in: number }> }>(`/api/events/${eventId}/guests`).catch(() => ({ guests: [] })),
        api<{ invitations: Array<{ guest_id: number; status: string; current_version_number: number }> }>(`/api/events/${eventId}/invitations`).catch(() => ({ invitations: [] })),
      ]);
      setCampaigns(campaignData.campaigns);
      setWa(waData);
      const withCard = new Set(invData.invitations.filter((i) => i.status === "generated" && i.current_version_number > 0).map((i) => i.guest_id));
      const eligible: EligibleGuest[] = [];
      let noOptIn = 0;
      let noCard = 0;
      for (const g of guestData.guests) {
        const hasConsent = Number(g.whatsapp_opt_in) === 1 && Boolean(g.phone_e164);
        if (!hasConsent) {
          noOptIn += 1;
          continue;
        }
        if (!withCard.has(g.id)) {
          noCard += 1;
          continue;
        }
        eligible.push({ id: g.id, name: g.name, phone: g.phone_e164 ?? "" });
      }
      setEligibleGuests(eligible);
      setSkippedNoOptIn(noOptIn);
      setSkippedNoCard(noCard);
      setError(null);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void load();
  }, [load]);

  const connected = Boolean(wa?.account && wa.account.status === "connected");
  const isMock = connected && wa?.account?.mode !== "cloud_api";
  const templateOptions = useMemo(() => {
    const list = wa?.templates ?? [];
    return list.length ? list : [{ name: "maroprasang_invitation_v1", language: "en", category: "utility", approvalStatus: "simulated", bodyPreview: "" }];
  }, [wa]);

  function openModal() {
    setName("");
    setLanguage("auto");
    setExcluded(new Set());
    setTemplateName(templateOptions[0]?.name ?? "maroprasang_invitation_v1");
    setModalOpen(true);
  }

  function toggleExcluded(id: number) {
    setExcluded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function createCampaign(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    if (name.trim().length < 2) {
      toast("Give the campaign a name (at least 2 characters).", "error");
      return;
    }
    setCreating(true);
    try {
      const recipients = eligibleGuests.filter((g) => !excluded.has(g.id)).map((g) => g.id);
      if (recipients.length === 0) {
        toast("Include at least one eligible guest in the campaign.", "error");
        return;
      }
      const data = await api<{ campaignId: number; eligible: number; skippedNoOptIn: number; skippedNoCard: number; mode: string }>(`/api/events/${eventId}/campaigns`, {
        body: {
          name: name.trim(),
          template_name: templateName,
          language,
          ...(excluded.size > 0 ? { guest_ids: recipients } : {}),
        },
      });
      toast(`Draft created with ${data.eligible} eligible guest${data.eligible === 1 ? "" : "s"}. Review and start it from the campaign page.`, "success");
      setModalOpen(false);
      router.push(`/events/${eventId}/campaigns/${data.campaignId}`);
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="page">
      <div className="crumbs">
        <Link href="/events">Events</Link>
        <span className="breadcrumb-sep">/</span>
        <Link href={`/events/${eventId}`}>Event</Link>
        <span className="breadcrumb-sep">/</span>
        <span>WhatsApp campaigns</span>
      </div>
      <div className="page-head">
        <div>
          <h1>WhatsApp campaigns</h1>
          <p className="sub">Send an approved WhatsApp template with each guest&apos;s personalised RSVP link. Only guests with recorded opt-in and a generated card are included.</p>
        </div>
        <div className="row">
          <Link href="/whatsapp" className="btn btn-outline">
            WhatsApp connection
          </Link>
          <button type="button" className="btn btn-primary" disabled={!connected || eligibleGuests.length === 0} onClick={openModal} title={!connected ? "Connect WhatsApp first" : eligibleGuests.length === 0 ? "No eligible guests yet" : undefined}>
            + New campaign
          </button>
        </div>
      </div>

      <EventTabs eventId={eventId} active="campaigns" />

      {loading ? (
        <div className="loading-block">
          <span className="spinner" /> Loading campaigns…
        </div>
      ) : error ? (
        <div className="alert alert-error">
          <span>{error}</span>
          <button type="button" className="btn-link" onClick={() => void load()}>
            Retry
          </button>
        </div>
      ) : (
        <div className="stack-lg">
          {!connected && (
            <div className="alert alert-warn">
              <span>⚠️</span>
              <div className="row between grow">
                <span>
                  <strong>No WhatsApp account is connected.</strong> Connect in Mock mode (simulated) or with the official Cloud API before creating a campaign. You can still share cards manually
                  from the Invitations tab.
                </span>
                <Link href="/whatsapp" className="btn btn-sm btn-gold">
                  Connect WhatsApp
                </Link>
              </div>
            </div>
          )}

          {connected && isMock && (
            <div className="alert alert-warn">
              <span>🧪</span>
              <div>
                <strong>Mock mode is active (simulated).</strong> Starting a campaign will not send anything on WhatsApp — each message&apos;s sent/delivered/read status is simulated on a timer and
                labelled “simulated”.
              </div>
            </div>
          )}

          <div className="stat-grid">
            <div className="stat accent">
              <div className="stat-label">Eligible guests right now</div>
              <div className="stat-value">{eligibleGuests.length}</div>
              <div className="stat-foot">recorded opt-in + generated card + phone</div>
            </div>
            <div className="stat">
              <div className="stat-label">Skipped — no opt-in</div>
              <div className="stat-value">{skippedNoOptIn}</div>
              <div className="stat-foot">opt-in is never inferred from a number</div>
            </div>
            <div className="stat">
              <div className="stat-label">Skipped — no card yet</div>
              <div className="stat-value">{skippedNoCard}</div>
              <div className="stat-foot">
                <Link href={`/events/${eventId}/invitations`}>Generate cards →</Link>
              </div>
            </div>
            <div className="stat">
              <div className="stat-label">Campaigns</div>
              <div className="stat-value">{campaigns.length}</div>
              <div className="stat-foot">for this event</div>
            </div>
          </div>

          {eligibleGuests.length === 0 && connected && (
            <div className="alert alert-info">
              <span>ℹ️</span>
              <div>
                No guest is eligible yet. A guest needs (1) a generated invitation card for the latest design — go to <Link href={`/events/${eventId}/invitations`}>Invitations</Link> and generate
                cards, and (2) recorded WhatsApp opt-in — tick “Guest agreed to receive WhatsApp messages” on the <Link href={`/events/${eventId}/guests`}>guest list</Link> for guests who actually
                agreed.
              </div>
            </div>
          )}

          <div className="card">
            <div className="card-head">
              <h3>Campaign history</h3>
              <span className="muted small">{campaigns.length} campaign{campaigns.length === 1 ? "" : "s"}</span>
            </div>
            {campaigns.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">📣</div>
                <h3>No campaigns yet</h3>
                <p>Create a campaign to send an approved WhatsApp template with a personalised RSVP link to eligible guests. Messages go out only after you press “Start”.</p>
                <button type="button" className="btn btn-primary" disabled={!connected || eligibleGuests.length === 0} onClick={openModal}>
                  + New campaign
                </button>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Campaign</th>
                      <th>Status</th>
                      <th>Messages</th>
                      <th>Sent</th>
                      <th>Delivered</th>
                      <th>Read</th>
                      <th>Failed</th>
                      <th>Created</th>
                      <th className="right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {campaigns.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <Link href={`/events/${eventId}/campaigns/${c.id}`} className="strong">
                            {c.name}
                          </Link>
                          <div className="tiny muted mono">
                            {c.template_name} · {c.template_language}
                          </div>
                        </td>
                        <td>
                          <CampaignStatusBadge status={c.status} />
                        </td>
                        <td>{c.total_logs}</td>
                        <td>{c.sent_logs + c.delivered_logs + c.read_logs}</td>
                        <td>{c.delivered_logs + c.read_logs}</td>
                        <td>{c.read_logs}</td>
                        <td style={c.failed_logs > 0 ? { color: "var(--red-600)" } : undefined}>{c.failed_logs}</td>
                        <td className="nowrap small muted">{formatDateTimeShort(c.created_at)}</td>
                        <td className="actions">
                          <Link href={`/events/${eventId}/campaigns/${c.id}`} className="btn btn-sm btn-soft">
                            Open
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {modalOpen && (
        <Modal
          title="New WhatsApp campaign"
          onClose={() => {
            if (!creating) setModalOpen(false);
          }}
          closeOnBackdrop={!creating}
          size="lg"
          footer={
            <>
              <button type="button" className="btn btn-ghost" disabled={creating} onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" form="campaign-form" className="btn btn-primary" disabled={creating || eligibleGuests.length === 0}>
                {creating ? <span className="spinner light" /> : null}
                Create draft
              </button>
            </>
          }
        >
          <form id="campaign-form" onSubmit={createCampaign} noValidate>
            {connected && isMock && (
              <div className="alert alert-warn mb-2">
                <span>🧪</span>
                <div>
                  <strong>Mock mode:</strong> statuses for this campaign will be simulated. Nothing is sent to WhatsApp.
                </div>
              </div>
            )}

            <div className="field">
              <label htmlFor="campaign-name">Campaign name *</label>
              <input id="campaign-name" className="input" value={name} maxLength={120} placeholder="e.g. Wedding invite — first round" onChange={(e) => setName(e.target.value)} autoFocus />
            </div>

            <div className="grid-2" style={{ gap: "0.8rem" }}>
              <div className="field">
                <label htmlFor="campaign-template">Message template</label>
                <select
                  id="campaign-template"
                  className="select"
                  value={templateName}
                  onChange={(e) => {
                    setTemplateName(e.target.value);
                    const found = templateOptions.find((t) => t.name === e.target.value);
                    if (found && language !== "auto") setLanguage(found.language);
                  }}
                >
                  {templateOptions.map((t) => (
                    <option key={`${t.name}-${t.language}`} value={t.name}>
                      {t.name} ({t.language.toUpperCase()})
                    </option>
                  ))}
                </select>
                <p className="hint">{isMock ? "Simulated template list." : "Approved templates from your WhatsApp Business account."}</p>
              </div>
              <div className="field">
                <label htmlFor="campaign-language">Template language</label>
                <select id="campaign-language" className="select" value={language} onChange={(e) => setLanguage(e.target.value)}>
                  <option value="auto">Match each guest&apos;s language</option>
                  <option value="en">English (en)</option>
                  <option value="gu">Gujarati (gu)</option>
                  <option value="hi">Hindi (hi)</option>
                </select>
              </div>
            </div>

            <div className="field">
              <span className="field-label">
                Recipients ({excluded.size > 0 ? `${Math.max(0, eligibleGuests.length - excluded.size)} of ${eligibleGuests.length} eligible` : `all ${eligibleGuests.length} eligible`})
              </span>
              <p className="hint" style={{ marginBottom: "0.4rem" }}>
                {CREATE_NOTE} {skippedNoOptIn} guest{skippedNoOptIn === 1 ? "" : "s"} skipped for missing opt-in, {skippedNoCard} for missing card.
              </p>
              <div className="table-wrap" style={{ border: "1px solid var(--line)", maxHeight: 220, overflowY: "auto" }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th style={{ width: 36 }} />
                      <th>Eligible guest</th>
                      <th>Phone</th>
                    </tr>
                  </thead>
                  <tbody>
                    {eligibleGuests.map((g) => (
                      <tr key={g.id}>
                        <td>
                          <input type="checkbox" aria-label={`Include ${g.name}`} checked={!excluded.has(g.id)} onChange={() => toggleExcluded(g.id)} />
                        </td>
                        <td className="strong">{g.name}</td>
                        <td className="nowrap small">{g.phone}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="hint" style={{ marginTop: "0.4rem" }}>
                Everyone eligible is included by default. Untick anyone you want to leave out for now — they can be added in a later campaign.
              </p>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
