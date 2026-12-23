"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, ApiError, errorText } from "@/lib/client";
import EventTabs from "@/components/app/EventTabs";
import Modal from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badges";
import { toast } from "@/components/ui/Toaster";
import { formatDateShort, formatDateTimeShort } from "@/lib/utils";

type EventRow = {
  id: number;
  title: string;
  category: string;
  host_name: string | null;
  timezone: string;
  event_date: string;
  preferred_language: string;
  venue_name: string | null;
  venue_address: string | null;
  map_url: string | null;
  rsvp_enabled: number;
  rsvp_deadline: string | null;
  max_guest_count: number;
  status: "active" | "archived";
  created_at: string;
  updated_at: string;
};

type SessionRow = {
  id: number;
  title: string;
  starts_at: string;
  ends_at: string | null;
  venue_name: string | null;
  sort_order: number;
};

type FileRow = {
  id: number;
  name: string;
  mimeType: string;
  sizeBytes: number;
  pageCount: number | null;
  kind: string;
  processingStatus: string;
  createdAt: string;
  previewUrl: string;
  downloadUrl: string;
};

type EventResponse = { event: EventRow; sessions: SessionRow[]; designId: number | null };

const CATEGORIES: Array<[string, string]> = [
  ["wedding", "Wedding"],
  ["engagement", "Engagement"],
  ["birthday", "Birthday"],
  ["anniversary", "Anniversary"],
  ["housewarming", "Housewarming"],
  ["baby-shower", "Baby Shower"],
  ["religious", "Religious"],
  ["business", "Business"],
];

type FormState = {
  title: string;
  category: string;
  host_name: string;
  event_date: string;
  preferred_language: string;
  venue_name: string;
  venue_address: string;
  map_url: string;
  max_guest_count: number;
  rsvp_enabled: boolean;
  rsvp_deadline: string;
};

