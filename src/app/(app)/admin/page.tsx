"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badges";
import { toast } from "@/components/ui/Toaster";
import { ApiError, api, errorText, notifyUserChanged } from "@/lib/client";
import { formatDateTimeShort, formatMoney, timeAgo } from "@/lib/utils";

type Counts = {
  users: number;
  activeUsers: number;
  suspendedUsers: number;
  events: number;
  guests: number;
  cardsGenerated: number;
  pendingInvitations: number;
  campaigns: number;
  messagesDelivered: number;
  manualSharesMarkedSent: number;
  rsrpResponses: number;
  templates: number;
  aiGenerations: number;
  webhookEvents: number;
};

type RevenueRow = { provider: string; payments: number; amount_minor: number };

type PaymentRow = {
  id: number;
  provider: string;
  amount_minor: number;
  currency: string;
  status: string;
  created_at: string;
  provider_payment_id: string | null;
  user_name: string | null;
  user_email: string | null;
};

type ActivityRow = {
  id: number;
  action: string;
  entity_type: string | null;
  entity_id: number | null;
  event_id: number | null;
  created_at: string;
  actor_name: string | null;
  event_title: string | null;
};

type AdminUserRow = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
  status: string;
  created_at: string;
  credits: number;
  events_count?: number;
  events?: number;
  cards_generated?: number;
};

type TemplateRow = {
  id: number;
  slug: string;
  name: string;
  status: string;
  is_premium: number;
  version: number;
  category_name: string;
};

type OverviewResponse = {
  counts: Counts;
  revenue: RevenueRow[];
  recentPayments: PaymentRow[];
  recentActivity: ActivityRow[];
  recentUsers: AdminUserRow[];
  templates: TemplateRow[];
};

type PaymentDetail = PaymentRow & {
  plan_name: string | null;
  metadata_json: string | null;
  updated_at: string;
};

type UserUpdateResponse = { user: AdminUserRow; viewer: { id: number; role: string } };

const TABS: Array<{ id: string; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "Users" },
  { id: "payments", label: "Payments" },
  { id: "templates", label: "Templates" },
];

const ROLES: Array<{ value: string; label: string }> = [
  { value: "user", label: "Event host" },
  { value: "support_admin", label: "Support admin" },
  { value: "template_manager", label: "Template manager" },
  { value: "finance_admin", label: "Finance admin" },
  { value: "super_admin", label: "Super admin" },
];

type Tone = "purple" | "gold" | "green" | "red" | "amber" | "blue" | "grey";

const ROLE_TONE: Record<string, Tone> = {
  super_admin: "purple",
  template_manager: "gold",
  finance_admin: "green",
  support_admin: "blue",
  user: "grey",
};

const PAYMENT_TONE: Record<string, "green" | "amber" | "red" | "grey"> = { paid: "green", created: "amber", failed: "red", refunded: "grey" };

const TEMPLATE_STATUS_TONE: Record<string, "green" | "amber" | "grey"> = { published: "green", draft: "amber", archived: "grey" };

function roleLabel(role: string): string {
  return ROLES.find((r) => r.value === role)?.label ?? role;
}

