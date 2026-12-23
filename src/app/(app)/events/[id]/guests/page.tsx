"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import EventTabs from "@/components/app/EventTabs";
import { Badge, InvitationStatusBadge, RsvpBadge, ShareStatusBadge } from "@/components/ui/Badges";
import Modal from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toaster";
import { api, ApiError, errorText } from "@/lib/client";

type GuestRow = {
  id: number;
  group_id: number | null;
  group_name: string | null;
  name: string;
  phone_e164: string | null;
  phone_raw: string | null;
  email: string | null;
  guest_count: number;
  language: string;
  whatsapp_opt_in: number;
  rsvp_status: string;
  invitation_id: number | null;
  invitation_status: string | null;
  version_number: number | null;
  share_status: string | null;
};

type GroupRow = { id: number; name: string };

type GuestForm = {
  name: string;
  phone: string;
  email: string;
  guest_count: number;
  language: string;
  group: string;
  whatsapp_opt_in: boolean;
};

const EMPTY_FORM: GuestForm = { name: "", phone: "", email: "", guest_count: 1, language: "en", group: "", whatsapp_opt_in: false };

const LANGUAGES: Array<[string, string]> = [
  ["en", "English"],
  ["gu", "ગુજરાતી (Gujarati)"],
  ["hi", "हिन्दी (Hindi)"],
];

function languageLabel(code: string): string {
  return LANGUAGES.find(([value]) => value === code)?.[1] ?? code;
}

