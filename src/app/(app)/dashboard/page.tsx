"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, errorText } from "@/lib/client";
import { Badge } from "@/components/ui/Badges";
import { formatDateShort, timeAgo } from "@/lib/utils";

type Upcoming = {
  id: number;
  title: string;
  category: string;
  event_date: string;
  dateLabel: string;
  timeLabel: string;
  venue_name: string | null;
  guest_rows: number;
  card_count: number;
  status: string;
};

type DashboardData = {
  user: { id: number; name: string; role: string; organization: string | null; isAdmin: boolean };
  credits: number;
  stats: {
    activeEvents: number;
    archivedEvents: number;
    guests: number;
    invitedHeads: number;
    cardsGenerated: number;
    markedSent: number;
    attending: number;
    attendingHeads: number;
    rsvpResponses: number;
  };
  upcoming: Upcoming[];
  recentActivity: Array<{ id: number; action: string; entity_type: string; entity_id: number | null; event_id: number | null; created_at: string; event_title: string | null }>;
  recentRsvps: Array<{ id: number; response: string; attending_count: number; note: string | null; responded_at: string; guest_name: string; event_title: string }>;
};

const ACTION_LABELS: Record<string, string> = {
  event_created: "created an event",
  event_updated: "updated event details",
  event_archived: "archived an event",
  event_restored: "restored an event",
  design_saved: "saved the design",
  design_created_from_template: "applied a template",
  guest_added: "added a guest",
  guest_updated: "updated a guest",
  guest_deleted: "removed a guest",
  guests_optin_bulk: "recorded WhatsApp opt-in",
  guest_import_uploaded: "uploaded a guest list",
  guest_import_validated: "validated a guest list",
  guest_import_confirmed: "imported guests",
  invitations_generate_queued: "queued card generation",
  invitations_regenerate_queued: "queued card regeneration",
  invitation_regenerate_queued: "regenerated a card",
  manual_share_prepare: "prepared a WhatsApp share",
  manual_share_share_opened: "opened WhatsApp for a guest",
  manual_share_user_marked_sent: "marked a card as sent",
  manual_share_download_only: "downloaded a card",
  campaign_created: "created a WhatsApp campaign",
  campaign_started: "started a WhatsApp campaign",
  campaign_cancelled: "cancelled a WhatsApp campaign",
  file_uploaded: "uploaded a file",
  design_asset_uploaded: "uploaded a design image",
  profile_updated: "updated their profile",
  profile_updated_dot: "updated their profile",
  mock_checkout: "completed a mock checkout",
  razorpay_order_created: "started a Razorpay checkout",
  rsvp_submitted: "received an RSVP",
  auth_login: "signed in",
  account_registered: "created an account",
  demo_seeded: "loaded the demo workspace",
  event_deleted_permanently: "deleted an event",
  event_session_added: "added a function or session",
  file_removed: "removed a file",
  whatsapp_connected: "connected WhatsApp",
  whatsapp_disconnected: "disconnected WhatsApp",
  whatsapp_webhook_processed: "processed a WhatsApp status update",
  razorpay_webhook_processed: "received a payment confirmation",
  admin_user_updated: "updated a user account",
  admin_template_updated: "updated a template",
};

function actionLabel(action: string): string {
  // Activity rows store a mix of "auth.login" and "guest_added" style names; normalise before lookup.
  const key = action.replace(/\./g, "_");
  return ACTION_LABELS[action] ?? ACTION_LABELS[key] ?? key.replace(/_/g, " ");
}

