"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import EventTabs from "@/components/app/EventTabs";
import { Badge, InvitationStatusBadge, RsvpBadge, ShareStatusBadge } from "@/components/ui/Badges";
import Modal from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toaster";
import { api, ApiError, errorText, notifyUserChanged } from "@/lib/client";

type InvitationItem = {
  id: number;
  event_id: number;
  guest_id: number;
  design_id: number;
  design_version: number;
  status: "pending" | "generated" | "failed";
  current_version_number: number;
  guest_name: string;
  phone_e164: string | null;
  whatsapp_opt_in: number;
  guest_count: number;
  language: string;
  rsvp_status: string;
  group_name: string | null;
  version_created_at: string | null;
  share_status: string | null;
  shared_at: string | null;
  updated_at: string;
};

type Summary = { total: number; generated: number; pending: number; failed: number; shared: number; markedSent: number };

type InvitationsResponse = { invitations: InvitationItem[]; designId: number | null; designVersion?: number | null; summary: Summary };

type JobProgress = { total: number; done: number; generated: number; failed: number; currentInvitationId: number | null; failures: Array<{ invitationId: number; error: string }> };

type JobInfo = {
  id: number;
  status: "queued" | "processing" | "completed" | "failed";
  progress: JobProgress | null;
  error: string | null;
};

type JobResponse = { job: JobInfo };

type GenerateResponse = { jobId: number; total: number; creditsCharged: number; skipped: number; skippedNote: string | null; creditsPerCard: number; balance: number };

type DetailVersion = { id: number; version_number: number; status: string; error: string | null; checksum: string | null; created_at: string };

type DetailShare = { id: number; version_id: number | null; channel: string; status: string; whatsapp_url: string | null; message: string | null; created_at: string; updated_at: string };

type InvitationDetail = {
  invitation: { id: number; guest_id: number; status: string; current_version_number: number; design_version: number };
  guest: { id: number; name: string; phone_e164: string | null; phone_raw: string | null; language: string; guest_count: number; whatsapp_opt_in: number; rsvp_status: string; group_id: number | null };
  event: { id: number; title: string; event_date: string; venue_name: string | null; host_name: string | null };
  versions: DetailVersion[];
  shares: DetailShare[];
  latest: DetailVersion | null;
  rsvpUrl: string | null;
};

type ShareInfo = { whatsappUrl: string | null; message: string; rsvpUrl: string | null; note: string };

type FilterKey = "all" | "not_generated" | "generated" | "failed" | "marked_sent";

const TERMINAL = new Set(["completed", "failed"]);

const MANUAL_NOTE =
  "Manual sharing only: WhatsApp opens with a pre-filled message. Attach the downloaded card in WhatsApp and press send yourself. MaroPrasang cannot confirm that the message was sent or read.";

