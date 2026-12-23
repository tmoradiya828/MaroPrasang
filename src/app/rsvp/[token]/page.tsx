"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, errorText } from "@/lib/client";
import { fill, type Lang } from "@/lib/i18n";
import { useI18n } from "@/components/i18n/LanguageProvider";
import LanguageSwitcher, { useSuggestedLang } from "@/components/i18n/LanguageSwitcher";

type RsvpResponse = {
  response: string;
  attending_count: number;
  note: string | null;
  responded_at: string;
};

type RsvpPayload = {
  event: {
    title: string;
    hostName: string;
    category: string;
    date: string;
    time: string;
    venueName: string | null;
    venueAddress: string | null;
    mapUrl: string | null;
    rsvpDeadline: string | null;
    language: string;
  };
  guest: { name: string; allowedCount: number; rsvpStatus: string };
  response: RsvpResponse | null;
  canRespond: boolean;
  reason: string | null;
  invitation: { id: number; versionNumber: number | null };
};

type Choice = "attending" | "declined" | "maybe";
type ResponseKind = "attending" | "maybe" | "declined";

const RESPONSE_TONES: Record<ResponseKind, string> = {
  attending: "var(--green-600)",
  maybe: "var(--amber-700, #b45309)",
  declined: "var(--purple-700, #5b2a9e)",
};

const LOCALES: Record<Lang, string> = { en: "en-IN", gu: "gu-IN", hi: "hi-IN" };

