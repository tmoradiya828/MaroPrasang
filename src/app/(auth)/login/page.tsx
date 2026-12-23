"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, errorText } from "@/lib/client";
import { toast } from "@/components/ui/Toaster";
import { useI18n } from "@/components/i18n/LanguageProvider";
import { fill } from "@/lib/i18n";

type LoginResponse = { user: { id: number; name: string; role: string } };

export default function LoginPage() {
  const router = useRouter();
  const { t } = useI18n();
  const copy = t.auth.login;
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(loginIdentifier: string, loginPassword: string) {
    setError(null);
    setBusy(true);
    try {
      const data = await api<LoginResponse>("/api/auth/login", { body: { identifier: loginIdentifier, password: loginPassword } });
      toast(fill(copy.welcomeToast, { name: data.user.name.split(" ")[0] }), "success");
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(errorText(err, copy.failed));
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void submit(identifier.trim(), password);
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
          <label htmlFor="identifier">{copy.identifier}</label>
          <input
            id="identifier"
            className="input"
            autoComplete="username"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            placeholder="you@example.com"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="password">{copy.password}</label>
          <input
            id="password"
            type="password"
            className="input"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={copy.passwordPlaceholder}
            required
          />
        </div>
        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? <span className="spinner light" /> : null}
          {busy ? copy.submitting : copy.submit}
        </button>
      </form>
      <p className="muted small center mt-3">
        {copy.newHere} <Link href="/register">{copy.createAccount}</Link>
      </p>

      <div className="demo-box">
        <div className="strong mb-1">{copy.demoTitle}</div>
        <div className="stack-sm">
          <div className="row between">
            <span>
              {copy.hostLabel} · <code>demo@maroprasang.in</code> / <code>demo1234</code>
            </span>
            <button type="button" className="btn btn-soft btn-sm" disabled={busy} onClick={() => void submit("demo@maroprasang.in", "demo1234")}>
              {copy.useHost}
            </button>
          </div>
          <div className="row between">
            <span>
              {copy.adminLabel} · <code>admin@maroprasang.in</code> / <code>admin1234</code>
            </span>
            <button type="button" className="btn btn-soft btn-sm" disabled={busy} onClick={() => void submit("admin@maroprasang.in", "admin1234")}>
              {copy.useAdmin}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
