"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { api, ApiError, errorText, notifyUserChanged } from "@/lib/client";
import { toast } from "@/components/ui/Toaster";
import type { TemplateView } from "@/lib/types";

type CategoriesResponse = { templates: TemplateView[] };

type EventForm = {
  title: string;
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

const STEPS = ["Choose a template", "Event details", "Review & create"];

function defaultEventDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  d.setHours(10, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function NewEventInner() {
  const router = useRouter();
  const [templates, setTemplates] = useState<TemplateView[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [category, setCategory] = useState("all");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [form, setForm] = useState<EventForm>({
    title: "",
    host_name: "",
    event_date: defaultEventDate(),
    preferred_language: "en",
    venue_name: "",
    venue_address: "",
    map_url: "",
    max_guest_count: 4,
    rsvp_enabled: true,
    rsvp_deadline: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await api<CategoriesResponse>("/api/templates");
      setTemplates(data.templates);
    } catch (err) {
      setLoadError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("template");
    if (slug) setSelectedSlug(slug);
  }, [load]);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of templates) map.set(t.category_slug, t.category_name);
    return Array.from(map.entries());
  }, [templates]);

  const visible = useMemo(() => {
    if (category === "all") return templates;
    return templates.filter((t) => t.category_slug === category);
  }, [templates, category]);

  const selected = templates.find((t) => t.slug === selectedSlug) ?? null;

  function update<K extends keyof EventForm>(key: K, value: EventForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function goDetails() {
    if (!selected) {
      toast("Pick a template to continue.", "error");
      return;
    }
    if (!form.title && selected) {
      const guess = selected.category_slug === "wedding" ? "Our Wedding" : selected.category_slug === "business" ? selected.name : `My ${CATEGORY_LABELS[selected.category_slug] ?? "Event"}`;
      setForm((current) => ({ ...current, title: current.title || guess }));
    }
    setStep(1);
  }

  function validateDetails(): boolean {
    const errors: Record<string, string> = {};
    if (form.title.trim().length < 2) errors.title = "Give your event a name (at least 2 characters).";
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(form.event_date)) errors.event_date = "Choose the event date and time.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!selected) {
      setStep(0);
      return;
    }
    if (!validateDetails()) return;
    setBusy(true);
    try {
      const payload = {
        title: form.title.trim(),
        category: selected.category_slug,
        template_slug: selected.slug,
        host_name: form.host_name.trim() || null,
        event_date: form.event_date,
        preferred_language: form.preferred_language,
        venue_name: form.venue_name.trim() || null,
        venue_address: form.venue_address.trim() || null,
        map_url: form.map_url.trim() || null,
        max_guest_count: form.max_guest_count,
        rsvp_enabled: form.rsvp_enabled,
        rsvp_deadline: form.rsvp_enabled && form.rsvp_deadline ? form.rsvp_deadline : null,
      };
      const result = await api<{ event: { id: number }; designId: number }>("/api/events", { body: payload });
      if (selected.is_premium) notifyUserChanged();
      toast("Event created! Let’s personalise your design.", "success");
      router.push(`/events/${result.event.id}/editor?welcome=1`);
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        const flat: Record<string, string> = {};
        for (const [key, messages] of Object.entries(err.errors)) if (messages[0]) flat[key] = messages[0];
        setFieldErrors(flat);
      }
      setError(errorText(err, "Could not create the event."));
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="crumbs">
            <Link href="/events">Events</Link>
            <span className="breadcrumb-sep">/</span>
            <span>New event</span>
          </div>
          <h1>Create a new event</h1>
          <p className="sub">Pick a starting design, add the details and start personalising.</p>
        </div>
      </div>

      <ol className="row mb-3" style={{ listStyle: "none", padding: 0, gap: "0.5rem", flexWrap: "wrap" }}>
        {STEPS.map((label, index) => (
          <li key={label} className="row tight" style={{ gap: "0.45rem" }}>
            <span
              className="avatar"
              style={{
                width: 28,
                height: 28,
                fontSize: "0.78rem",
                background: index <= step ? "var(--purple-700)" : "var(--purple-100)",
                color: index <= step ? "#fff" : "var(--purple-800)",
              }}
            >
              {index + 1}
            </span>
            <span className="small" style={{ fontWeight: index === step ? 700 : 500, color: index === step ? "var(--ink)" : "var(--muted)" }}>
              {label}
            </span>
            {index < STEPS.length - 1 ? <span className="muted" style={{ margin: "0 0.3rem" }}>→</span> : null}
          </li>
        ))}
      </ol>

      {error ? (
        <div className="alert alert-error mb-2" role="alert">
          {error}
        </div>
      ) : null}

      {step === 0 ? (
        <>
          <div className="row mb-2" style={{ gap: "0.4rem" }}>
            <button type="button" className={`chip ${category === "all" ? "active" : ""}`} onClick={() => setCategory("all")}>
              All templates
            </button>
            {categories.map(([slug, name]) => (
              <button key={slug} type="button" className={`chip ${category === slug ? "active" : ""}`} onClick={() => setCategory(slug)}>
                {name}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="loading-block">
              <span className="spinner spinner-lg" /> Loading templates…
            </div>
          ) : loadError ? (
            <div className="alert alert-error" role="alert">
              <div className="grow">{loadError}</div>
              <button type="button" className="btn btn-sm btn-outline" onClick={() => void load()}>
                Try again
              </button>
            </div>
          ) : (
            <div className="gallery-grid">
              {visible.map((template) => {
                const active = template.slug === selectedSlug;
                return (
                  <button
                    key={template.id}
                    type="button"
                    className="gallery-card"
                    onClick={() => setSelectedSlug(template.slug)}
                    aria-pressed={active}
                    style={{ textAlign: "left", cursor: "pointer", padding: 0, borderColor: active ? "var(--purple-600)" : undefined, boxShadow: active ? "0 0 0 3px rgba(109,60,200,0.22)" : undefined }}
                  >
                    <div className="gallery-preview">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/templates/${template.slug}.png`} alt={`${template.name} template preview`} loading="lazy" />
                      {template.is_premium ? <span className="badge badge-gold">Premium · 5 credits</span> : <span className="badge badge-green">Free</span>}
                      {active ? <span className="badge badge-dark" style={{ left: "auto", right: 10 }}>✓ Selected</span> : null}
                    </div>
                    <div className="gallery-body">
                      <h3>{template.name}</h3>
                      <p>{template.description}</p>
                      <span className="tiny muted">{template.category_name}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="row between mt-3">
            <Link href="/events" className="btn btn-ghost">
              Cancel
            </Link>
            <button type="button" className="btn btn-primary btn-lg" onClick={goDetails} disabled={!selected}>
              Continue to details →
            </button>
          </div>
          <p className="muted tiny mt-2">
            Premium templates cost 5 credits from your balance when the event is created. Free templates cost nothing.
          </p>
        </>
      ) : null}

      {step === 1 && selected ? (
        <form onSubmit={(event) => { event.preventDefault(); if (validateDetails()) setStep(2); }} noValidate>
          <div className="card card-pad">
            <div className="row top" style={{ gap: "1.2rem", alignItems: "flex-start" }}>
              <div style={{ width: 120, flex: "none" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/templates/${selected.slug}.png`} alt="" style={{ width: "100%", borderRadius: 12, border: "1px solid var(--line)" }} />
                <button type="button" className="btn-link small mt-1" onClick={() => setStep(0)}>
                  Change template
                </button>
              </div>
              <div className="grow">
                <div className="grid-2">
                  <div className="field">
                    <label htmlFor="title">Event name</label>
                    <input id="title" className="input" value={form.title} onChange={(e) => update("title", e.target.value)} placeholder="e.g. Aarav weds Priya" maxLength={140} required />
                    {fieldErrors.title ? <p className="error-text">{fieldErrors.title}</p> : null}
                    <p className="hint">Shown on cards via {"{{event_name}}"}.</p>
                  </div>
                  <div className="field">
                    <label htmlFor="host">Host name</label>
                    <input id="host" className="input" value={form.host_name} onChange={(e) => update("host_name", e.target.value)} placeholder="e.g. The Mehta Family" maxLength={160} />
                    <p className="hint">Available as {"{{host_name}}"}.</p>
                  </div>
                  <div className="field">
                    <label htmlFor="event_date">Date &amp; time</label>
                    <input id="event_date" type="datetime-local" className="input" value={form.event_date} onChange={(e) => update("event_date", e.target.value)} required />
                    {fieldErrors.event_date ? <p className="error-text">{fieldErrors.event_date}</p> : null}
                  </div>
                  <div className="field">
                    <label htmlFor="language">Invitation language</label>
                    <select id="language" className="select" value={form.preferred_language} onChange={(e) => update("preferred_language", e.target.value)}>
                      <option value="en">English</option>
                      <option value="gu">ગુજરાતી (Gujarati)</option>
                      <option value="hi">हिंदी (Hindi)</option>
                    </select>
                    <p className="hint">Guests can have their own language for RSVP &amp; share messages.</p>
                  </div>
                  <div className="field">
                    <label htmlFor="venue">Venue name</label>
                    <input id="venue" className="input" value={form.venue_name} onChange={(e) => update("venue_name", e.target.value)} placeholder="e.g. The Grand Bhagwati" maxLength={180} />
                  </div>
                  <div className="field">
                    <label htmlFor="address">Venue address</label>
                    <input id="address" className="input" value={form.venue_address} onChange={(e) => update("venue_address", e.target.value)} placeholder="e.g. S.G. Highway, Ahmedabad" maxLength={400} />
                  </div>
                  <div className="field">
                    <label htmlFor="map">Google Maps link <span className="muted tiny">(optional)</span></label>
                    <input id="map" className="input" value={form.map_url} onChange={(e) => update("map_url", e.target.value)} placeholder="https://maps.google.com/…" maxLength={500} />
                  </div>
                  <div className="field">
                    <label htmlFor="maxGuests">Maximum guests per invitation</label>
                    <input
                      id="maxGuests"
                      type="number"
                      min={1}
                      max={20}
                      className="input"
                      value={form.max_guest_count}
                      onChange={(e) => update("max_guest_count", Math.min(20, Math.max(1, Number(e.target.value) || 1)))}
                    />
                    <p className="hint">Each guest defaults to 1; you can allow families up to this number.</p>
                  </div>
                </div>
                <div className="card card-pad-sm" style={{ background: "var(--purple-50)", border: "1px dashed var(--line-strong)" }}>
                  <label className="checkbox">
                    <input type="checkbox" checked={form.rsvp_enabled} onChange={(e) => update("rsvp_enabled", e.target.checked)} />
                    <span className="strong">Enable RSVP for this event</span>
                  </label>
                  {form.rsvp_enabled ? (
                    <div className="field mt-2" style={{ maxWidth: 300, marginBottom: 0 }}>
                      <label htmlFor="deadline">RSVP deadline <span className="muted tiny">(optional)</span></label>
                      <input id="deadline" type="datetime-local" className="input" value={form.rsvp_deadline} onChange={(e) => update("rsvp_deadline", e.target.value)} />
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
          <div className="row between mt-3">
            <button type="button" className="btn btn-ghost" onClick={() => setStep(0)}>
              ← Back to templates
            </button>
            <button type="submit" className="btn btn-primary btn-lg">
              Review event →
            </button>
          </div>
        </form>
      ) : null}

      {step === 2 && selected ? (
        <form onSubmit={onSubmit}>
          <div className="card card-pad">
            <h3>Ready to create?</h3>
            <p className="muted small">Check the details below. You can edit everything later from the event overview.</p>
            <div className="grid-2">
              <div className="stack-sm">
                <div className="row between">
                  <span className="muted small">Template</span>
                  <strong className="small">{selected.name}</strong>
                </div>
                <div className="row between">
                  <span className="muted small">Template cost</span>
                  <strong className="small">{selected.is_premium ? "5 credits" : "Free"}</strong>
                </div>
                <div className="row between">
                  <span className="muted small">Event name</span>
                  <strong className="small">{form.title}</strong>
                </div>
                <div className="row between">
                  <span className="muted small">Date &amp; time</span>
                  <strong className="small">{form.event_date.replace("T", " · ")}</strong>
                </div>
                <div className="row between">
                  <span className="muted small">Language</span>
                  <strong className="small">{form.preferred_language === "gu" ? "ગુજરાતી" : form.preferred_language === "hi" ? "हिंदी" : "English"}</strong>
                </div>
              </div>
              <div className="stack-sm">
                <div className="row between">
                  <span className="muted small">Host</span>
                  <strong className="small">{form.host_name || "—"}</strong>
                </div>
                <div className="row between">
                  <span className="muted small">Venue</span>
                  <strong className="small">{form.venue_name || "—"}</strong>
                </div>
                <div className="row between">
                  <span className="muted small">Max guests per invite</span>
                  <strong className="small">{form.max_guest_count}</strong>
                </div>
                <div className="row between">
                  <span className="muted small">RSVP</span>
                  <strong className="small">{form.rsvp_enabled ? (form.rsvp_deadline ? `On · closes ${form.rsvp_deadline.replace("T", " ")}` : "On") : "Off"}</strong>
                </div>
              </div>
            </div>
          </div>
          <div className="row between mt-3">
            <button type="button" className="btn btn-ghost" onClick={() => setStep(1)} disabled={busy}>
              ← Back to details
            </button>
            <button type="submit" className="btn btn-gold btn-lg" disabled={busy}>
              {busy ? <span className="spinner" /> : null}
              {busy ? "Creating event…" : "Create event & open editor"}
            </button>
          </div>
        </form>
      ) : null}
    </>
  );
}

export default function NewEventPage() {
  return (
    <Suspense
      fallback={
        <div className="loading-block">
          <span className="spinner spinner-lg" /> Loading…
        </div>
      }
    >
      <NewEventInner />
    </Suspense>
  );
}
