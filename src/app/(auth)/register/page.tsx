"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, ApiError, errorText } from "@/lib/client";
import { useI18n } from "@/components/i18n/LanguageProvider";

type RegisterResponse = { user: { id: number; name: string } };

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useI18n();
  const copy = t.auth.register;
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    setBusy(true);
    try {
      await api<RegisterResponse>("/api/auth/register", {
        body: { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password },
      });
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        const flat: Record<string, string> = {};
        for (const [key, messages] of Object.entries(err.errors)) if (messages[0]) flat[key] = messages[0];
        setFieldErrors(flat);
      }
      setError(errorText(err, copy.failed));
      setBusy(false);
    }
  }

  return (
    <div className="auth-card">
      <h1>{copy.title}</h1>
      <p className="muted">{copy.lead}</p>
      <form onSubmit={onSubmit} style={{ marginTop: "1.3rem" }} noValidate>
        {error ? (
          <div className="alert alert-error mb-2" role="alert">
            {error}
          </div>
        ) : null}
        <div className="field">
          <label htmlFor="name">{copy.name}</label>
          <input id="name" className="input" autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder={copy.namePlaceholder} required />
          {fieldErrors.name ? <p className="error-text">{fieldErrors.name}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="email">{copy.email}</label>
          <input id="email" type="email" className="input" autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="you@example.com" />
          {fieldErrors.email ? <p className="error-text">{fieldErrors.email}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="phone">
            {copy.phone} <span className="muted tiny">{copy.phoneHint}</span>
          </label>
          <input id="phone" type="tel" className="input" autoComplete="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="+91 98765 43210" />
          {fieldErrors.phone ? <p className="error-text">{fieldErrors.phone}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="password">{copy.password}</label>
          <input
            id="password"
            type="password"
            className="input"
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => update("password", e.target.value)}
            placeholder={copy.passwordPlaceholder}
            minLength={8}
            required
          />
          {fieldErrors.password ? <p className="error-text">{fieldErrors.password}</p> : null}
        </div>
        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? <span className="spinner light" /> : null}
          {busy ? copy.submitting : copy.submit}
        </button>
      </form>
      <p className="muted small center mt-3">
        {copy.haveAccount} <Link href="/login">{copy.signIn}</Link>
      </p>
      <p className="muted tiny center mt-1">{copy.consent}</p>
    </div>
  );
}
