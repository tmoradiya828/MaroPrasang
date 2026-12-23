"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api, errorText } from "@/lib/client";
import { Badge } from "@/components/ui/Badges";
import { toast } from "@/components/ui/Toaster";
import { formatEventDateTime } from "@/lib/design";

type EventListRow = {
  id: number;
  title: string;
  category: string;
  host_name: string | null;
  event_date: string;
  preferred_language: string;
  venue_name: string | null;
  status: "active" | "archived";
  guest_rows: number;
  guest_total: number;
  invitation_count: number;
  invited_heads: number;
  rsvp_count: number;
  template_slug: string | null;
  design_id: number | null;
};

const CATEGORY_LABELS: Record<string, string> = {
  wedding: "Wedding",
  engagement: "Engagement",
  birthday: "Birthday",
  anniversary: "Anniversary",
  housewarming: "Housewarming",
  "baby-shower": "Baby Shower",
  religious: "Religious",
  business: "Business",
};

export default function EventsPage() {
  const [events, setEvents] = useState<EventListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"all" | "active" | "archived">("all");
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api<{ events: EventListRow[] }>("/api/events");
      setEvents(data.events);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    if (tab === "all") return events;
    return events.filter((event) => event.status === tab);
  }, [events, tab]);

  async function toggleArchive(event: EventListRow) {
    const archiving = event.status === "active";
    if (archiving && !window.confirm(`Archive “${event.title}”? You can restore it any time from the Archived tab.`)) return;
    setBusyId(event.id);
    try {
      await api(`/api/events/${event.id}`, { method: "DELETE" });
      toast(archiving ? "Event archived." : "Event restored.", "success");
      await load();
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Events</span>
          <h1>Your events</h1>
          <p className="sub">Every celebration you are managing with MaroPrasang.</p>
        </div>
        <Link href="/events/new" className="btn btn-primary">
          + New event
        </Link>
      </div>

      <div className="tabs mb-3" role="tablist" aria-label="Filter events">
        {(["all", "active", "archived"] as const).map((key) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} className={`tab ${tab === key ? "active" : ""}`} onClick={() => setTab(key)}>
            {key === "all" ? `All (${events.length})` : key === "active" ? `Active (${events.filter((e) => e.status === "active").length})` : `Archived (${events.filter((e) => e.status === "archived").length})`}
          </button>
        ))}
      </div>

      {loading && events.length === 0 ? (
        <div className="loading-block">
          <span className="spinner spinner-lg" /> Loading events…
        </div>
      ) : error ? (
        <div className="alert alert-error" role="alert">
          <div className="grow">{error}</div>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => void load()}>
            Try again
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <div className="empty">
            <div className="empty-icon">❖</div>
            <h3>{tab === "archived" ? "No archived events" : tab === "active" ? "No active events" : "No events yet"}</h3>
            <p>
              {tab === "archived"
                ? "Events you archive are kept here so you can restore them later."
                : "Create an event, choose a template and invite your guests in minutes."}
            </p>
            {tab !== "archived" ? (
              <Link href="/events/new" className="btn btn-primary">
                Create an event
              </Link>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="stack">
          {filtered.map((event) => (
            <div key={event.id} className="card" style={{ opacity: event.status === "archived" ? 0.82 : 1 }}>
              <div className="card-body event-row">
                <Link href={`/events/${event.id}`} className="event-thumb" style={{ display: "block" }} aria-label={`Open ${event.title}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/templates/${event.template_slug ?? "royal-violet"}.png`} alt="" />
                </Link>
                <div style={{ minWidth: 0 }}>
                  <div className="row tight mb-1" style={{ gap: "0.4rem" }}>
                    <Link href={`/events/${event.id}`} style={{ color: "inherit", textDecoration: "none" }}>
                      <h3 style={{ margin: 0 }}>{event.title}</h3>
                    </Link>
                    <Badge tone={event.status === "active" ? "green" : "grey"}>{event.status === "active" ? "Active" : "Archived"}</Badge>
                    <Badge tone="purple">{CATEGORY_LABELS[event.category] ?? event.category}</Badge>
                  </div>
                  <div className="event-meta">
                    <span>📅 {formatEventDateTime(event.event_date, event.preferred_language)}</span>
                    {event.venue_name ? <span>📍 {event.venue_name}</span> : null}
                    {event.host_name ? <span>✎ {event.host_name}</span> : null}
                  </div>
                  <div className="event-stats">
                    <Badge tone="grey">{event.guest_rows} guests · {event.guest_total} heads</Badge>
                    <Badge tone={event.invitation_count > 0 ? "green" : "grey"}>{event.invitation_count} cards ready</Badge>
                    <Badge tone={event.rsvp_count > 0 ? "gold" : "grey"}>{event.rsvp_count} RSVP responses</Badge>
                  </div>
                </div>
                <div className="event-actions">
                  <Link href={`/events/${event.id}`} className="btn btn-primary btn-sm">
                    Open event
                  </Link>
                  <Link href={`/events/${event.id}/editor`} className="btn btn-outline btn-sm">
                    Edit design
                  </Link>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={busyId === event.id} onClick={() => void toggleArchive(event)}>
                    {busyId === event.id ? "Working…" : event.status === "active" ? "Archive" : "Restore"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
