"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badges";
import { toast } from "@/components/ui/Toaster";
import { ApiError, api, errorText, notifyUserChanged } from "@/lib/client";
import type { UserView } from "@/lib/types";

type MeResponse = { user: UserView & { created_at?: string } };

const LOCALES: Array<{ value: string; label: string }> = [
  { value: "en", label: "English" },
  { value: "gu", label: "ગુજરાતી (Gujarati)" },
  { value: "hi", label: "हिन्दी (Hindi)" },
];

const CURRENCIES: Array<{ value: string; label: string }> = [
  { value: "INR", label: "INR — Indian Rupee (₹)" },
  { value: "USD", label: "USD — US Dollar ($)" },
  { value: "GBP", label: "GBP — British Pound (£)" },
  { value: "AED", label: "AED — UAE Dirham" },
];

const TIMEZONES = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Europe/London",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Australia/Sydney",
  "UTC",
];

const ROLE_LABEL: Record<string, string> = {
  user: "Event host",
  support_admin: "Support admin",
  template_manager: "Template manager",
  finance_admin: "Finance admin",
  super_admin: "Super admin",
};

type FormState = {
  name: string;
  phone: string;
  organization: string;
  locale: string;
  timezone: string;
  country_code: string;
  currency: string;
};

function toForm(user: UserView): FormState {
  return {
    name: user.name ?? "",
    phone: user.phone ?? "",
    organization: user.organization ?? "",
    locale: user.locale || "en",
    timezone: user.timezone || "Asia/Kolkata",
    country_code: user.country_code || "IN",
    currency: user.currency || "INR",
  };
}