export default function AdminPage() {
  const [tab, setTab] = useState("overview");
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [payments, setPayments] = useState<PaymentDetail[] | null>(null);
  const [users, setUsers] = useState<AdminUserRow[] | null>(null);
  const [userQuery, setUserQuery] = useState("");
  const [viewerId, setViewerId] = useState<number | null>(null);
  const [viewerRole, setViewerRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tabLoading, setTabLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadOverview = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const data = await api<OverviewResponse>("/api/admin/overview");
      setOverview(data);
      setError(null);
      setForbidden(false);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 403 || err.status === 401)) setForbidden(true);
      else setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
    api<{ user: { id: number; role: string } }>("/api/me")
      .then((d) => {
        setViewerId(d.user.id);
        setViewerRole(d.user.role);
      })
      .catch(() => undefined);
  }, [loadOverview]);

  const loadUsers = useCallback(async (q: string) => {
    setTabLoading(true);
    try {
      const data = await api<{ users: AdminUserRow[] }>(`/api/admin/users${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
      setUsers(data.users);
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setTabLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === "users" && users === null) void loadUsers("");
    if (tab === "payments" && payments === null) {
      setTabLoading(true);
      api<{ payments: PaymentDetail[] }>("/api/admin/payments")
        .then((d) => setPayments(d.payments))
        .catch((err) => toast(errorText(err), "error"))
        .finally(() => setTabLoading(false));
    }
  }, [tab, users, payments, loadUsers]);

  // Debounced user search.
  useEffect(() => {
    if (tab !== "users") return;
    if (users === null && userQuery === "") return;
    const timer = window.setTimeout(() => void loadUsers(userQuery), 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userQuery, tab]);

  async function updateUser(user: AdminUserRow, patch: { role?: string; status?: string }, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusyKey(`user-${user.id}`);
    try {
      const data = await api<UserUpdateResponse>(`/api/admin/users/${user.id}`, { method: "PATCH", body: patch });
      setUsers((current) => current?.map((u) => (u.id === user.id ? { ...u, role: data.user.role, status: data.user.status } : u)) ?? null);
      setOverview((current) =>
        current
          ? {
              ...current,
              recentUsers: current.recentUsers.map((u) => (u.id === user.id ? { ...u, role: data.user.role, status: data.user.status } : u)),
            }
          : current,
      );
      if (viewerId === user.id) {
        setViewerRole(data.viewer.role);
        notifyUserChanged();
      }
      toast(patch.status === "suspended" ? "Account suspended and signed out." : patch.status === "active" ? "Account reactivated." : "Role updated.", "success");
      void loadOverview(true);
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setBusyKey(null);
    }
  }

  async function updateTemplate(template: TemplateRow, patch: { status?: string; is_premium?: boolean }) {
    setBusyKey(`template-${template.id}`);
    try {
      const data = await api<{ template: { id: number; status: string; is_premium: number; version: number } }>(`/api/admin/templates/${template.id}`, { method: "PATCH", body: patch });
      const apply = <T extends { id: number; status: string; is_premium: number }>(t: T): T => (t.id === template.id ? { ...t, ...data.template } : t);
      setOverview((current) => (current ? { ...current, templates: current.templates.map((t) => apply(t)) } : current));
      toast(patch.is_premium !== undefined ? (patch.is_premium ? "Marked as premium." : "Marked as free.") : "Template updated.", "success");
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setBusyKey(null);
    }
  }

  async function changeTemplateStatus(template: TemplateRow, status: string) {
    if (status === "archived" && !window.confirm(`Archive “${template.name}”? It will no longer be offered in the template gallery. Existing events that use it are not affected.`)) return;
    setBusyKey(`template-${template.id}`);
    try {
      const data = await api<{ template: { id: number; status: string; is_premium: number; version: number } }>(`/api/admin/templates/${template.id}`, { method: "PATCH", body: { status } });
      setOverview((current) =>
        current ? { ...current, templates: current.templates.map((t) => (t.id === template.id ? { ...t, ...data.template } : t)) } : current,
      );
      toast(status === "archived" ? "Template archived." : "Template published.", "success");
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setBusyKey(null);
    }
  }

  if (forbidden) {
    return (
      <div className="page">
        <div className="card">
          <div className="empty">
            <div className="empty-icon">🔒</div>
            <h3>Administrator access required</h3>
            <p>This console is only available to MaroPrasang staff. If you believe you should have access, ask a super admin to update your role.</p>
            <Link href="/dashboard" className="btn btn-primary">
              Back to dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading && !overview) {
    return (
      <div className="page">
        <div className="loading-block">
          <span className="spinner" /> Loading admin console…
        </div>
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="page">
        <div className="alert alert-error">
          <span>{error ?? "Could not load the admin console."}</span>
          <button type="button" className="btn-link" onClick={() => void loadOverview()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { counts } = overview;
  const isSuperAdmin = viewerRole === "super_admin";
  const canManageTemplates = viewerRole === "super_admin" || viewerRole === "template_manager";
  const canSeePayments = viewerRole === "super_admin" || viewerRole === "finance_admin";
  const visibleTabs = TABS.filter((t) => (t.id === "payments" ? canSeePayments : true));
  const totalSimulated = overview.revenue.filter((r) => r.provider === "mock").reduce((s, r) => s + r.amount_minor, 0);
  const totalLive = overview.revenue.filter((r) => r.provider !== "mock").reduce((s, r) => s + r.amount_minor, 0);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Admin console</h1>
          <p className="sub">Platform-wide overview of accounts, events, templates, manual shares and payments. Signed in as {viewerRole ? roleLabel(viewerRole) : "administrator"}.</p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => void loadOverview(true)}>
          ↻ Refresh
        </button>
      </div>

      <div className="card card-pad-sm mb-3">
        <div className="tabs" role="tablist" aria-label="Admin sections">
          {visibleTabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`tab ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "overview" && (
        <div className="stack-lg">
          <div className="stat-grid">
            <div className="stat accent">
              <div className="stat-label">Users</div>
              <div className="stat-value">{counts.users}</div>
              <div className="stat-foot">
                {counts.activeUsers} active · {counts.suspendedUsers} suspended
              </div>
            </div>
            <div className="stat">
              <div className="stat-label">Events</div>
              <div className="stat-value">{counts.events}</div>
              <div className="stat-foot">{counts.guests} guests across all events</div>
            </div>
            <div className="stat">
              <div className="stat-label">Cards generated</div>
              <div className="stat-value">{counts.cardsGenerated}</div>
              <div className="stat-foot">{counts.pendingInvitations} pending or failed</div>
            </div>
            <div className="stat">
              <div className="stat-label">RSVP responses</div>
              <div className="stat-value">{counts.rsrpResponses}</div>
              <div className="stat-foot">{counts.aiGenerations} AI suggestions requested</div>
            </div>
          </div>
          <div className="stat-grid">
            <div className="stat">
              <div className="stat-label">WhatsApp campaigns</div>
              <div className="stat-value">{counts.campaigns}</div>
              <div className="stat-foot">{counts.messagesDelivered} delivered/read logs · {counts.webhookEvents} webhook events</div>
            </div>
            <div className="stat">
              <div className="stat-label">Manual shares marked sent</div>
              <div className="stat-value">{counts.manualSharesMarkedSent}</div>
              <div className="stat-foot">self-reported by hosts — not provider-delivered</div>
            </div>
            <div className="stat">
              <div className="stat-label">Templates</div>
              <div className="stat-value">{counts.templates}</div>
              <div className="stat-foot">{overview.templates.filter((t) => Number(t.is_premium) === 1).length} premium · {overview.templates.filter((t) => t.status === "published").length} published</div>
            </div>
            <div className="stat">
              <div className="stat-label">Recorded revenue</div>
              <div className="stat-value" style={{ fontSize: "1.4rem" }}>
                {formatMoney(totalLive + totalSimulated)}
              </div>
              <div className="stat-foot">
                {formatMoney(totalLive)} live · {formatMoney(totalSimulated)} mock (simulated)
              </div>
            </div>
          </div>

          <div className="grid-2" style={{ alignItems: "start" }}>
            <div className="card">
              <div className="card-head">
                <h3>Recent activity</h3>
                <span className="muted small">latest {overview.recentActivity.length}</span>
              </div>
              {overview.recentActivity.length === 0 ? (
                <div className="table-empty">No activity recorded yet.</div>
              ) : (
                <div className="table-wrap" style={{ maxHeight: 420, overflowY: "auto" }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>When</th>
                        <th>Who</th>
                        <th>Action</th>
                        <th>What</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.recentActivity.map((a) => (
                        <tr key={a.id}>
                          <td className="nowrap small muted" title={formatDateTimeShort(a.created_at)}>
                            {timeAgo(a.created_at)}
                          </td>
                          <td className="small">{a.actor_name ?? <span className="muted">System</span>}</td>
                          <td className="small mono">{a.action}</td>
                          <td className="small">
                            {a.event_title ? (
                              <Link href={`/events/${a.event_id}`}>{a.event_title}</Link>
                            ) : a.entity_type ? (
                              <span className="muted">
                                {a.entity_type}
                                {a.entity_id ? ` #${a.entity_id}` : ""}
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="stack-lg">
              <div className="card">
                <div className="card-head">
                  <h3>Revenue by provider</h3>
                </div>
                {overview.revenue.length === 0 ? (
                  <div className="table-empty">No paid payments yet.</div>
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Provider</th>
                          <th className="right">Payments</th>
                          <th className="right">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {overview.revenue.map((r) => (
                          <tr key={r.provider}>
                            <td>{r.provider === "mock" ? <Badge tone="amber">Mock · simulated</Badge> : <Badge tone="purple">{r.provider}</Badge>}</td>
                            <td className="right">{r.payments}</td>
                            <td className="right strong">{formatMoney(r.amount_minor)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {totalSimulated > 0 && (
                  <div className="card-pad-sm tiny muted" style={{ borderTop: "1px solid var(--line)" }}>
                    Mock payments are simulated and represent no real money received.
                  </div>
                )}
              </div>

              <div className="card">
                <div className="card-head">
                  <h3>Newest accounts</h3>
                </div>
                {overview.recentUsers.length === 0 ? (
                  <div className="table-empty">No users yet.</div>
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>User</th>
                          <th>Role</th>
                          <th className="right">Events</th>
                          <th className="right">Credits</th>
                        </tr>
                      </thead>
                      <tbody>
                        {overview.recentUsers.map((u) => (
                          <tr key={u.id}>
                            <td>
                              <div className="strong">{u.name}</div>
                              <div className="tiny muted">{u.email ?? u.phone ?? "—"}</div>
                            </td>
                            <td>
                              <Badge tone={ROLE_TONE[u.role] ?? "grey"}>{roleLabel(u.role)}</Badge>
                            </td>
                            <td className="right">{u.events ?? 0}</td>
                            <td className="right">{u.credits}</td>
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
      )}

      {tab === "users" && (
        <div className="card">
          <div className="card-head">
            <h3>Users</h3>
            <div className="row tight">
              <input
                className="input input-sm"
                style={{ maxWidth: 240 }}
                type="search"
                placeholder="Search name, email, phone…"
                aria-label="Search users"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
              />
            </div>
          </div>
          {tabLoading && users === null ? (
            <div className="loading-block">
              <span className="spinner" /> Loading users…
            </div>
          ) : !users || users.length === 0 ? (
            <div className="table-empty">No users match “{userQuery.trim()}”.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th className="right">Events</th>
                    <th className="right">Cards</th>
                    <th className="right">Credits</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const self = u.id === viewerId;
                    const busy = busyKey === `user-${u.id}`;
                    return (
                      <tr key={u.id}>
                        <td>
                          <div className="strong">
                            {u.name} {self && <span className="tiny muted">(you)</span>}
                          </div>
                          <div className="tiny muted">{u.email ?? "—"}</div>
                          <div className="tiny muted">{u.phone ?? ""}</div>
                        </td>
                        <td>
                          {isSuperAdmin && !self ? (
                            <select
                              className="input input-sm"
                              aria-label={`Role for ${u.name}`}
                              value={u.role}
                              disabled={busy}
                              onChange={(e) => {
                                const next = e.target.value;
                                const nextLabel = roleLabel(next);
                                if (window.confirm(`Change ${u.name}’s role from ${roleLabel(u.role)} to ${nextLabel}?`)) {
                                  void updateUser(u, { role: next });
                                }
                              }}
                            >
                              {ROLES.map((r) => (
                                <option key={r.value} value={r.value}>
                                  {r.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <Badge tone={ROLE_TONE[u.role] ?? "grey"}>{roleLabel(u.role)}</Badge>
                          )}
                        </td>
                        <td>
                          <Badge tone={u.status === "active" ? "green" : "red"}>{u.status}</Badge>
                        </td>
                        <td className="right">{u.events_count ?? 0}</td>
                        <td className="right">{u.cards_generated ?? 0}</td>
                        <td className="right strong">{u.credits}</td>
                        <td className="nowrap small muted">{formatDateTimeShort(u.created_at)}</td>
                        <td>
                          {self ? (
                            <span className="tiny muted">Manage in Settings</span>
                          ) : u.status === "active" ? (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              disabled={busy}
                              onClick={() =>
                                void updateUser(
                                  u,
                                  { status: "suspended" },
                                  `Suspend ${u.name}? They will be signed out immediately and cannot sign in until reactivated. Their events and guest data are kept.`,
                                )
                              }
                            >
                              Suspend
                            </button>
                          ) : (
                            <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => void updateUser(u, { status: "active" })}>
                              Reactivate
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="card-pad-sm tiny muted" style={{ borderTop: "1px solid var(--line)" }}>
            Only a super admin can change roles. Nobody can suspend their own account. Suspending a user ends their sessions but keeps their data.
          </div>
        </div>
      )}

      {tab === "payments" && (
        <div className="card">
          <div className="card-head">
            <h3>Payments</h3>
            <span className="muted small">latest {payments?.length ?? 0}</span>
          </div>
          {tabLoading && payments === null ? (
            <div className="loading-block">
              <span className="spinner" /> Loading payments…
            </div>
          ) : !payments || payments.length === 0 ? (
            <div className="table-empty">No payments recorded yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Date</th>
                    <th>User</th>
                    <th>Item</th>
                    <th>Provider</th>
                    <th className="right">Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="muted">{p.id}</td>
                      <td className="nowrap small muted">{formatDateTimeShort(p.created_at)}</td>
                      <td>
                        <div className="strong small">{p.user_name ?? "Deleted user"}</div>
                        <div className="tiny muted">{p.user_email ?? "—"}</div>
                      </td>
                      <td className="small">{p.plan_name ?? "Credit pack"}</td>
                      <td>
                        {p.provider === "mock" ? <Badge tone="amber">Mock · simulated</Badge> : <Badge tone="purple">{p.provider}</Badge>}
                        {p.provider_payment_id && <div className="tiny muted mono" style={{ marginTop: 2, wordBreak: "break-all" }}>{p.provider_payment_id}</div>}
                      </td>
                      <td className="right nowrap">{formatMoney(p.amount_minor, p.currency)}</td>
                      <td>
                        <Badge tone={PAYMENT_TONE[p.status] ?? "grey"}>{p.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="card-pad-sm tiny muted" style={{ borderTop: "1px solid var(--line)" }}>
            “Mock” payments are simulated checkouts — no money moved. Live payments come from the configured payment gateway.
          </div>
        </div>
      )}

      {tab === "templates" && (
        <div className="stack-lg">
          {!canManageTemplates && (
            <div className="alert alert-info">
              <span>ℹ️</span>
              <div>You can view templates here. Changing template status or premium pricing requires a template manager or super admin role.</div>
            </div>
          )}
          <div className="card">
            <div className="card-head">
              <h3>Template catalogue</h3>
              <span className="muted small">
                {overview.templates.length} templates · {overview.templates.filter((t) => t.status === "published").length} published
              </span>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Template</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Pricing</th>
                    <th className="right">Version</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.templates.map((t) => {
                    const busy = busyKey === `template-${t.id}`;
                    return (
                      <tr key={t.id}>
                        <td>
                          <div className="row tight">
                            <img
                              src={`/templates/${t.slug}.png`}
                              alt=""
                              style={{ width: 34, height: 48, objectFit: "cover", borderRadius: 5, border: "1px solid var(--line)", flex: "none" }}
                            />
                            <div>
                              <div className="strong">{t.name}</div>
                              <div className="tiny muted mono">{t.slug}</div>
                            </div>
                          </div>
                        </td>
                        <td className="small">{t.category_name}</td>
                        <td>
                          <Badge tone={TEMPLATE_STATUS_TONE[t.status] ?? "grey"}>{t.status}</Badge>
                        </td>
                        <td>{Number(t.is_premium) === 1 ? <Badge tone="gold">Premium · 5 credits</Badge> : <Badge tone="green">Free</Badge>}</td>
                        <td className="right">v{t.version}</td>
                        <td>
                          <div className="row tight">
                            {t.status === "published" ? (
                              <button type="button" className="btn btn-outline btn-sm" disabled={!canManageTemplates || busy} onClick={() => void changeTemplateStatus(t, "archived")}>
                                Archive
                              </button>
                            ) : (
                              <button type="button" className="btn btn-primary btn-sm" disabled={!canManageTemplates || busy} onClick={() => void changeTemplateStatus(t, "published")}>
                                Publish
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              disabled={!canManageTemplates || busy}
                              onClick={() => void updateTemplate(t, { is_premium: Number(t.is_premium) !== 1 })}
                            >
                              {Number(t.is_premium) === 1 ? "Make free" : "Make premium"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="card-pad-sm tiny muted" style={{ borderTop: "1px solid var(--line)" }}>
              Archiving hides a template from the gallery; events that already use it keep working. Premium templates cost 5 credits when an event is created from them.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