const RSVP_LABELS: Record<string, { label: string; tone: "green" | "red" | "amber" }> = {
  attending: { label: "Attending", tone: "green" },
  declined: { label: "Declined", tone: "red" },
  maybe: { label: "Maybe", tone: "amber" },
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api<DashboardData>("/api/dashboard"));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="loading-block">
        <span className="spinner spinner-lg" /> Loading your dashboard…
      </div>
    );
  }
  if (error && !data) {
    return (
      <div className="alert alert-error" role="alert">
        <div className="grow">{error}</div>
        <button type="button" className="btn btn-sm btn-outline" onClick={() => void load()}>
          Try again
        </button>
      </div>
    );
  }
  if (!data) return null;

  const { stats } = data;
  const firstName = data.user.name.split(" ")[0];

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Overview</span>
          <h1>Namaste, {firstName} 👋</h1>
          <p className="sub">Here’s how your invitations, guests and RSVPs are doing.</p>
        </div>
        <div className="row">
          <Link href="/templates" className="btn btn-outline">
            Browse templates
          </Link>
          <Link href="/events/new" className="btn btn-primary">
            + New event
          </Link>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat accent">
          <div className="stat-label">✦ Credits available</div>
          <div className="stat-value">{data.credits}</div>
          <div className="stat-foot">
            <Link href="/billing" style={{ color: "var(--gold-200)" }}>
              Top up credits →
            </Link>
          </div>
        </div>
        <div className="stat">
          <div className="stat-label">❖ Active events</div>
          <div className="stat-value">{stats.activeEvents}</div>
          <div className="stat-foot">{stats.archivedEvents} archived</div>
        </div>
        <div className="stat">
          <div className="stat-label">👥 Guests invited</div>
          <div className="stat-value">{stats.guests}</div>
          <div className="stat-foot">{stats.invitedHeads} total heads</div>
        </div>
        <div className="stat">
          <div className="stat-label">✓ RSVP responses</div>
          <div className="stat-value">{stats.rsvpResponses}</div>
          <div className="stat-foot">
            {stats.attending} attending · {stats.attendingHeads} heads
          </div>
        </div>
      </div>

      <div className="split mt-3">
        <div className="stack">
          <div className="card">
            <div className="card-head">
              <h2>Upcoming events</h2>
              <Link href="/events" className="btn-link small">
                View all events
              </Link>
            </div>
            <div className="card-body">
              {data.upcoming.length === 0 ? (
                <div className="empty">
                  <div className="empty-icon">✦</div>
                  <h3>No active events yet</h3>
                  <p>Start with a template and your first personalised invitation is minutes away.</p>
                  <Link href="/events/new" className="btn btn-primary">
                    Create your first event
                  </Link>
                </div>
              ) : (
                <div className="stack">
                  {data.upcoming.map((event) => (
                    <Link key={event.id} href={`/events/${event.id}`} className="event-card">
                      <div className="event-thumb">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/templates/${templatePreviewForCategory(event.category)}.png`} alt="" />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <h3>{event.title}</h3>
                        <div className="event-meta">
                          <span>📅 {event.dateLabel}</span>
                          <span>🕒 {event.timeLabel}</span>
                          {event.venue_name ? <span>📍 {event.venue_name}</span> : null}
                        </div>
                        <div className="event-stats">
                          <Badge tone="purple">{event.guest_rows} guests</Badge>
                          <Badge tone={event.card_count > 0 ? "green" : "grey"}>{event.card_count} cards ready</Badge>
                          <Badge tone="gold">{formatDateShort(event.event_date)}</Badge>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h2>Recent activity</h2>
            </div>
            <div className="card-body">
              {data.recentActivity.length === 0 ? (
                <div className="empty-compact">
                  <span className="empty-icon" aria-hidden="true">
                    🕘
                  </span>
                  <p>Your recent actions will appear here.</p>
                </div>
              ) : (
                <div className="stack-sm">
                  {data.recentActivity.map((item, idx) => (
                    <div
                      key={item.id}
                      className="row"
                      style={{
                        alignItems: "flex-start",
                        fontSize: "0.88rem",
                        paddingBottom: idx < data.recentActivity.length - 1 ? "0.55rem" : 0,
                        borderBottom: idx < data.recentActivity.length - 1 ? "1px solid var(--line)" : undefined,
                      }}
                    >
                      <span className="avatar" style={{ width: 28, height: 28, fontSize: "0.7rem", flex: "none" }}>
                        ✦
                      </span>
                      <div className="grow">
                        <div>
                          You {actionLabel(item.action)}
                          {item.event_title ? (
                            <>
                              {" "}
                              in <strong>{item.event_title}</strong>
                            </>
                          ) : null}
                        </div>
                        <div className="tiny muted">{timeAgo(item.created_at)}</div>
                      </div>
                      {item.event_id ? (
                        <Link href={`/events/${item.event_id}`} className="btn-link small">
                          Open
                        </Link>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-head">
              <h2>Latest RSVPs</h2>
            </div>
            <div className="card-body">
              {data.recentRsvps.length === 0 ? (
                <div className="empty-compact">
                  <span className="empty-icon" aria-hidden="true">
                    📨
                  </span>
                  <p>No RSVP responses yet. They appear here the moment a guest responds.</p>
                </div>
              ) : (
                <div className="stack-sm">
                  {data.recentRsvps.map((rsvp) => {
                    const meta = RSVP_LABELS[rsvp.response] ?? { label: rsvp.response, tone: "amber" as const };
                    return (
                      <div key={rsvp.id} className="stack-sm" style={{ gap: "0.15rem", paddingBottom: "0.55rem", borderBottom: "1px solid var(--line)" }}>
                        <div className="row between" style={{ gap: "0.4rem" }}>
                          <strong className="small">{rsvp.guest_name}</strong>
                          <Badge tone={meta.tone}>
                            {meta.label}
                            {rsvp.response === "attending" ? ` · ${rsvp.attending_count}` : ""}
                          </Badge>
                        </div>
                        <div className="tiny muted">
                          {rsvp.event_title} · {timeAgo(rsvp.responded_at)}
                        </div>
                        {rsvp.note ? <div className="small">“{rsvp.note}”</div> : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h2>Cards &amp; sharing</h2>
            </div>
            <div className="card-body">
              <div className="stack-sm">
                <div className="row between">
                  <span className="muted small">Personalised cards generated</span>
                  <strong>{stats.cardsGenerated}</strong>
                </div>
                <div className="row between">
                  <span className="muted small">Marked sent by you on WhatsApp</span>
                  <strong>{stats.markedSent}</strong>
                </div>
                <div className="progress" aria-hidden="true">
                  <span style={{ width: `${stats.guests ? Math.min(100, Math.round((stats.markedSent / stats.guests) * 100)) : 0}%` }} />
                </div>
                <p className="tiny muted mb-0">
                  Manual shares are recorded as “marked sent by you”. MaroPrasang cannot confirm delivery or read receipts for manual
                  WhatsApp shares.
                </p>
              </div>
            </div>
          </div>

          <div className="card card-pad" style={{ background: "linear-gradient(140deg, var(--purple-900), var(--purple-600))", color: "#fff", border: "none" }}>
            <h3 style={{ color: "#fff" }}>Quick start</h3>
            <p className="small" style={{ color: "rgba(255,255,255,0.82)" }}>
              New here? Pick a template, add a few guests and generate your first card.
            </p>
            <div className="row tight">
              <Link href="/events/new" className="btn btn-gold btn-sm">
                New event
              </Link>
              <Link href="/templates" className="btn btn-white btn-sm">
                See templates
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function templatePreviewForCategory(category: string): string {
  const map: Record<string, string> = {
    wedding: "royal-violet",
    engagement: "blush-engagement",
    birthday: "pastel-bloom",
    anniversary: "midnight-gala",
    housewarming: "griha-arambh",
    "baby-shower": "little-star",
    religious: "sneh-sammelan",
    business: "executive-summit",
  };
  return map[category] ?? "royal-violet";
}