function toForm(event: EventRow): FormState {
  return {
    title: event.title,
    category: event.category,
    host_name: event.host_name ?? "",
    event_date: event.event_date.slice(0, 16),
    preferred_language: event.preferred_language,
    venue_name: event.venue_name ?? "",
    venue_address: event.venue_address ?? "",
    map_url: event.map_url ?? "",
    max_guest_count: event.max_guest_count,
    rsvp_enabled: Boolean(event.rsvp_enabled),
    rsvp_deadline: event.rsvp_deadline ? event.rsvp_deadline.slice(0, 16) : "",
  };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function EventOverviewPage() {
  const params = useParams<{ id: string }>();
  const eventId = Number(params?.id);
  const router = useRouter();

  const [event, setEvent] = useState<EventRow | null>(null);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [files, setFiles] = useState<FileRow[]>([]);
  const [form, setForm] = useState<FormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [sessionModal, setSessionModal] = useState(false);
  const [sessionForm, setSessionForm] = useState({ title: "", starts_at: "", venue_name: "" });
  const [sessionBusy, setSessionBusy] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const load = useCallback(async () => {
    if (!Number.isFinite(eventId)) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api<EventResponse>(`/api/events/${eventId}`);
      setEvent(data.event);
      setSessions(data.sessions);
      setForm(toForm(data.event));
      const fileData = await api<{ files: FileRow[] }>(`/api/events/${eventId}/files`).catch(() => ({ files: [] as FileRow[] }));
      setFiles(fileData.files);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void load();
  }, [load]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
  }

  async function saveDetails(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    if (!form) return;
    setSaving(true);
    setFieldErrors({});
    try {
      const data = await api<{ event: EventRow }>(`/api/events/${eventId}`, {
        method: "PATCH",
        body: {
          title: form.title,
          category: form.category,
          host_name: form.host_name,
          event_date: form.event_date,
          preferred_language: form.preferred_language,
          venue_name: form.venue_name,
          venue_address: form.venue_address,
          map_url: form.map_url,
          max_guest_count: form.max_guest_count,
          rsvp_enabled: form.rsvp_enabled,
          rsvp_deadline: form.rsvp_enabled && form.rsvp_deadline ? form.rsvp_deadline : null,
        },
      });
      setEvent(data.event);
      setForm(toForm(data.event));
      toast("Event details saved.", "success");
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        const flat: Record<string, string> = {};
        for (const [key, messages] of Object.entries(err.errors)) if (messages[0]) flat[key] = messages[0];
        setFieldErrors(flat);
      }
      toast(errorText(err), "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleArchive() {
    if (!event) return;
    const archivingNow = event.status === "active";
    if (archivingNow && !window.confirm(`Archive “${event.title}”? You can restore it later from the Events page.`)) return;
    setArchiving(true);
    try {
      await api(`/api/events/${eventId}`, { method: "DELETE" });
      toast(archivingNow ? "Event archived." : "Event restored.", "success");
      await load();
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setArchiving(false);
    }
  }

  async function deleteForever() {
    if (!event) return;
    const ok = window.confirm(
      `Permanently delete “${event.title}”?\n\nThis removes all guests, designs, generated cards, imports and campaigns for this event. This cannot be undone.`,
    );
    if (!ok) return;
    try {
      await api(`/api/events/${eventId}?permanent=1`, { method: "DELETE" });
      toast("Event permanently deleted.", "success");
      router.replace("/events");
    } catch (err) {
      toast(errorText(err), "error");
    }
  }

  async function addSession(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(sessionForm.starts_at)) {
      toast("Choose a valid start date and time for the session.", "error");
      return;
    }
    setSessionBusy(true);
    try {
      await api(`/api/events/${eventId}/sessions`, { body: { title: sessionForm.title, starts_at: sessionForm.starts_at, venue_name: sessionForm.venue_name || null } });
      toast("Session added.", "success");
      setSessionModal(false);
      setSessionForm({ title: "", starts_at: "", venue_name: "" });
      await load();
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setSessionBusy(false);
    }
  }

  async function removeSession(session: SessionRow) {
    if (!window.confirm(`Remove the session “${session.title}”?`)) return;
    try {
      await api(`/api/events/${eventId}/sessions/${session.id}`, { method: "DELETE" });
      toast("Session removed.", "success");
      await load();
    } catch (err) {
      toast(errorText(err), "error");
    }
  }

  async function uploadFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const data = await api<{ file: { name: string; note: string } }>(`/api/events/${eventId}/files`, { formData: fd });
      toast(`${data.file.name} uploaded.`, "success");
      const fileData = await api<{ files: FileRow[] }>(`/api/events/${eventId}/files`);
      setFiles(fileData.files);
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setUploading(false);
    }
  }

  async function deleteFile(entry: FileRow) {
    if (!window.confirm(`Delete “${entry.name}”?`)) return;
    try {
      await api(`/api/files/${entry.id}`, { method: "DELETE" });
      setFiles((current) => current.filter((f) => f.id !== entry.id));
      toast("File deleted.", "success");
    } catch (err) {
      toast(errorText(err), "error");
    }
  }

  if (loading && !event) {
    return (
      <div className="loading-block">
        <span className="spinner spinner-lg" /> Loading event…
      </div>
    );
  }
  if (error && !event) {
    return (
      <div className="card">
        <div className="empty">
          <div className="empty-icon">⚠</div>
          <h3>We couldn’t open this event</h3>
          <p>{error}</p>
          <Link href="/events" className="btn btn-primary">
            Back to events
          </Link>
        </div>
      </div>
    );
  }
  if (!event || !form) return null;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="crumbs">
            <Link href="/events">Events</Link>
            <span className="breadcrumb-sep">/</span>
            <span>{event.title}</span>
          </div>
          <div className="row tight">
            <h1 style={{ marginBottom: 0 }}>{event.title}</h1>
            <Badge tone={event.status === "active" ? "green" : "grey"}>{event.status === "active" ? "Active" : "Archived"}</Badge>
          </div>
          <p className="sub">
            {formatDateTimeShort(event.event_date)} {event.venue_name ? `· ${event.venue_name}` : ""}
          </p>
        </div>
        <div className="row">
          <Link href={`/events/${event.id}/guests`} className="btn btn-outline">
            Manage guests
          </Link>
          <Link href={`/events/${event.id}/editor`} className="btn btn-primary">
            Open design editor
          </Link>
        </div>
      </div>

      <EventTabs eventId={event.id} active="overview" />

      <div className="split">
        <div className="stack">
          <form className="card" onSubmit={saveDetails} noValidate>
            <div className="card-head">
              <h2>Event details</h2>
              <span className="tiny muted">Last updated {formatDateTimeShort(event.updated_at)}</span>
            </div>
            <div className="card-body">
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="ev-title">Event name</label>
                  <input id="ev-title" className="input" value={form.title} onChange={(e) => update("title", e.target.value)} maxLength={140} required />
                  {fieldErrors.title ? <p className="error-text">{fieldErrors.title}</p> : null}
                </div>
                <div className="field">
                  <label htmlFor="ev-category">Occasion</label>
                  <select id="ev-category" className="select" value={form.category} onChange={(e) => update("category", e.target.value)}>
                    {CATEGORIES.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                    {!CATEGORIES.some(([value]) => value === form.category) ? <option value={form.category}>{form.category}</option> : null}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="ev-host">Host name</label>
                  <input id="ev-host" className="input" value={form.host_name} onChange={(e) => update("host_name", e.target.value)} maxLength={160} />
                </div>
                <div className="field">
                  <label htmlFor="ev-date">Date &amp; time</label>
                  <input id="ev-date" type="datetime-local" className="input" value={form.event_date} onChange={(e) => update("event_date", e.target.value)} required />
                  {fieldErrors.event_date ? <p className="error-text">{fieldErrors.event_date}</p> : null}
                </div>
                <div className="field">
                  <label htmlFor="ev-language">Language</label>
                  <select id="ev-language" className="select" value={form.preferred_language} onChange={(e) => update("preferred_language", e.target.value)}>
                    <option value="en">English</option>
                    <option value="gu">ગુજરાતી (Gujarati)</option>
                    <option value="hi">हिंदी (Hindi)</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="ev-venue">Venue name</label>
                  <input id="ev-venue" className="input" value={form.venue_name} onChange={(e) => update("venue_name", e.target.value)} maxLength={180} />
                </div>
                <div className="field">
                  <label htmlFor="ev-address">Venue address</label>
                  <input id="ev-address" className="input" value={form.venue_address} onChange={(e) => update("venue_address", e.target.value)} maxLength={400} />
                </div>
                <div className="field">
                  <label htmlFor="ev-map">Google Maps link</label>
                  <input id="ev-map" className="input" value={form.map_url} onChange={(e) => update("map_url", e.target.value)} placeholder="https://maps.google.com/…" maxLength={500} />
                </div>
                <div className="field">
                  <label htmlFor="ev-max">Max guests per invitation</label>
                  <input
                    id="ev-max"
                    type="number"
                    min={1}
                    max={20}
                    className="input"
                    value={form.max_guest_count}
                    onChange={(e) => update("max_guest_count", Math.min(20, Math.max(1, Number(e.target.value) || 1)))}
                  />
                </div>
                <div className="field">
                  <label htmlFor="ev-deadline">RSVP deadline</label>
                  <input id="ev-deadline" type="datetime-local" className="input" value={form.rsvp_deadline} onChange={(e) => update("rsvp_deadline", e.target.value)} disabled={!form.rsvp_enabled} />
                </div>
              </div>
              <label className="checkbox mb-2">
                <input type="checkbox" checked={form.rsvp_enabled} onChange={(e) => update("rsvp_enabled", e.target.checked)} />
                <span>Accept RSVPs through each guest’s personal RSVP link</span>
              </label>
              <div className="row">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <span className="spinner light" /> : null}
                  {saving ? "Saving…" : "Save changes"}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setForm(toForm(event))} disabled={saving}>
                  Reset
                </button>
              </div>
            </div>
          </form>

          <div className="card">
            <div className="card-head">
              <h2>Functions &amp; sessions</h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSessionModal(true)}>
                + Add session
              </button>
            </div>
            <div className="card-body">
              {sessions.length === 0 ? (
                <p className="muted mb-0 small">
                  Add sessions like Haldi, Mehendi, Wedding or Reception if your celebration spans multiple functions. Each guest’s RSVP
                  covers the whole event.
                </p>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Session</th>
                        <th>Starts</th>
                        <th>Venue</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {sessions.map((session) => (
                        <tr key={session.id}>
                          <td className="strong">{session.title}</td>
                          <td>{formatDateTimeShort(session.starts_at)}</td>
                          <td>{session.venue_name ?? "—"}</td>
                          <td className="actions">
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => void removeSession(session)}>
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h2>Files &amp; existing cards</h2>
            </div>
            <div className="card-body">
              <p className="muted small">
                Upload an existing invitation card or reference design as PDF, JPG or PNG (up to 12 MB). Uploaded files are kept as-is —
                they can be downloaded or shared, but are not converted into an editable design.
              </p>
              <label className="btn btn-outline" style={{ cursor: "pointer" }}>
                {uploading ? <span className="spinner" /> : null}
                {uploading ? "Uploading…" : "Upload PDF / JPG / PNG"}
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/png,image/jpeg"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    void uploadFile(file);
                    e.target.value = "";
                  }}
                />
              </label>
              {files.length > 0 ? (
                <div className="stack-sm mt-3">
                  {files.map((entry) => (
                    <div key={entry.id} className="inv-card">
                      <span className="avatar" aria-hidden="true">
                        {entry.mimeType === "application/pdf" ? "PDF" : "IMG"}
                      </span>
                      <div className="grow">
                        <div className="strong small truncate">{entry.name}</div>
                        <div className="tiny muted">
                          {formatBytes(entry.sizeBytes)}
                          {entry.pageCount ? ` · ${entry.pageCount} page${entry.pageCount === 1 ? "" : "s"}` : ""} · {formatDateShort(entry.createdAt)}
                        </div>
                      </div>
                      <a className="btn btn-outline btn-sm" href={entry.previewUrl} target="_blank" rel="noreferrer">
                        View
                      </a>
                      <a className="btn btn-soft btn-sm" href={entry.downloadUrl}>
                        Download
                      </a>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => void deleteFile(entry)}>
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="card card-pad">
            <h3>Next steps</h3>
            <div className="stack-sm">
              <Link href={`/events/${event.id}/editor`} className="inv-card" style={{ color: "inherit", textDecoration: "none" }}>
                <span className="avatar gold">✎</span>
                <div className="grow">
                  <div className="strong small">Personalise the design</div>
                  <div className="tiny muted">Edit text, add a photo, use AI wording or a new palette.</div>
                </div>
                <span>→</span>
              </Link>
              <Link href={`/events/${event.id}/guests`} className="inv-card" style={{ color: "inherit", textDecoration: "none" }}>
                <span className="avatar gold">👥</span>
                <div className="grow">
                  <div className="strong small">Add your guests</div>
                  <div className="tiny muted">Enter them manually, import Excel/CSV and record WhatsApp opt-in.</div>
                </div>
                <span>→</span>
              </Link>
              <Link href={`/events/${event.id}/invitations`} className="inv-card" style={{ color: "inherit", textDecoration: "none" }}>
                <span className="avatar gold">✦</span>
                <div className="grow">
                  <div className="strong small">Generate &amp; share cards</div>
                  <div className="tiny muted">1 credit per generated card. Share manually on WhatsApp.</div>
                </div>
                <span>→</span>
              </Link>
              <Link href={`/events/${event.id}/campaigns`} className="inv-card" style={{ color: "inherit", textDecoration: "none" }}>
                <span className="avatar gold">➤</span>
                <div className="grow">
                  <div className="strong small">WhatsApp campaigns</div>
                  <div className="tiny muted">Official Cloud API adapter, with a clearly-labelled mock mode for exploring.</div>
                </div>
                <span>→</span>
              </Link>
            </div>
          </div>

          <div className="card card-pad">
            <h3>Event status</h3>
            <div className="stack-sm">
              <div className="row between">
                <span className="muted small">Created</span>
                <span className="small">{formatDateShort(event.created_at)}</span>
              </div>
              <div className="row between">
                <span className="muted small">Event date</span>
                <span className="small">{formatDateShort(event.event_date)}</span>
              </div>
              <div className="row between">
                <span className="muted small">RSVP</span>
                <Badge tone={event.rsvp_enabled ? "green" : "grey"}>{event.rsvp_enabled ? "Enabled" : "Disabled"}</Badge>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => void toggleArchive()} disabled={archiving}>
                {event.status === "active" ? "Archive event" : "Restore event"}
              </button>
            </div>
          </div>

          <div className="card card-pad" style={{ borderColor: "#f3c4c4" }}>
            <h3 style={{ color: "var(--red-600)" }}>Danger zone</h3>
            <p className="muted small">
              Permanently deleting removes the event’s guests, designs, cards, imports and campaigns. This cannot be undone.
            </p>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => void deleteForever()}>
              Delete permanently
            </button>
          </div>
        </div>
      </div>

      {sessionModal ? (
        <Modal
          title="Add a session"
          onClose={() => {
            if (!sessionBusy) setSessionModal(false);
          }}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setSessionModal(false)} disabled={sessionBusy}>
                Cancel
              </button>
              <button type="submit" form="session-form" className="btn btn-primary" disabled={sessionBusy}>
                {sessionBusy ? "Adding…" : "Add session"}
              </button>
            </>
          }
        >
          <form id="session-form" onSubmit={addSession}>
            <div className="field">
              <label htmlFor="session-title">Session name</label>
              <input
                id="session-title"
                className="input"
                value={sessionForm.title}
                onChange={(e) => setSessionForm((s) => ({ ...s, title: e.target.value }))}
                placeholder="e.g. Haldi, Mehendi, Wedding, Reception"
                maxLength={120}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="session-start">Starts at</label>
              <input id="session-start" type="datetime-local" className="input" value={sessionForm.starts_at} onChange={(e) => setSessionForm((s) => ({ ...s, starts_at: e.target.value }))} required />
            </div>
            <div className="field">
              <label htmlFor="session-venue">Venue (optional)</label>
              <input
                id="session-venue"
                className="input"
                value={sessionForm.venue_name}
                onChange={(e) => setSessionForm((s) => ({ ...s, venue_name: e.target.value }))}
                placeholder="Where this function takes place"
                maxLength={180}
              />
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
