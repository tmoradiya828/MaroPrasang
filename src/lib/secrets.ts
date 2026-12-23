import { createHmac } from "node:crypto";
import { getDb } from "./db";
import { randomToken, sha256 } from "./crypto";
import { nowIso } from "./utils";

export function appSecret(): string {
  const fromEnv = process.env.APP_SECRET || process.env.RSVP_TOKEN_SECRET;
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  const db = getDb();
  const row = db.prepare("SELECT value FROM settings WHERE key = 'app.secret'").get() as { value: string } | undefined;
  if (row?.value) {
    try {
      const parsed = JSON.parse(row.value) as string;
      if (typeof parsed === "string" && parsed.length >= 32) return parsed;
    } catch {
      if (row.value.length >= 32) return row.value;
    }
  }
  const generated = randomToken(32);
  db.prepare("INSERT INTO settings (key, value, updated_at) VALUES ('app.secret', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at").run(JSON.stringify(generated), nowIso());
  return generated;
}

export function hmacHex(secret: string, value: string): string {
  return createHmac("sha256", secret).update(value).digest("hex");
}

export function appUrl(): string {
  const raw = process.env.APP_URL || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export { sha256 };