export default function InvitationsPage() {
  const params = useParams<{ id: string }>();
  const eventId = Number(params?.id);

  const [data, setData] = useState<InvitationsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);

  const [job, setJob] = useState<JobInfo | null>(null);
  const [jobError, setJobError] = useState<string | null>(null);

  const [shareId, setShareId] = useState<number | null>(null);
  const [detail, setDetail] = useState<InvitationDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [shareInfo, setShareInfo] = useState<ShareInfo | null>(null);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareKind, setShareKind] = useState<"invitation" | "reminder">("invitation");
  const shareSeq = useRef(0);

  const load = useCallback(async () => {
    if (!Number.isFinite(eventId)) return;
    try {
      const result = await api<InvitationsResponse>(`/api/events/${eventId}/invitations`);
      setData(result);
      setSelected((current) => new Set([...current].filter((id) => result.invitations.some((i) => i.id === id))));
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

  const activeJobId = job && !TERMINAL.has(job.status) ? job.id : null;

  const handleJobFinished = useCallback(
    (finished: JobInfo) => {
      const p = finished.progress;
      if (finished.status === "completed" && p) {
        if (p.generated > 0) toast(`${p.generated} invitation card${p.generated === 1 ? "" : "s"} generated.`, "success");
        if (p.failed > 0) toast(`${p.failed} card${p.failed === 1 ? "" : "s"} could not be generated. Credits for failed cards were refunded.`, "error");
        if (p.generated === 0 && p.failed === 0) toast("Generation job finished.", "info");
      } else {
        toast(finished.error || "The generation job failed. Credits for unfinished cards are refunded.", "error");
      }
      notifyUserChanged();
      void load();
    },
    [load],
  );

  useEffect(() => {
    if (!activeJobId) return;
    let cancelled = false;
    const tick = async () => {
      try {
        const result = await api<JobResponse>(`/api/jobs/${activeJobId}`);
        if (cancelled) return;
        setJob(result.job);
        if (TERMINAL.has(result.job.status)) handleJobFinished(result.job);
      } catch (err) {
        if (!cancelled) setJobError(errorText(err));
      }
    };
    const timer = window.setInterval(() => void tick(), 900);
    void tick();
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeJobId, handleJobFinished]);

  const invitations = data?.invitations ?? [];
  const summary = data?.summary ?? { total: 0, generated: 0, pending: 0, failed: 0, shared: 0, markedSent: 0 };
  const generating = Boolean(activeJobId);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invitations.filter((inv) => {
      if (filter === "not_generated" && (inv.status === "generated" || inv.status === "pending")) return false;
      if (filter === "generated" && inv.status !== "generated") return false;
      if (filter === "failed" && inv.status !== "failed") return false;
      if (filter === "marked_sent" && inv.share_status !== "user_marked_sent") return false;
      if (!q) return true;
      return [inv.guest_name, inv.phone_e164 ?? "", inv.group_name ?? ""].some((v) => v.toLowerCase().includes(q));
    });
  }, [invitations, filter, search]);

  const allVisibleSelected = filtered.length > 0 && filtered.every((inv) => selected.has(inv.id));
  const selectedItems = invitations.filter((inv) => selected.has(inv.id));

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
      const next = new Set(current);
      if (allVisibleSelected) for (const inv of filtered) next.delete(inv.id);
      else for (const inv of filtered) next.add(inv.id);
      return next;
    });
  }

  function describeGenerate(g: GenerateResponse): string {
    const parts = [`${g.total} card${g.total === 1 ? "" : "s"} queued`];
    if (g.creditsCharged > 0) parts.push(`${g.creditsCharged} credit${g.creditsCharged === 1 ? "" : "s"} reserved`);
    return parts.join(" · ");
  }

  async function startGenerate(kind: "ungenerated" | "all" | "selected" | "regenerate_all") {
    if (generating) return;
    setJobError(null);
    let body: { guest_ids: "all" | "ungenerated" | number[]; regenerate: boolean };
    if (kind === "ungenerated") body = { guest_ids: "ungenerated", regenerate: false };
    else if (kind === "all") body = { guest_ids: "all", regenerate: false };
    else if (kind === "regenerate_all") {
      if (!window.confirm(`Regenerate cards for every guest? ${summary.generated} existing card${summary.generated === 1 ? "" : "s"} will be replaced by new versions (1 credit per card).`)) return;
      body = { guest_ids: "all", regenerate: true };
    } else {
      const ids = selectedItems.map((i) => i.id);
      if (!ids.length) return;
      const anyGenerated = selectedItems.some((i) => i.status === "generated");
      if (anyGenerated && !window.confirm(`${anyGenerated ? "Selected guests already have cards. " : ""}Generate fresh versions for ${ids.length} selected guest${ids.length === 1 ? "" : "s"}? 1 credit per card.`)) return;
      body = { guest_ids: ids, regenerate: true };
    }
    setBusy(kind);
    try {
      const result = await api<GenerateResponse>(`/api/events/${eventId}/generate`, { body });
      notifyUserChanged();
      if (result.skippedNote) toast(result.skippedNote, "info");
      toast(`${describeGenerate(result)}. Rendering starts now.`, "success");
      setJob({ id: result.jobId, status: "queued", progress: null, error: null });
      setSelected(new Set());
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        toast(`${err.message} Top up on the Billing page.`, "error");
      } else {
        toast(errorText(err), "error");
      }
    } finally {
      setBusy(null);
    }
  }

  async function regenerateOne(inv: InvitationItem) {
    if (generating) return;
    if (!window.confirm(`Regenerate the card for ${inv.guest_name}? 1 credit will be used.`)) return;
    setBusy(`regen-${inv.id}`);
    try {
      const result = await api<{ jobId: number; total: number; creditsCharged: number }>(`/api/invitations/${inv.id}/regenerate`, { body: {} });
      notifyUserChanged();
      toast(`Regenerating ${inv.guest_name}'s card (${result.creditsCharged} credit${result.creditsCharged === 1 ? "" : "s"}).`, "success");
      setJob({ id: result.jobId, status: "queued", progress: null, error: null });
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setBusy(null);
    }
  }

  /* ------------------------------ Share modal ------------------------------ */

  async function refreshDetail(id: number, seq: number) {
    const d = await api<InvitationDetail>(`/api/invitations/${id}`);
    if (shareSeq.current === seq) setDetail(d);
    return d;
  }

  async function openShare(inv: InvitationItem) {
    const seq = ++shareSeq.current;
    setShareId(inv.id);
    setDetail(null);
    setDetailError(null);
    setShareInfo(null);
    setShareKind("invitation");
    setDetailLoading(true);
    try {
      await refreshDetail(inv.id, seq);
      const prepared = await api<{ whatsappUrl: string | null; message: string; rsvpUrl: string | null; note: string }>(`/api/invitations/${inv.id}/manual-share`, {
        body: { action: "prepare" },
      });
      if (shareSeq.current !== seq) return;
      setShareInfo({ whatsappUrl: prepared.whatsappUrl, message: prepared.message, rsvpUrl: prepared.rsvpUrl, note: prepared.note });
    } catch (err) {
      if (shareSeq.current === seq) setDetailError(errorText(err));
    } finally {
      if (shareSeq.current === seq) setDetailLoading(false);
    }
  }

  function closeShare() {
    shareSeq.current += 1;
    setShareId(null);
    setDetail(null);
    setShareInfo(null);
    setDetailError(null);
  }

  async function shareAction(action: "prepare" | "share_opened" | "user_marked_sent" | "download_only", kind?: "invitation" | "reminder") {
    if (!shareId) return;
    const seq = shareSeq.current;
    const id = shareId;
    if (action === "share_opened" || action === "download_only") {
      // Fire-and-forget status update so the browser is not blocked from opening WhatsApp / downloading.
      void api<{ whatsappUrl: string | null; message: string; rsvpUrl: string | null; note: string }>(`/api/invitations/${id}/manual-share`, {
        body: { action, kind: kind ?? shareKind },
      })
        .then(async () => {
          if (shareSeq.current !== seq) return;
          await refreshDetail(id, seq).catch(() => undefined);
          void load();
        })
        .catch(() => undefined);
      return;
    }
    setShareBusy(true);
    try {
      const result = await api<{ whatsappUrl: string | null; message: string; rsvpUrl: string | null; note: string }>(`/api/invitations/${id}/manual-share`, {
        body: { action, kind: kind ?? shareKind },
      });
      if (shareSeq.current !== seq) return;
      setShareInfo({ whatsappUrl: result.whatsappUrl, message: result.message, rsvpUrl: result.rsvpUrl, note: result.note });
      await refreshDetail(id, seq);
      void load();
      if (action === "user_marked_sent") toast("Marked as sent by you. This is your own record — MaroPrasang did not deliver the message.", "success");
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setShareBusy(false);
    }
  }

  function changeKind(kind: "invitation" | "reminder") {
    setShareKind(kind);
    void shareAction("prepare", kind);
  }

  function openWhatsApp(event: ReactMouseEvent<HTMLAnchorElement>) {
    if (!shareInfo?.whatsappUrl) {
      event.preventDefault();
      return;
    }
    void shareAction("share_opened");
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast(`${label} copied.`, "success");
    } catch {
      toast("Could not copy automatically. Select the text and copy it manually.", "error");
    }
  }

  /* ------------------------------ Render ------------------------------ */

  const latestStatus = detail?.shares[0]?.status ?? null;
  const currentShare = shareInfo;
  const progressPct = job?.progress && job.progress.total > 0 ? Math.round((job.progress.done / job.progress.total) * 100) : 0;

  return (
    <div className="page">
      <div className="crumbs">
        <Link href="/events">Events</Link>
        <span className="breadcrumb-sep">/</span>
        <Link href={`/events/${eventId}`}>Event</Link>
        <span className="breadcrumb-sep">/</span>
        <span>Invitations</span>
      </div>
      <div className="page-head">
        <div>
          <h1>Invitation cards</h1>
          <p className="sub">Generate a personalised card for every guest from your latest design, then share each card manually on WhatsApp.</p>
        </div>
        <div className="row">
          <Link href={`/events/${eventId}/editor`} className="btn btn-outline">
            Open design editor
          </Link>
          <Link href={`/events/${eventId}/guests`} className="btn btn-outline">
            Manage guests
          </Link>
        </div>
      </div>

      <EventTabs eventId={eventId} active="invitations" />

      {loading ? (
        <div className="loading-block">
          <span className="spinner" /> Loading invitations…
        </div>
      ) : error ? (
        <div className="alert alert-error">
          <span>{error}</span>
          <button type="button" className="btn-link" onClick={() => void load()}>
            Retry
          </button>
        </div>
      ) : !data?.designId ? (
        <div className="card">
          <div className="empty">
            <div className="empty-icon">🎨</div>
            <h3>No design yet</h3>
            <p>Choose a template or start from a blank canvas in the design editor. Once a design exists, you can generate a personalised card for every guest.</p>
            <Link href={`/events/${eventId}/editor`} className="btn btn-primary">
              Open design editor
            </Link>
          </div>
        </div>
      ) : (
        <div className="stack-lg">
          {/* Summary */}
          <div className="stat-grid">
            <div className="stat accent">
              <div className="stat-label">Cards ready</div>
              <div className="stat-value">
                {summary.generated}
                <span style={{ fontSize: "0.95rem", fontWeight: 500, opacity: 0.8 }}> / {summary.total}</span>
              </div>
              <div className="stat-foot">for design version {data.designVersion ?? "—"}</div>
            </div>
            <div className="stat">
              <div className="stat-label">Waiting to generate</div>
              <div className="stat-value">{summary.pending + (summary.total - summary.generated - summary.pending - summary.failed)}</div>
              <div className="stat-foot">{summary.pending} queued · {summary.failed} failed</div>
            </div>
            <div className="stat">
              <div className="stat-label">Marked sent by you</div>
              <div className="stat-value">{summary.markedSent}</div>
              <div className="stat-foot">{summary.shared} share link{summary.shared === 1 ? "" : "s"} opened or marked sent</div>
            </div>
            <div className="stat">
              <div className="stat-label">Cost</div>
              <div className="stat-value">1 <span style={{ fontSize: "0.95rem", fontWeight: 500 }}>credit</span></div>
              <div className="stat-foot">per generated card · refunded if a card fails</div>
            </div>
          </div>

          {/* Generate panel */}
          <div className="card card-pad">
            <div className="row between top" style={{ gap: "1rem" }}>
              <div className="grow" style={{ minWidth: 260 }}>
                <h3 className="mb-1">Generate personalised cards</h3>
                <p className="muted small mb-2">
                  Each card is rendered as PNG, JPG and PDF with the guest&apos;s name, allowed head count, event details and their unique RSVP link. Guests who already have a card for design
                  version {data.designVersion ?? "—"} are skipped unless you regenerate. WhatsApp opt-in is <strong>not</strong> required to generate a card.
                </p>
                <div className="row">
                  <button type="button" className="btn btn-primary" disabled={generating || busy !== null} onClick={() => void startGenerate("ungenerated")}>
                    {busy === "ungenerated" || (generating && job?.status !== "processing") ? <span className="spinner light" /> : "✨"} Generate cards for ungenerated guests
                  </button>
                  <button type="button" className="btn btn-outline" disabled={generating || busy !== null || summary.total === 0} onClick={() => void startGenerate("regenerate_all")}>
                    Regenerate all
                  </button>
                  {selected.size > 0 && (
                    <button type="button" className="btn btn-soft" disabled={generating || busy !== null} onClick={() => void startGenerate("selected")}>
                      {selectedItems.every((i) => i.status === "generated") ? "Regenerate" : "Generate"} selected ({selected.size})
                    </button>
                  )}
                </div>
              </div>

              {job && (
                <div className="card card-pad-sm grow" style={{ minWidth: 260, maxWidth: 380, background: "var(--purple-50)", borderColor: "var(--purple-100)" }}>
                  {!TERMINAL.has(job.status) ? (
                    <>
                      <div className="row between mb-1">
                        <span className="strong small">
                          {job.status === "queued" ? "Queued…" : `Rendering ${job.progress?.done ?? 0} of ${job.progress?.total ?? "…"}`}
                        </span>
                        <span className="tiny muted">{progressPct}%</span>
                      </div>
                      <div className="progress" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
                        <span style={{ width: `${Math.max(progressPct, 4)}%` }} />
                      </div>
                      <p className="tiny muted mt-1 mb-0">
                        Keep this page open while cards render. {job.progress?.failed ? `${job.progress.failed} failed so far (credits refunded).` : "You can switch tabs — rendering continues on the server."}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="row between mb-1">
                        <span className="strong small">{job.status === "completed" ? "Generation finished" : "Generation stopped with an error"}</span>
                        <button type="button" className="btn-link tiny" onClick={() => setJob(null)}>
                          Dismiss
                        </button>
                      </div>
                      {job.progress && (
                        <p className="small mb-1">
                          {job.progress.generated} card{job.progress.generated === 1 ? "" : "s"} generated
                          {job.progress.failed > 0 ? `, ${job.progress.failed} failed (credits refunded)` : ""} of {job.progress.total}.
                        </p>
                      )}
                      {job.error && <p className="tiny mb-1" style={{ color: "var(--red-600)" }}>{job.error}</p>}
                      {job.progress && job.progress.failures.length > 0 && (
                        <ul className="tiny muted" style={{ margin: "0.2rem 0 0", paddingLeft: "1.1rem" }}>
                          {job.progress.failures.slice(0, 3).map((f, i) => (
                            <li key={i}>{f.error}</li>
                          ))}
                        </ul>
                      )}
                      {job.progress && job.progress.generated > 0 && job.progress.failed > 0 && (
                        <button type="button" className="btn btn-sm btn-outline mt-1" disabled={generating} onClick={() => void startGenerate("ungenerated")}>
                          Retry failed cards
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
            {jobError && (
              <div className="alert alert-error mt-2">
                <span>Could not read job progress: {jobError}. If the server restarted mid-job, refresh the list.</span>
              </div>
            )}
          </div>

          {/* List */}
          <div className="card">
            <div className="card-head">
              <div className="row grow" style={{ gap: "0.6rem" }}>
                <div className="tabs" role="tablist" aria-label="Filter invitations">
                  {(
                    [
                      ["all", `All (${summary.total})`],
                      ["generated", `Card ready (${summary.generated})`],
                      ["not_generated", `Not generated (${summary.total - summary.generated - summary.failed})`],
                      ["failed", `Failed (${summary.failed})`],
                      ["marked_sent", `Marked sent (${summary.markedSent})`],
                    ] as Array<[FilterKey, string]>
                  ).map(([key, label]) => (
                    <button key={key} type="button" className={`tab ${filter === key ? "active" : ""}`} onClick={() => setFilter(key)}>
                      {label}
                    </button>
                  ))}
                </div>
                <input
                  className="input input-sm"
                  style={{ maxWidth: 220, marginLeft: "auto" }}
                  type="search"
                  placeholder="Search guest…"
                  aria-label="Search invitations"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            {invitations.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">✉️</div>
                <h3>No cards generated yet</h3>
                <p>Use “Generate cards for ungenerated guests” above. Cards are created only for guests on this event; if your guest list is empty, add or import guests first.</p>
                <Link href={`/events/${eventId}/guests`} className="btn btn-outline">
                  Go to guest list
                </Link>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th style={{ width: 36 }}>
                        <input type="checkbox" aria-label="Select all visible" checked={allVisibleSelected} onChange={toggleAllVisible} />
                      </th>
                      <th>Guest</th>
                      <th>Card</th>
                      <th>Version</th>
                      <th>Manual share</th>
                      <th>RSVP</th>
                      <th className="right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((inv) => (
                      <tr key={inv.id}>
                        <td>
                          <input type="checkbox" aria-label={`Select ${inv.guest_name}`} checked={selected.has(inv.id)} onChange={() => toggleOne(inv.id)} />
                        </td>
                        <td>
                          <div className="strong">{inv.guest_name}</div>
                          <div className="tiny muted">
                            {[inv.phone_e164 ?? "No phone", `${inv.guest_count} head${inv.guest_count === 1 ? "" : "s"}`, inv.group_name].filter(Boolean).join(" · ")}
                          </div>
                        </td>
                        <td>
                          <div className="row tight">
                            <InvitationStatusBadge status={inv.status} />
                            {inv.status === "generated" && !inv.whatsapp_opt_in && <Badge tone="grey">No opt-in</Badge>}
                          </div>
                        </td>
                        <td className="nowrap small">{inv.current_version_number > 0 ? `v${inv.current_version_number}` : "—"}</td>
                        <td>
                          <ShareStatusBadge status={inv.share_status} />
                        </td>
                        <td>
                          <RsvpBadge status={inv.rsvp_status} />
                        </td>
                        <td className="actions">
                          {inv.status === "generated" ? (
                            <>
                              <button type="button" className="btn btn-sm btn-soft" onClick={() => void openShare(inv)}>
                                Share…
                              </button>
                              <button type="button" className="btn btn-sm btn-ghost" disabled={generating || busy !== null} onClick={() => void regenerateOne(inv)}>
                                {busy === `regen-${inv.id}` ? <span className="spinner" /> : "Regenerate"}
                              </button>
                            </>
                          ) : (
                            <button type="button" className="btn btn-sm btn-soft" disabled={generating || busy !== null || inv.status === "pending"} onClick={() => void regenerateOne(inv)}>
                              {inv.status === "pending" ? "Queued…" : "Generate card"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filtered.length === 0 && <div className="table-empty">No invitations match this filter.</div>}
              </div>
            )}
          </div>

          <div className="alert alert-info">
            <span>ℹ️</span>
            <div>
              <strong>Sharing is manual by design.</strong> “Share…” prepares a WhatsApp message and opens WhatsApp with it pre-filled. You attach the downloaded card and press send yourself.
              “Marked sent by you” is your own note — it is not a delivery or read receipt from WhatsApp, so it is never counted as provider-delivered.
            </div>
          </div>
        </div>
      )}

      {shareId !== null && (
        <Modal
          title={detail ? `Share ${detail.guest.name}'s invitation` : "Prepare WhatsApp share"}
          onClose={closeShare}
          size="xl"
          closeOnBackdrop={!shareBusy}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={closeShare} disabled={shareBusy}>
                Close
              </button>
              {detail?.invitation.status === "generated" && latestStatus !== "user_marked_sent" && (
                <button type="button" className="btn btn-outline" disabled={shareBusy || detailLoading} onClick={() => void shareAction("user_marked_sent")}>
                  {shareBusy ? <span className="spinner" /> : "✓"} I&apos;ve sent it myself — mark as sent
                </button>
              )}
              {detail?.invitation.status === "generated" && latestStatus === "user_marked_sent" && (
                <button type="button" className="btn btn-outline" disabled={shareBusy || detailLoading} onClick={() => void shareAction("share_opened")}>
                  Undo “marked sent”
                </button>
              )}
              {currentShare?.whatsappUrl && (
                <a className="btn btn-primary" href={currentShare.whatsappUrl} target="_blank" rel="noopener noreferrer" onClick={openWhatsApp}>
                  Open WhatsApp with message ↗
                </a>
              )}
            </>
          }
        >
          {detailLoading && !detail ? (
            <div className="loading-block">
              <span className="spinner" /> Loading card…
            </div>
          ) : detailError && !detail ? (
            <div className="alert alert-error">
              <span>{detailError}</span>
            </div>
          ) : detail ? (
            <div className="share-layout">
              <div className="stack-sm">
                <div className="share-preview">
                  {detail.invitation.status === "generated" && detail.latest ? (
                    <img
                      src={`/api/invitations/${detail.invitation.id}/download?format=png&inline=1&v=${detail.latest.version_number}`}
                      alt={`Invitation card for ${detail.guest.name}`}
                    />
                  ) : (
                    <div className="empty">
                      <div className="empty-icon">🖼️</div>
                      <p>{detail.invitation.status === "failed" ? "The last render failed. Regenerate the card from the list." : "The card is not generated yet."}</p>
                    </div>
                  )}
                </div>
                {detail.invitation.status === "generated" && detail.latest && (
                  <div className="row tight" style={{ justifyContent: "center" }}>
                    {(["png", "jpg", "pdf"] as const).map((format) => (
                      <a
                        key={format}
                        className="btn btn-outline btn-sm"
                        href={`/api/invitations/${detail.invitation.id}/download?format=${format}&v=${detail.latest!.version_number}`}
                        download
                        onClick={() => void shareAction("download_only")}
                      >
                        ⤓ {format.toUpperCase()}
                      </a>
                    ))}
                  </div>
                )}
                <p className="tiny muted center mb-0">
                  Card v{detail.latest?.version_number ?? detail.invitation.current_version_number} · design v{detail.invitation.design_version}
                </p>
              </div>

              <div className="stack-sm" style={{ minWidth: 0 }}>
                <div>
                  <div className="row tight">
                    <span className="strong">{detail.guest.name}</span>
                    <InvitationStatusBadge status={detail.invitation.status} />
                    <ShareStatusBadge status={latestStatus} />
                  </div>
                  <div className="tiny muted">
                    {detail.guest.phone_e164 ?? "No phone number on file"} · {detail.guest.guest_count} allowed · {detail.guest.language.toUpperCase()}
                    {detail.guest.whatsapp_opt_in ? " · opt-in recorded" : " · opt-in not recorded"}
                  </div>
                </div>

                {detail.invitation.status !== "generated" ? (
                  <div className="alert alert-warn">
                    <span>⚠️</span>
                    <div>Generate the card before preparing a WhatsApp share. Close this dialog and use “Generate card” in the list.</div>
                  </div>
                ) : (
                  <>
                    {latestStatus !== "user_marked_sent" && latestStatus !== null && (
                      <div className="row tight">
                        {(["invitation", "reminder"] as const).map((kind) => (
                          <button key={kind} type="button" className={`chip ${shareKind === kind ? "active" : ""}`} disabled={shareBusy} onClick={() => changeKind(kind)}>
                            {kind === "invitation" ? "Invitation message" : "Reminder message"}
                          </button>
                        ))}
                      </div>
                    )}

                    {!detail.guest.phone_e164 && (
                      <div className="alert alert-warn">
                        <span>⚠️</span>
                        <div>
                          This guest has no phone number. Add one on the guest list to open WhatsApp with the message pre-filled — or download the card and send it to them yourself.
                        </div>
                      </div>
                    )}

                    {shareInfo ? (
                      <>
                        <div>
                          <div className="row between mb-1">
                            <span className="field-label">WhatsApp message (pre-filled)</span>
                            <button type="button" className="btn-link tiny" onClick={() => void copyText(shareInfo.message, "Message")}>
                              Copy message
                            </button>
                          </div>
                          <div className="msg-box" tabIndex={0}>
                            {shareInfo.message}
                          </div>
                        </div>

                        {shareInfo.rsvpUrl && (
                          <div>
                            <div className="row between mb-1">
                              <span className="field-label">Guest&apos;s RSVP link</span>
                              <button type="button" className="btn-link tiny" onClick={() => void copyText(shareInfo.rsvpUrl!, "RSVP link")}>
                                Copy link
                              </button>
                            </div>
                            <div className="msg-box" style={{ maxHeight: 70 }} tabIndex={0}>
                              {shareInfo.rsvpUrl}
                            </div>
                            <p className="hint mt-1" style={{ marginBottom: 0 }}>
                              The RSVP link is unique to this guest. Opening it shows the event details and lets them accept, decline or respond “maybe”.
                            </p>
                          </div>
                        )}

                        <ol className="small muted" style={{ margin: "0.2rem 0 0", paddingLeft: "1.2rem" }}>
                          <li>Download the card (PNG for quick sharing, PDF for printing).</li>
                          <li>Tap “Open WhatsApp with message ↗” — WhatsApp opens with the message ready to send.</li>
                          <li>Attach the downloaded card in WhatsApp and press send.</li>
                          <li>Come back and mark it as sent so you can track who still needs a follow-up.</li>
                        </ol>
                      </>
                    ) : (
                      <div className="loading-block" style={{ padding: "1.2rem 0" }}>
                        <span className="spinner" /> Preparing message…
                      </div>
                    )}

                    <div className="alert alert-warn" style={{ fontSize: "0.8rem" }}>
                      <span>ℹ️</span>
                      <div>{shareInfo?.note ?? MANUAL_NOTE}</div>
                    </div>

                    {detail.shares.length > 0 && (
                      <div>
                        <div className="field-label mb-1">Share history</div>
                        <div className="stack-sm" style={{ gap: "0.3rem" }}>
                          {detail.shares.slice(0, 4).map((share) => (
                            <div key={share.id} className="row tight small">
                              <ShareStatusBadge status={share.status} />
                              <span className="muted tiny">manual WhatsApp · {new Date(share.updated_at.replace(" ", "T")).toLocaleString()}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {detail.versions.length > 1 && (
                  <details>
                    <summary className="small strong" style={{ cursor: "pointer" }}>
                      Card versions ({detail.versions.length})
                    </summary>
                    <div className="stack-sm mt-1" style={{ gap: "0.3rem" }}>
                      {detail.versions.map((version) => (
                        <div key={version.id} className="row tight small">
                          <span className="strong">v{version.version_number}</span>
                          {version.status === "ready" ? (
                            <>
                              <a href={`/api/invitations/${detail.invitation.id}/download?format=png&inline=1&v=${version.version_number}`} target="_blank" rel="noopener noreferrer">
                                PNG
                              </a>
                              <a href={`/api/invitations/${detail.invitation.id}/download?format=jpg&v=${version.version_number}`} download>
                                JPG
                              </a>
                              <a href={`/api/invitations/${detail.invitation.id}/download?format=pdf&v=${version.version_number}`} download>
                                PDF
                              </a>
                            </>
                          ) : (
                            <span style={{ color: "var(--red-600)" }}>failed</span>
                          )}
                          <span className="muted tiny">{new Date(version.created_at.replace(" ", "T")).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            </div>
          ) : null}
        </Modal>
      )}
    </div>
  );
}