export default function SettingsPage() {
  const [user, setUser] = useState<(UserView & { created_at?: string }) | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<MeResponse>("/api/me");
      setUser(data.user);
      setForm(toForm(data.user));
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

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
  }

  const dirty = Boolean(
    user &&
      form &&
      (form.name !== (user.name ?? "") ||
        form.phone !== (user.phone ?? "") ||
        form.organization !== (user.organization ?? "") ||
        form.locale !== (user.locale || "en") ||
        form.timezone !== (user.timezone || "Asia/Kolkata") ||
        form.country_code !== (user.country_code || "IN") ||
        form.currency !== (user.currency || "INR")),
  );

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    setFieldErrors({});
    if (form.name.trim().length < 2) {
      setFieldErrors({ name: ["Name must be at least 2 characters."] });
      toast("Please enter your name.", "error");
      return;
    }
    setSaving(true);
    try {
      const data = await api<MeResponse>("/api/me", {
        method: "PATCH",
        body: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          organization: form.organization.trim(),
          locale: form.locale,
          timezone: form.timezone,
          country_code: form.country_code.trim().toUpperCase() || "IN",
          currency: form.currency,
        },
      });
      setUser((current) => ({ ...data.user, created_at: current?.created_at }));
      setForm(toForm(data.user));
      notifyUserChanged();
      toast("Profile saved.", "success");
    } catch (err) {
      setFieldErrors(err instanceof ApiError && err.errors ? err.errors : {});
      toast(errorText(err, "Could not save your profile."), "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="page">
        <div className="loading-block">
          <span className="spinner" /> Loading settings…
        </div>
      </div>
    );
  }

  if (error || !user || !form) {
    return (
      <div className="page">
        <div className="alert alert-error">
          <span>{error ?? "Could not load your profile."}</span>
          <button type="button" className="btn-link" onClick={() => void load()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const timezoneOptions = TIMEZONES.includes(form.timezone) ? TIMEZONES : [form.timezone, ...TIMEZONES];
  const err = (key: string) => (fieldErrors[key]?.length ? fieldErrors[key][0] : null);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="sub">Your profile details, regional preferences and account information.</p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <form className="card" onSubmit={onSubmit} noValidate>
          <div className="card-head">
            <h3>Profile</h3>
            {dirty && <Badge tone="amber">Unsaved changes</Badge>}
          </div>
          <div className="card-pad">
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input id="name" className="input" value={form.name} onChange={(e) => update("name", e.target.value)} autoComplete="name" maxLength={120} />
              {err("name") && <p className="error-text">{err("name")}</p>}
            </div>

            <div className="field">
              <label htmlFor="phone">
                Mobile number <span className="tiny muted">optional · used for WhatsApp sharing</span>
              </label>
              <input
                id="phone"
                className="input"
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                placeholder="+91 98765 43210"
                autoComplete="tel"
                inputMode="tel"
              />
              {err("phone") ? (
                <p className="error-text">{err("phone")}</p>
              ) : (
                <p className="hint">Leave blank to remove the number. This is your own contact number, not a guest list.</p>
              )}
            </div>

            <div className="field">
              <label htmlFor="organization">
                Organisation <span className="tiny muted">optional</span>
              </label>
              <input
                id="organization"
                className="input"
                value={form.organization}
                onChange={(e) => update("organization", e.target.value)}
                placeholder="e.g. Shree Ganesh Mandal, or your company name"
                maxLength={160}
              />
              <p className="hint">Shown on invoices and used as a default host name for business events.</p>
            </div>

            <div className="grid-2" style={{ gap: "0.8rem" }}>
              <div className="field">
                <label htmlFor="locale">Invitation language</label>
                <select id="locale" className="input" value={form.locale} onChange={(e) => update("locale", e.target.value)}>
                  {LOCALES.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>
                <p className="hint">Default for new guests you add manually.</p>
              </div>
              <div className="field">
                <label htmlFor="currency">Display currency</label>
                <select id="currency" className="input" value={form.currency} onChange={(e) => update("currency", e.target.value)}>
                  {CURRENCIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <p className="hint">Prices are still charged in the store&apos;s currency at checkout.</p>
              </div>
            </div>

            <div className="grid-2" style={{ gap: "0.8rem" }}>
              <div className="field">
                <label htmlFor="timezone">Time zone</label>
                <select id="timezone" className="input" value={form.timezone} onChange={(e) => update("timezone", e.target.value)}>
                  {timezoneOptions.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
                <p className="hint">Used for reminders and timestamps in emails.</p>
              </div>
              <div className="field">
                <label htmlFor="country_code">Country code</label>
                <input
                  id="country_code"
                  className="input"
                  value={form.country_code}
                  onChange={(e) => update("country_code", e.target.value.toUpperCase().slice(0, 3))}
                  placeholder="IN"
                  maxLength={3}
                />
                <p className="hint">Two-letter ISO code, e.g. IN, US, GB, AE. Used as the default dial code for imported guest phone numbers.</p>
              </div>
            </div>

            <div className="row" style={{ marginTop: "0.4rem" }}>
              <button type="submit" className="btn btn-primary" disabled={saving || !dirty}>
                {saving ? <span className="spinner light" /> : null}
                {saving ? "Saving…" : "Save changes"}
              </button>
              <button type="button" className="btn btn-ghost" disabled={saving || !dirty} onClick={() => setForm(toForm(user))}>
                Discard
              </button>
            </div>
          </div>
        </form>

        <div className="stack-lg">
          <div className="card">
            <div className="card-head">
              <h3>Account</h3>
              <Badge tone={user.status === "active" ? "green" : "red"}>{user.status}</Badge>
            </div>
            <div className="card-pad">
              <div className="rsvp-detail">
                <span className="k">Email</span>
                <span style={{ wordBreak: "break-all" }}>{user.email ?? <span className="muted">No email on file</span>}</span>
              </div>
              <div className="rsvp-detail">
                <span className="k">Role</span>
                <span>{ROLE_LABEL[user.role] ?? user.role}</span>
              </div>
              <div className="rsvp-detail">
                <span className="k">Credits</span>
                <span>
                  <strong>{user.credits}</strong> available
                </span>
              </div>
              <div className="rsvp-detail" style={{ borderBottom: "none" }}>
                <span className="k">Joined</span>
                <span>{user.created_at ? new Date(user.created_at).toLocaleString() : "—"}</span>
              </div>
            </div>
          </div>

          <div className="alert alert-info">
            <span>🔒</span>
            <div>
              <strong>Account details are read-only here.</strong> Your email address and role are managed by MaroPrasang. Contact support if you need to change the email linked to your
              account. For password help, sign out and use the login page.
            </div>
          </div>

          <div className="alert alert-gold">
            <span>💡</span>
            <div>
              <strong>Language &amp; country defaults</strong> apply when you add guests manually and when imported phone numbers have no country code. Each guest keeps their own invitation
              language, which you can change per guest on the guest list.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
