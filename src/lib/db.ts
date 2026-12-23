import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { seedDatabase } from "./seed";
import { nowIso } from "./utils";

const globalForDb = globalThis as typeof globalThis & {
  __maroprasangDb?: DatabaseSync;
  __maroprasangDbPath?: string;
};

export function databasePath(): string {
  const configured = process.env.DATABASE_PATH || "./data/maroprasang.db";
  return path.isAbsolute(configured) ? configured : path.join(/*turbopackIgnore: true*/ process.cwd(), configured);
}

export function dataRoot(): string {
  return path.dirname(databasePath());
}

export function getDb(): DatabaseSync {
  const dbPath = databasePath();
  if (globalForDb.__maroprasangDb && globalForDb.__maroprasangDbPath === dbPath) {
    return globalForDb.__maroprasangDb;
  }
  if (globalForDb.__maroprasangDb) {
    try {
      globalForDb.__maroprasangDb.close();
    } catch {
      // ignore close errors while switching databases
    }
  }
  mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  const schema = readFileSync(path.join(process.cwd(), "src", "lib", "schema.sql"), "utf8");
  db.exec(schema);
  seedDatabase(db);
  globalForDb.__maroprasangDb = db;
  globalForDb.__maroprasangDbPath = dbPath;
  return db;
}

export function closeDb(): void {
  if (globalForDb.__maroprasangDb) {
    try {
      globalForDb.__maroprasangDb.close();
    } catch {
      // ignore
    }
  }
  globalForDb.__maroprasangDb = undefined;
  globalForDb.__maroprasangDbPath = undefined;
}

export function getCreditBalance(userId: number): number {
  const db = getDb();
  const row = db.prepare("SELECT COALESCE(SUM(quantity), 0) AS balance FROM credit_transactions WHERE user_id = ?").get(userId) as {
    balance: number;
  };
  return Number(row?.balance ?? 0);
}

export function addCredits(input: {
  userId: number;
  quantity: number;
  type: string;
  description: string;
  eventId?: number | null;
  referenceType?: string;
  referenceId?: string;
}): number {
  const db = getDb();
  const current = getCreditBalance(input.userId);
  const next = current + input.quantity;
  if (next < 0) throw new Error("Not enough credits for this action.");
  db.prepare(`
    INSERT INTO credit_transactions (user_id, event_id, type, quantity, description, reference_type, reference_id, balance_after, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    input.userId,
    input.eventId ?? null,
    input.type,
    input.quantity,
    input.description,
    input.referenceType ?? null,
    input.referenceId ?? null,
    next,
    nowIso(),
  );
  return next;
}

export function logActivity(input: {
  actorUserId?: number | null;
  eventId?: number | null;
  action: string;
  entityType?: string;
  entityId?: string | number;
  metadata?: Record<string, unknown>;
  ip?: string | null;
}): void {
  try {
    getDb()
      .prepare(
        "INSERT INTO activity_logs (actor_user_id, event_id, action, entity_type, entity_id, metadata_json, ip_address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .run(
        input.actorUserId ?? null,
        input.eventId ?? null,
        input.action,
        input.entityType ?? null,
        input.entityId != null ? String(input.entityId) : null,
        JSON.stringify(input.metadata ?? {}),
        input.ip ?? null,
        nowIso(),
      );
  } catch {
    // Audit logging should never break the main workflow.
  }
}

export function getSetting<T>(key: string, fallback: T): T {
  try {
    const row = getDb().prepare("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | undefined;
    if (!row) return fallback;
    return JSON.parse(row.value) as T;
  } catch {
    return fallback;
  }
}
