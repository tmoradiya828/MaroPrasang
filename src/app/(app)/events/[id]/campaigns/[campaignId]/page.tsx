"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import EventTabs from "@/components/app/EventTabs";
import { Badge, CampaignStatusBadge, MessageStatusBadge } from "@/components/ui/Badges";
import { toast } from "@/components/ui/Toaster";
import { api, errorText } from "@/lib/client";
import { formatDateTimeShort } from "@/lib/utils";

type Campaign = {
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
};

type MessageLog = {
  id: number;
  invitation_id: number | null;
  guest_id: number | null;
  provider: string;
  provider_message_id: string | null;
  status: string;
  provider_status: string | null;
  error_code: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
  guest_name: string | null;
  phone_e164: string | null;
  whatsapp_opt_in: number | null;
};

type Summary = { total: number; draft: number; queued: number; submitted: number; sent: number; delivered: number; read: number; failed: number; cancelled: number };

type CampaignResponse = { campaign: Campaign; logs: MessageLog[]; summary: Summary };

type ActionResult = { status: string; submitted?: number; blocked?: number; failed?: number; simulated?: boolean };

export default function CampaignDetailPage() {
  const params = useParams<{ id: string; campaignId: string }>();
  const eventId = Number(params?.id);
  const campaignId = Number(params?.campaignId);

  const [data, setData] = useState<CampaignResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acting, setActing] = useState<string | null>(null);
  const [mode, setMode] = useState<string | null>(null);

  const load = useCallback(
    async (quiet = false) => {
      if (!Number.isFinite(campaignId)) return;
      if (!quiet) setLoading(true);
      try {
        const result = await api<CampaignResponse>(`/api/campaigns/${campaignId}`);
        setData(result);
        setError(null);
      } catch (err) {
        if (!quiet) setError(errorText(err));
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [campaignId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    api<{ account: { mode: string } | null }>("/api/integrations/whatsapp/status")
      .then((s) => setMode(s.account?.mode ?? null))
      .catch(() => undefined);
  }, []);

  const status = data?.campaign.status ?? null;
  const running = status === "running";

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => void load(true), 1500);
    return () => window.clearInterval(timer);
  }, [running, load]);

  async function act(action: "start" | "pause" | "resume" | "cancel") {
    if (!data) return;
    const simulated = data.logs.length > 0 ? data.logs[0].provider === "mock" : mode !== "cloud_api";
    const count = data.summary.total;
    if (action === "start") {
      const message = simulated
        ? `Start “${data.campaign.name}”?\n\nMock mode is active (simulated): ${count} message${count === 1 ? "" : "s"} will be marked sent → delivered → read on a timer. Nothing is sent to WhatsApp.`
        : `Start “${data.campaign.name}”?\n\nThis will send real WhatsApp template messages to ${count} opted-in guest${count === 1 ? "" : "s"} through the official Cloud API.`;
      if (!window.confirm(message)) return;
    }
    if (action === "cancel" && !window.confirm(`Cancel “${data.campaign.name}”? Messages that have not been sent yet are cancelled and cannot be resumed.`)) return;
    setActing(action);
    try {
      const result = await api<ActionResult>(`/api/campaigns/${campaignId}/action`, { body: { action } });
      if (action === "start" || action === "resume") {
        toast(action === "start" ? `Campaign started${simulated ? " (simulated)" : ""}.` : "Campaign resumed.", "success");
        if (result.simulated) toast("Mock mode: delivery statuses on this page are simulated.", "info");
      } else if (action === "pause") toast("Campaign paused. Remaining messages will wait until you resume.", "success");
      else toast("Campaign cancelled.", "success");
      await load(true);
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setActing(null);
    }
  }

  if (loading) {
    return (
      <div className="page">
        <div className="loading-block">
          <span className="spinner" /> Loading campaign…
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="page">
        <div className="alert alert-error">
          <span>{error ?? "Campaign not found."}</span>
          <button type="button" className="btn-link" onClick={() => void load()}>
            Retry
          </button>
          <Link href={`/events/${eventId}/campaigns`} className="btn-link">
            Back to campaigns
          </Link>
        </div>
      </div>
    );
  }

  const { campaign, logs, summary } = data;
  const simulated = logs.length > 0 ? logs[0].provider === "mock" : mode !== "cloud_api";
  const inFlight = summary.draft + summary.queued + summary.submitted;
  const processed = summary.sent + summary.delivered + summary.read + summary.failed + summary.cancelled;
  const pct = summary.total > 0 ? Math.round((processed / summary.total) * 100) : 0;

  return (
    <div className="page">
      <div className="crumbs">
        <Link href="/events">Events</Link>
        <span className="breadcrumb-sep">/</span>
        <Link href={`/events/${eventId}`}>Event</Link>
        <span className="breadcrumb-sep">/</span>
        <Link href={`/events/${eventId}/campaigns`}>Campaigns</Link>
        <span className="breadcrumb-sep">/</span>
        <span>{campaign.name}</span>
      </div>
      <div className="page-head">
        <div>
          <div className="row tight mb-1">
            <h1 className="mb-0">{campaign.name}</h1>
            <CampaignStatusBadge status={campaign.status} />
            {simulated ? <Badge tone="amber">Mock mode · simulated</Badge> : <Badge tone="purple">Official Cloud API</Badge>}
          </div>
          <p className="sub">
            Template <span className="mono">{campaign.template_name}</span> · language {campaign.template_language} · created {formatDateTimeShort(campaign.created_at)}
            {campaign.started_at ? ` · started ${formatDateTimeShort(campaign.started_at)}` : ""}
            {campaign.completed_at ? ` · finished ${formatDateTimeShort(campaign.completed_at)}` : ""}
          </p>
        </div>
        <div className="row">
          <Link href={`/events/${eventId}/campaigns`} className="btn btn-ghost">
            ← All campaigns
          </Link>
          {(campaign.status === "draft" || campaign.status === "paused") && (
            <button type="button" className="btn btn-primary" disabled={acting !== null} onClick={() => void act(campaign.status === "draft" ? "start" : "resume")}>
              {acting === "start" || acting === "resume" ? <span className="spinner light" /> : "▶"}
              {campaign.status === "draft" ? (simulated ? "Start campaign (simulated)" : "Start campaign") : "Resume campaign"}
            </button>
          )}
          {campaign.status === "running" && (
            <button type="button" className="btn btn-outline" disabled={acting !== null} onClick={() => void act("pause")}>
              {acting === "pause" ? <span className="spinner" /> : "⏸"} Pause
            </button>
          )}
          {["draft", "running", "paused"].includes(campaign.status) && (
            <button type="button" className="btn btn-danger" disabled={acting !== null} onClick={() => void act("cancel")}>
              {acting === "cancel" ? <span className="spinner" /> : null}
              Cancel campaign
            </button>
          )}
        </div>
      </div>

      <EventTabs eventId={eventId} active="campaigns" />

      <div className="stack-lg">
        {simulated ? (
          <div className="alert alert-warn">
            <span>🧪</span>
            <div>
              <strong>Simulated campaign.</strong> This campaign was created with the Mock WhatsApp provider. No message is sent to WhatsApp — every “sent”, “delivered” and “read” status below is
              simulated on a short timer to demonstrate the workflow. Connect the official WhatsApp Cloud API on the <Link href="/whatsapp">WhatsApp page</Link> to send real template messages.
            </div>
          </div>
        ) : (
          <div className="alert alert-info">
            <span>ℹ️</span>
            <div>
              Messages are sent as an approved WhatsApp template to guests who have recorded opt-in and a generated card. Delivery statuses are updated by WhatsApp webhooks.
            </div>
          </div>
        )}

        {campaign.status === "draft" && (
          <div className="alert alert-info">
            <span>ℹ️</span>
            <div>
              This campaign is a <strong>draft</strong> — nothing has been sent. Review the recipient list below, then press “{simulated ? "Start campaign (simulated)" : "Start campaign"}” when you are ready. Drafts can
              be cancelled without sending anything.
            </div>
          </div>
        )}

        <div className="stat-grid">
          <div className="stat accent">
            <div className="stat-label">Recipients</div>
            <div className="stat-value">{summary.total}</div>
            <div className="stat-foot">{inFlight} still in flight</div>
          </div>
          <div className="stat">
            <div className="stat-label">Sent</div>
            <div className="stat-value">{summary.sent + summary.delivered + summary.read}</div>
            <div className="stat-foot">{simulated ? "simulated accepted by provider" : "accepted by WhatsApp"}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Delivered / Read</div>
            <div className="stat-value">
              {summary.delivered + summary.read}
              <span style={{ fontSize: "0.95rem", fontWeight: 500, color: "var(--muted)" }}> / {summary.read}</span>
            </div>
            <div className="stat-foot">{simulated ? "simulated statuses" : "from WhatsApp webhooks"}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Failed / Cancelled</div>
            <div className="stat-value" style={summary.failed > 0 ? { color: "var(--red-600)" } : undefined}>
              {summary.failed}
              <span style={{ fontSize: "0.95rem", fontWeight: 500, color: "var(--muted)" }}> / {summary.cancelled}</span>
            </div>
            <div className="stat-foot">{summary.failed > 0 ? "see error column below" : "no failures"}</div>
          </div>
        </div>

        <div className="card card-pad-sm">
          <div className="row between mb-1">
            <span className="strong small">
              Progress — {processed} of {summary.total} message{summary.total === 1 ? "" : "s"} finished
            </span>
            <span className="tiny muted">
              {pct}%{running ? " · live, refreshing…" : ""}
            </span>
          </div>
          <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h3>Messages</h3>
            <div className="row tight">
              <Badge tone="grey">Draft {summary.draft}</Badge>
              <Badge tone="grey">Queued {summary.queued}</Badge>
              <Badge tone="amber">Submitted {summary.submitted}</Badge>
              <Badge tone="blue">Sent {summary.sent}</Badge>
              <Badge tone="green">Delivered {summary.delivered + summary.read}</Badge>
              {summary.failed > 0 && <Badge tone="red">Failed {summary.failed}</Badge>}
            </div>
          </div>
          {logs.length === 0 ? (
            <div className="table-empty">This campaign has no messages.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Guest</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th>Provider message ID</th>
                    <th>Last update</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log, index) => (
                    <tr key={log.id}>
                      <td className="muted">{index + 1}</td>
                      <td>
                        <div className="strong">{log.guest_name ?? "Deleted guest"}</div>
                        {log.whatsapp_opt_in !== null && Number(log.whatsapp_opt_in) !== 1 && <Badge tone="red">Opt-in missing at send time</Badge>}
                      </td>
                      <td className="nowrap small">{log.phone_e164 ?? "—"}</td>
                      <td>
                        <div className="row tight">
                          <MessageStatusBadge status={log.status} />
                          {log.provider === "mock" && <span className="tiny muted">simulated</span>}
                        </div>
                      </td>
                      <td className="mono tiny" style={{ maxWidth: 190, wordBreak: "break-all" }}>
                        {log.provider_message_id ?? <span className="muted">—</span>}
                      </td>
                      <td className="nowrap small muted">{formatDateTimeShort(log.updated_at)}</td>
                      <td className="small" style={{ maxWidth: 260 }}>
                        {log.error_message ? (
                          <span style={{ color: "var(--red-600)" }}>{log.error_message}</span>
                        ) : log.status === "draft" ? (
                          <span className="muted">Waiting for you to start the campaign</span>
                        ) : log.status === "cancelled" ? (
                          <span className="muted">Cancelled before sending</span>
                        ) : log.provider === "mock" ? (
                          <span className="muted">Simulated status — not a real WhatsApp status</span>
                        ) : (
                          <span className="muted">{log.provider_status ?? "—"}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {campaign.status === "completed" && (
          <div className="alert alert-success">
            <span>✓</span>
            <div>
              Campaign completed{simulated ? " (simulated statuses)" : ""}. Of {summary.total} recipient{summary.total === 1 ? "" : "s"}: {summary.delivered + summary.read} delivered, {summary.sent} sent,{" "}
              {summary.failed} failed, {summary.cancelled} cancelled. Replies and RSVPs arrive through each guest&apos;s RSVP link and appear on the guest list.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