function formatDeadline(value: string | null, lang: Lang): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString(LOCALES[lang], { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function BrandHeader() {
  return (
    <div className="row center" style={{ gap: "0.55rem" }}>
      <span
        style={{
          width: 34,
          height: 34,
          borderRadius: 10,
          background: "linear-gradient(140deg, var(--gold-400, #e2b84d), var(--gold-200, #f3dea3))",
          color: "var(--purple-900)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "var(--font-serif)",
          fontWeight: 700,
          fontSize: "1.05rem",
        }}
      >
        મ
      </span>
      <span className="brand-name" style={{ color: "#fff", textAlign: "left" }}>
        MaroPrasang <small style={{ color: "var(--gold-200)" }}>મારો પ્રસંગ</small>
      </span>
    </div>
  );
}

/** Brand + language switch, shown above the RSVP card on every state (loading, error, ready). */
function RsvpTopBar() {
  return (
    <div className="rsvp-top">
      <BrandHeader />
      <LanguageSwitcher variant="dark" className="rsvp-lang" />
    </div>
  );
}

export default function RsvpPage() {
  const params = useParams<{ token: string }>();
  const token = typeof params?.token === "string" ? params.token : "";
  const { t, lang, stored } = useI18n();
  const copy = t.rsvp;

  const [data, setData] = useState<RsvpPayload | null>(null);
  const [loading, setLoading] = useState(true);
  // "invalid" / "failed" are keys resolved against the current language; anything else is a server message.
  const [loadError, setLoadError] = useState<string | null>(null);
  const [gone, setGone] = useState(false);
  const [choice, setChoice] = useState<Choice>("attending");
  const [count, setCount] = useState(1);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [editing, setEditing] = useState(false);

  // Guests arriving from a WhatsApp card start in the event's language unless they have picked one before.
  useSuggestedLang(data?.event.language, stored);

  const load = useCallback(async () => {
    if (!token) {
      setLoadError("invalid");
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const payload = await api<RsvpPayload>(`/api/rsvp/${encodeURIComponent(token)}`);
      setData(payload);
      setCount(Math.min(Math.max(1, payload.response?.attending_count || payload.guest.allowedCount || 1), Math.max(1, payload.guest.allowedCount)));
      if (payload.response) {
        setChoice((["attending", "declined", "maybe"].includes(payload.response.response) ? payload.response.response : "attending") as Choice);
        setNote(payload.response.note ?? "");
      }
      setLoadError(null);
      setGone(false);
    } catch (err) {
      const status = err && typeof err === "object" && "status" in err ? Number((err as { status?: number }).status) : 0;
      if (status === 404 || status === 410) setGone(true);
      const message = err && typeof err === "object" && "message" in err ? String((err as { message?: unknown }).message ?? "") : "";
      setLoadError(message || "failed");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit() {
    setSubmitError(null);
    const max = Math.max(1, data?.guest.allowedCount ?? 1);
    if (choice === "attending" && (count < 1 || count > max)) {
      setSubmitError(fill(max === 1 ? copy.guestCountError : copy.guestCountErrorMany, { n: max }));
      return;
    }
    setSubmitting(true);
    try {
      const payload = await api<RsvpPayload>(`/api/rsvp/${encodeURIComponent(token)}`, {
        body: { response: choice, attending_count: choice === "attending" ? count : 0, note: note.trim() },
      });
      setData(payload);
      setEditing(false);
      setJustSaved(true);
      setSubmitError(null);
    } catch (err) {
      setSubmitError(errorText(err, copy.saveError));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="rsvp-page">
        <RsvpTopBar />
        <div className="rsvp-card">
          <div className="loading-block">
            <span className="spinner" /> {copy.loading}
          </div>
        </div>
      </div>
    );
  }

  if (loadError || !data) {
    const message = loadError === "invalid" ? copy.invalidLink : loadError === "failed" || !loadError ? copy.loadError : loadError;
    return (
      <div className="rsvp-page">
        <RsvpTopBar />
        <div className="rsvp-card">
          <div className="rsvp-body center" style={{ padding: "2.6rem 1.8rem" }}>
            <div style={{ fontSize: "2.4rem", marginBottom: "0.6rem" }}>{gone ? "🔗" : "⚠️"}</div>
            <h2 style={{ marginBottom: "0.4rem" }}>{gone ? copy.goneTitle : copy.errorTitle}</h2>
            <p className="muted">{message}</p>
            <p className="tiny muted">{copy.goneHelp}</p>
            {!gone && (
              <button type="button" className="btn btn-primary" onClick={() => void load()}>
                {copy.tryAgain}
              </button>
            )}
          </div>
        </div>
        <p className="tiny" style={{ color: "rgba(255,255,255,0.55)", marginTop: "1.2rem" }}>
          {copy.poweredBy}
        </p>
      </div>
    );
  }

  const { event, guest, response, canRespond, reason } = data;
  const allowed = Math.max(1, guest.allowedCount || 1);
  const deadline = formatDeadline(event.rsvpDeadline, lang);
  const hasResponse = Boolean(response);
  const showForm = canRespond && (!hasResponse || editing);
  const kind: ResponseKind | null = response ? (["attending", "maybe", "declined"].includes(response.response) ? (response.response as ResponseKind) : "attending") : null;
  const responseCopy = kind ? copy.response[kind] : null;
  const guestCountLabel = (n: number) => (n === 1 ? copy.guestOne : fill(copy.guestMany, { n }));

  return (
    <div className="rsvp-page">
      <RsvpTopBar />

      <div className="rsvp-card">
        <div className="rsvp-hero">
          <div className="ornament">✦ ✦ ✦</div>
          <h1>{event.title}</h1>
          <p>{fill(copy.inviteFrom, { host: event.hostName })}</p>
        </div>

        <div className="rsvp-body">
          <p className="muted small" style={{ marginBottom: "0.2rem" }}>
            {copy.dear} <strong style={{ color: "var(--ink)" }}>{guest.name}</strong>,
          </p>

          <div style={{ margin: "0.6rem 0 1.1rem" }}>
            <div className="rsvp-detail">
              <span className="k">{copy.date}</span>
              <span>{event.date}</span>
            </div>
            <div className="rsvp-detail">
              <span className="k">{copy.time}</span>
              <span>{event.time}</span>
            </div>
            {(event.venueName || event.venueAddress) && (
              <div className="rsvp-detail">
                <span className="k">{copy.venue}</span>
                <span>
                  {event.venueName && <strong>{event.venueName}</strong>}
                  {event.venueName && event.venueAddress ? <br /> : null}
                  {event.venueAddress}
                  {event.mapUrl && (
                    <>
                      {" "}
                      <a href={event.mapUrl} target="_blank" rel="noreferrer" className="nowrap">
                        {copy.viewMap}
                      </a>
                    </>
                  )}
                </span>
              </div>
            )}
            <div className="rsvp-detail" style={{ borderBottom: "none" }}>
              <span className="k">{copy.invited}</span>
              <span>
                {guestCountLabel(allowed)}
                {deadline && canRespond ? <span className="muted"> · {fill(copy.respondBy, { date: deadline })}</span> : null}
              </span>
            </div>
          </div>

          {/* Already responded, not editing */}
          {hasResponse && !editing && response && responseCopy && kind && (
            <div className="stack-sm">
              <div
                className="alert"
                style={{ background: "var(--purple-50)", borderColor: "var(--purple-200, #d9c9f5)", color: "var(--ink)", alignItems: "flex-start" }}
                role="status"
              >
                <span style={{ fontSize: "1.4rem", lineHeight: 1 }}>{responseCopy.ico}</span>
                <div>
                  <strong style={{ display: "block", fontFamily: "var(--font-display)", color: RESPONSE_TONES[kind] }}>{responseCopy.title}</strong>
                  <span className="small">
                    {kind === "attending"
                      ? fill(response.attending_count === 1 ? copy.savedAttending : copy.savedAttendingMany, { n: response.attending_count })
                      : kind === "maybe"
                        ? copy.savedMaybe
                        : copy.savedDeclined}
                    {response.note ? fill(copy.noteEcho, { note: response.note }) : ""}
                  </span>
                </div>
              </div>
              {!canRespond && reason && <p className="tiny muted mb-0">{reason}</p>}
              {canRespond && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setEditing(true);
                    setJustSaved(false);
                    setSubmitError(null);
                  }}
                >
                  {copy.changeResponse}
                </button>
              )}
            </div>
          )}

          {/* Closed / off */}
          {!canRespond && (
            <div className="alert alert-warn" role="status">
              <span>⏳</span>
              <div>
                <strong>{copy.closedTitle}</strong> {reason ?? copy.closedDefault} {fill(copy.closedContact, { host: event.hostName })}
              </div>
            </div>
          )}

          {/* Form */}
          {showForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
              noValidate
            >
              {justSaved && (
                <div className="alert alert-success mb-2" role="status">
                  <span>✓</span>
                  <div>{copy.justSaved}</div>
                </div>
              )}
              <div className="field" style={{ marginBottom: "0.5rem" }}>
                <span className="field-label">{copy.willYouJoin}</span>
              </div>
              <div className="rsvp-choices" role="radiogroup" aria-label={copy.yourResponse}>
                {copy.choices.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    role="radio"
                    aria-checked={choice === c.value}
                    className={`rsvp-choice ${choice === c.value ? "on" : ""}`}
                    onClick={() => setChoice(c.value as Choice)}
                  >
                    <span className="ico">{c.ico}</span>
                    {c.label}
                  </button>
                ))}
              </div>

              {choice === "attending" && (
                <div className="field">
                  <label htmlFor="attending-count">{copy.howMany}</label>
                  {allowed > 1 ? (
                    <select id="attending-count" className="input" value={count} onChange={(e) => setCount(Number(e.target.value))}>
                      {Array.from({ length: allowed }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {guestCountLabel(n)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input id="attending-count" className="input" value={copy.guestOne} readOnly aria-readonly="true" />
                  )}
                  <p className="hint">{fill(allowed === 1 ? copy.reservedFor : copy.reservedForMany, { n: allowed })}</p>
                </div>
              )}

              <div className="field">
                <label htmlFor="rsvp-note">
                  {copy.messageForHost} <span className="tiny muted">{copy.optional}</span>
                </label>
                <textarea
                  id="rsvp-note"
                  className="input"
                  rows={3}
                  maxLength={500}
                  placeholder={choice === "declined" ? copy.notePlaceholderDeclined : copy.notePlaceholderOther}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <p className="hint">{fill(copy.charsLeft, { n: 500 - note.length })}</p>
              </div>

              {submitError && (
                <div className="alert alert-error mb-2" role="alert">
                  <span>{submitError}</span>
                </div>
              )}

              <div className="row">
                <button type="submit" className="btn btn-primary btn-lg grow" disabled={submitting} style={{ justifyContent: "center" }}>
                  {submitting ? <span className="spinner light" /> : null}
                  {submitting ? copy.sending : hasResponse ? copy.update : copy.send}
                </button>
                {hasResponse && (
                  <button type="button" className="btn btn-ghost" disabled={submitting} onClick={() => setEditing(false)}>
                    {copy.cancel}
                  </button>
                )}
              </div>
              <p className="tiny muted center mt-2 mb-0">{fill(copy.privacy, { host: event.hostName })}</p>
            </form>
          )}
        </div>
      </div>

      <p className="tiny" style={{ color: "rgba(255,255,255,0.6)", marginTop: "1.2rem", textAlign: "center" }}>
        {copy.poweredByTagline}
      </p>
    </div>
  );
}