export default function GuestsPage() {
  const params = useParams<{ id: string }>();
  const eventId = Number(params?.id);

  const [eventTitle, setEventTitle] = useState("");
  const [guests, setGuests] = useState<GuestRow[]>([]);
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [optInFilter, setOptInFilter] = useState("all");
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GuestRow | null>(null);
  const [form, setForm] = useState<GuestForm>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!Number.isFinite(eventId)) return;
    setLoading(true);
    setError(null);
    try {
      const [guestData, eventData] = await Promise.all([
        api<{ guests: GuestRow[]; groups: GroupRow[] }>(`/api/events/${eventId}/guests`),
        api<{ event: { title: string; preferred_language: string } }>(`/api/events/${eventId}`).catch(() => null),
      ]);
      setGuests(guestData.guests);
      setGroups(guestData.groups);
      if (eventData?.event) setEventTitle(eventData.event.title);
      setSelected((current) => new Set([...current].filter((id) => guestData.guests.some((g) => g.id === id))));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const heads = guests.reduce((sum, g) => sum + Number(g.guest_count || 1), 0);
    return {
      total: guests.length,
      heads,
      optedIn: guests.filter((g) => g.whatsapp_opt_in).length,
      attending: guests.filter((g) => g.rsvp_status === "attending").length,
    };
  }, [guests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (groupFilter === "none" && g.group_id !== null) return false;
      if (groupFilter !== "all" && groupFilter !== "none" && String(g.group_id) !== groupFilter) return false;
      if (optInFilter === "opted" && !g.whatsapp_opt_in) return false;
      if (optInFilter === "not" && g.whatsapp_opt_in) return false;
      if (!q) return true;
      return [g.name, g.phone_e164 ?? "", g.phone_raw ?? "", g.email ?? "", g.group_name ?? ""].some((v) => v.toLowerCase().includes(q));
    });
  }, [guests, search, groupFilter, optInFilter]);

  const allVisibleSelected = filtered.length > 0 && filtered.every((g) => selected.has(g.id));

  function toggleOne(id: number) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllVisible() {
    setSelected((current) => {
      if (allVisibleSelected) {
        const next = new Set(current);
        for (const g of filtered) next.delete(g.id);
        return next;
      }
      const next = new Set(current);
      for (const g of filtered) next.add(g.id);
      return next;
    });
  }

  function openAdd() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, language: "en" });
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEdit(guest: GuestRow) {
    setEditing(guest);
    setForm({
      name: guest.name,
      phone: guest.phone_e164 ?? guest.phone_raw ?? "",
      email: guest.email ?? "",
      guest_count: guest.guest_count || 1,
      language: guest.language || "en",
      group: guest.group_name ?? "",
      whatsapp_opt_in: Boolean(guest.whatsapp_opt_in),
    });
    setFieldErrors({});
    setModalOpen(true);
  }

  function update<K extends keyof GuestForm>(key: K, value: GuestForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveGuest(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    if (!form.name.trim()) {
      setFieldErrors({ name: "Enter the guest's name." });
      return;
    }
    if (form.whatsapp_opt_in && !form.phone.trim()) {
      setFieldErrors({ phone: "Add a WhatsApp number before recording opt-in." });
      toast("Add a phone number before recording WhatsApp opt-in.", "error");
      return;
    }
    setSaving(true);
    setFieldErrors({});
    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      guest_count: form.guest_count,
      language: form.language,
      group: form.group.trim(),
      whatsapp_opt_in: form.whatsapp_opt_in,
    };
    try {
      if (editing) {
        await api(`/api/guests/${editing.id}`, { method: "PATCH", body: payload });
        toast(`${payload.name} updated.`, "success");
      } else {
        await api(`/api/events/${eventId}/guests`, { body: payload });
        toast(`${payload.name} added to the guest list.`, "success");
      }
      setModalOpen(false);
      await load();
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

  async function deleteGuest(guest: GuestRow) {
    if (!window.confirm(`Remove ${guest.name} from this event?\n\nAny generated cards, share history and RSVP responses for this guest are removed too.`)) return;
    try {
      await api(`/api/guests/${guest.id}`, { method: "DELETE" });
      toast(`${guest.name} removed.`, "success");
      await load();
    } catch (err) {
      toast(errorText(err), "error");
    }
  }

  async function bulk(action: "delete" | "optin" | "optout" | "group", group?: string) {
    const ids = Array.from(selected);
    if (!ids.length) return;
    if (action === "delete" && !window.confirm(`Remove ${ids.length} selected guest${ids.length === 1 ? "" : "s"}? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const data = await api<{ changed: number; skipped?: number; note?: string }>(`/api/events/${eventId}/guests/bulk`, { body: { action, ids, group } });
      if (action === "optin") {
        toast(`${data.changed} guest${data.changed === 1 ? "" : "s"} recorded as opted in${data.skipped ? ` · ${data.skipped} skipped (no phone number)` : ""}.`, "success");
      } else if (action === "delete") {
        toast(`${data.changed} guest${data.changed === 1 ? "" : "s"} removed.`, "success");
      } else if (action === "optout") {
        toast(`WhatsApp opt-in removed for ${data.changed} guest${data.changed === 1 ? "" : "s"}.`, "success");
      } else {
        toast(`${data.changed} guest${data.changed === 1 ? "" : "s"} moved.`, "success");
      }
      setSelected(new Set());
      await load();
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setBusy(false);
    }
  }

  function moveSelected() {
    const ids = Array.from(selected);
    if (!ids.length) return;
    const group = window.prompt("Move selected guests to which group?\n\nType a group name (new groups are created automatically). Leave blank to remove them from any group.", "");
    if (group === null) return;
    if (group.trim().length > 80) {
      toast("Group names can be up to 80 characters.", "error");
      return;
    }
    void bulk("group", group.trim());
  }

  return (
    <div className="page">
      <div className="crumbs">
        <Link href="/events">Events</Link>
        <span className="breadcrumb-sep">/</span>
        <Link href={`/events/${eventId}`}>{eventTitle || "Event"}</Link>
        <span className="breadcrumb-sep">/</span>
        <span>Guests</span>
      </div>
      <div className="page-head">
        <div>
          <h1>Guest list</h1>
          <p className="sub">Add guests one by one or import an Excel/CSV list. Each guest gets a personalised invitation card.</p>
        </div>
        <div className="row">
          <Link href={`/events/${eventId}/import`} className="btn btn-outline">
            ⇪ Import Excel / CSV
          </Link>
          <Link href={`/events/${eventId}/invitations`} className="btn btn-outline">
            Generate invitations
          </Link>
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            + Add guest
          </button>
        </div>
      </div>

      <EventTabs eventId={eventId} active="guests" />

      {loading && guests.length === 0 ? (
        <div className="loading-block">
          <span className="spinner" /> Loading guests…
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
          <div className="stat-grid">
            <div className="stat accent">
              <div className="stat-label">Guests</div>
              <div className="stat-value">{stats.total}</div>
              <div className="stat-foot">{stats.heads} total heads invited</div>
            </div>
            <div className="stat">
              <div className="stat-label">WhatsApp opt-in recorded</div>
              <div className="stat-value">{stats.optedIn}</div>
              <div className="stat-foot">of {stats.total} guests · never inferred from a number</div>
            </div>
            <div className="stat">
              <div className="stat-label">RSVP attending</div>
              <div className="stat-value">{stats.attending}</div>
              <div className="stat-foot">via the guest RSVP link</div>
            </div>
            <div className="stat">
              <div className="stat-label">Groups</div>
              <div className="stat-value">{groups.length}</div>
              <div className="stat-foot">for filtering and campaigns</div>
            </div>
          </div>

          {guests.length === 0 ? (
            <div className="card">
              <div className="empty">
                <div className="empty-icon">👥</div>
                <h3>No guests yet</h3>
                <p>Add your first guest manually, or import a guest list from Excel (.xlsx) or CSV with column mapping and validation.</p>
                <div className="row" style={{ justifyContent: "center" }}>
                  <button type="button" className="btn btn-primary" onClick={openAdd}>
                    + Add guest
                  </button>
                  <Link href={`/events/${eventId}/import`} className="btn btn-outline">
                    ⇪ Import Excel / CSV
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="card">
              <div className="card-head">
                <div className="row grow" style={{ gap: "0.6rem" }}>
                  <input
                    className="input input-sm"
                    style={{ maxWidth: 260 }}
                    type="search"
                    placeholder="Search name, phone, email…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search guests"
                  />
                  <select className="select input-sm" style={{ maxWidth: 180 }} value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} aria-label="Filter by group">
                    <option value="all">All groups</option>
                    <option value="none">No group</option>
                    {groups.map((g) => (
                      <option key={g.id} value={String(g.id)}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                  <select className="select input-sm" style={{ maxWidth: 190 }} value={optInFilter} onChange={(e) => setOptInFilter(e.target.value)} aria-label="Filter by WhatsApp opt-in">
                    <option value="all">Opt-in: everyone</option>
                    <option value="opted">Opt-in recorded</option>
                    <option value="not">Opt-in not recorded</option>
                  </select>
                </div>
                <span className="muted small">
                  Showing {filtered.length} of {guests.length}
                </span>
              </div>

              {selected.size > 0 && (
                <div className="row" style={{ padding: "0.7rem 1.4rem", borderBottom: "1px solid var(--line)", background: "var(--purple-50)" }}>
                  <span className="strong small">{selected.size} selected</span>
                  <button type="button" className="btn btn-sm btn-soft" disabled={busy} onClick={() => void bulk("optin")} title="Record opt-in for guests who agreed to receive WhatsApp messages from you">
                    Record opt-in
                  </button>
                  <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={() => void bulk("optout")}>
                    Remove opt-in
                  </button>
                  <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={moveSelected}>
                    Move to group…
                  </button>
                  <button type="button" className="btn btn-sm btn-danger" disabled={busy} onClick={() => void bulk("delete")}>
                    Delete
                  </button>
                  <button type="button" className="btn-link small" style={{ marginLeft: "auto" }} onClick={() => setSelected(new Set())}>
                    Clear selection
                  </button>
                </div>
              )}

              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th style={{ width: 36 }}>
                        <input type="checkbox" aria-label="Select all visible guests" checked={allVisibleSelected} onChange={toggleAllVisible} />
                      </th>
                      <th>Guest</th>
                      <th>Phone</th>
                      <th>Heads</th>
                      <th>WhatsApp opt-in</th>
                      <th>RSVP</th>
                      <th>Invitation</th>
                      <th className="right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((g) => (
                      <tr key={g.id}>
                        <td>
                          <input type="checkbox" aria-label={`Select ${g.name}`} checked={selected.has(g.id)} onChange={() => toggleOne(g.id)} />
                        </td>
                        <td>
                          <div className="strong">{g.name}</div>
                          <div className="tiny muted">
                            {[g.email, g.group_name, languageLabel(g.language)].filter(Boolean).join(" · ") || "No email or group"}
                          </div>
                        </td>
                        <td className="nowrap">{g.phone_e164 ?? g.phone_raw ?? <span className="muted">—</span>}</td>
                        <td>{g.guest_count}</td>
                        <td>
                          {g.whatsapp_opt_in ? <Badge tone="green">Recorded</Badge> : <Badge tone="grey">Not recorded</Badge>}
                        </td>
                        <td>
                          <RsvpBadge status={g.rsvp_status} />
                        </td>
                        <td>
                          {g.invitation_id && g.invitation_status === "generated" ? (
                            <div className="row tight">
                              <InvitationStatusBadge status={g.invitation_status} />
                              <ShareStatusBadge status={g.share_status} />
                            </div>
                          ) : (
                            <InvitationStatusBadge status={g.invitation_status} />
                          )}
                        </td>
                        <td className="actions">
                          <button type="button" className="btn btn-sm btn-ghost" onClick={() => openEdit(g)}>
                            Edit
                          </button>
                          <button type="button" className="btn btn-sm btn-ghost" style={{ color: "var(--red-600)" }} onClick={() => void deleteGuest(g)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filtered.length === 0 && <div className="table-empty">No guests match these filters.</div>}
              </div>
            </div>
          )}

          <div className="alert alert-info">
            <span>ℹ️</span>
            <div>
              <strong>WhatsApp opt-in is never assumed.</strong> Tick “Guest agreed to receive WhatsApp messages” only when the guest has actually agreed. A phone number alone does not count
              as consent, and automated WhatsApp campaigns only include guests with a generated card and recorded opt-in.
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <Modal
          title={editing ? `Edit ${editing.name}` : "Add guest"}
          onClose={() => {
            if (!saving) setModalOpen(false);
          }}
          closeOnBackdrop={!saving}
          footer={
            <>
              <button type="button" className="btn btn-ghost" disabled={saving} onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" form="guest-form" className="btn btn-primary" disabled={saving}>
                {saving ? <span className="spinner light" /> : null}
                {editing ? "Save changes" : "Add guest"}
              </button>
            </>
          }
        >
          <form id="guest-form" onSubmit={saveGuest} noValidate>
            <div className="field">
              <label htmlFor="guest-name">Guest name *</label>
              <input
                id="guest-name"
                className="input"
                value={form.name}
                maxLength={190}
                placeholder="e.g. Rohan & Meera Shah"
                onChange={(e) => update("name", e.target.value)}
                autoFocus
              />
              <p className="hint">Appears on the card as {"{{guest_name}}"} — use the full name exactly as it should be printed.</p>
              {fieldErrors.name && <p className="error-text">{fieldErrors.name}</p>}
            </div>

            <div className="grid-2" style={{ gap: "0.8rem" }}>
              <div className="field">
                <label htmlFor="guest-phone">WhatsApp / mobile number</label>
                <input
                  id="guest-phone"
                  className="input"
                  value={form.phone}
                  placeholder="+91 98765 43210"
                  onChange={(e) => update("phone", e.target.value)}
                />
                {fieldErrors.phone ? <p className="error-text">{fieldErrors.phone}</p> : <p className="hint">10-digit Indian numbers get +91 automatically.</p>}
              </div>
              <div className="field">
                <label htmlFor="guest-email">Email (optional)</label>
                <input id="guest-email" className="input" type="email" value={form.email} placeholder="guest@example.com" onChange={(e) => update("email", e.target.value)} />
                {fieldErrors.email && <p className="error-text">{fieldErrors.email}</p>}
              </div>
            </div>

            <div className="grid-3" style={{ gap: "0.8rem" }}>
              <div className="field">
                <label htmlFor="guest-count">Allowed guests</label>
                <input
                  id="guest-count"
                  className="input"
                  type="number"
                  min={1}
                  max={20}
                  value={form.guest_count}
                  onChange={(e) => update("guest_count", Math.min(20, Math.max(1, Math.round(Number(e.target.value) || 1))))}
                />
                {fieldErrors.guest_count && <p className="error-text">{fieldErrors.guest_count}</p>}
              </div>
              <div className="field">
                <label htmlFor="guest-language">Card language</label>
                <select id="guest-language" className="select" value={form.language} onChange={(e) => update("language", e.target.value)}>
                  {LANGUAGES.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="guest-group">Group / side</label>
                <input id="guest-group" className="input" list="guest-group-options" value={form.group} placeholder="e.g. Bride side" onChange={(e) => update("group", e.target.value)} />
                <datalist id="guest-group-options">
                  {groups.map((g) => (
                    <option key={g.id} value={g.name} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="field">
              <label className="checkbox" style={{ fontWeight: 600 }}>
                <input type="checkbox" checked={form.whatsapp_opt_in} onChange={(e) => update("whatsapp_opt_in", e.target.checked)} />
                Guest agreed to receive WhatsApp messages about this event
              </label>
              <p className="hint">
                Only tick this if the guest has given consent. It is recorded with source “manual entry”, and is required before a guest can be included in a WhatsApp campaign.
              </p>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
