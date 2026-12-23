import type { NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok, readJson } from "@/lib/http";
import { requireOwnedImport } from "@/lib/imports-store";
import type { NormalizedImportRow } from "@/lib/imports";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const row = requireOwnedImport(user.id, Number(id));
    if (row.status === "imported") throw new HttpError(409, "This import was already completed.");
    if (row.status !== "validated") throw new HttpError(409, "Validate the guest list before importing.");
    const body = await readJson<{ duplicate_policy?: string }>(request).catch(() => ({} as { duplicate_policy?: string }));
    const policy = ["skip", "update", "import"].includes(String(body.duplicate_policy)) ? String(body.duplicate_policy) : row.duplicate_policy || "skip";

    const db = getDb();
    const ts = nowIso();
    const rows = db.prepare("SELECT id, row_number, normalized_json, status, duplicate_of FROM excel_import_rows WHERE import_id = ? ORDER BY row_number").all(row.id) as Array<{
      id: number;
      row_number: number;
      normalized_json: string | null;
      status: string;
      duplicate_of: number | null;
    }>;

    const groupCache = new Map<string, number>();
    for (const g of db.prepare("SELECT id, name FROM guest_groups WHERE event_id = ?").all(row.event_id) as Array<{ id: number; name: string }>) {
      groupCache.set(g.name.toLowerCase(), Number(g.id));
    }
    const ensureGroup = (name: string | null): number | null => {
      if (!name) return null;
      const key = name.toLowerCase();
      const cached = groupCache.get(key);
      if (cached) return cached;
      const newId = Number(db.prepare("INSERT INTO guest_groups (event_id, name, description) VALUES (?, ?, NULL)").run(row.event_id, name).lastInsertRowid);
      groupCache.set(key, newId);
      return newId;
    };

    let imported = 0;
    let updated = 0;
    let skipped = 0;
    let skippedNoName = 0;

    db.exec("BEGIN");
    try {
      const setRowStatus = db.prepare("UPDATE excel_import_rows SET status = ? WHERE id = ?");
      const insertGuest = db.prepare(
        `INSERT INTO guests (event_id, group_id, name, phone_e164, phone_raw, email, guest_count, language, custom_fields_json, whatsapp_opt_in, consent_source, consent_at, rsvp_status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, NULL, 'pending', ?, ?)`,
      );
      const findGuest = db.prepare("SELECT id, event_id, whatsapp_opt_in, consent_source, consent_at, rsvp_status FROM guests WHERE id = ? AND event_id = ?");
      const updateGuest = db.prepare(
        "UPDATE guests SET group_id = ?, name = ?, phone_e164 = ?, phone_raw = ?, email = ?, guest_count = ?, language = ?, custom_fields_json = ?, updated_at = ? WHERE id = ? AND event_id = ?",
      );

      for (const r of rows) {
        if (!r.normalized_json || (r.status !== "valid" && r.status !== "duplicate")) {
          if (r.status === "invalid") skippedNoName += 0;
          continue;
        }
        const data = JSON.parse(r.normalized_json) as NormalizedImportRow;
        const groupId = ensureGroup(data.group);
        const customJson = Object.keys(data.custom_fields).length ? JSON.stringify(data.custom_fields) : null;

        if (r.status === "valid") {
          insertGuest.run(row.event_id, groupId, data.name, data.phone_e164, data.phone_raw, data.email, data.guest_count, data.language, customJson, ts, ts);
          setRowStatus.run("imported", r.id);
          imported += 1;
          continue;
        }

        // Duplicate rows. duplicate_of either points to an existing guest id or (for in-file duplicates) a row number that is already imported.
        const targetGuest = r.duplicate_of != null ? (findGuest.get(r.duplicate_of, row.event_id) as { id: number } | undefined) : undefined;
        if (policy === "skip") {
          setRowStatus.run("skipped", r.id);
          skipped += 1;
        } else if (policy === "update" && targetGuest) {
          updateGuest.run(groupId, data.name, data.phone_e164, data.phone_raw, data.email, data.guest_count, data.language, customJson, ts, targetGuest.id, row.event_id);
          setRowStatus.run("imported", r.id);
          updated += 1;
        } else {
          // Policy "import" (or an update target that no longer exists): add as a fresh guest, never inferring consent.
          insertGuest.run(row.event_id, groupId, data.name, data.phone_e164, data.phone_raw, data.email, data.guest_count, data.language, customJson, ts, ts);
          setRowStatus.run("imported", r.id);
          imported += 1;
        }
      }

      const invalidCount = rows.filter((r) => r.status === "invalid").length;
      const summary = {
        sheet: row.sheet_name,
        policy,
        imported,
        updated,
        skipped,
        invalid: invalidCount,
        note: "WhatsApp opt-in is never inferred from an imported phone number. Record consent separately for guests who agreed to receive WhatsApp messages.",
      };
      db.prepare("UPDATE excel_imports SET status = 'imported', duplicate_policy = ?, summary_json = ?, completed_at = ?, valid_rows = ?, invalid_rows = ?, duplicate_rows = ? WHERE id = ?").run(
        policy,
        JSON.stringify(summary),
        ts,
        rows.filter((r) => r.status === "imported").length,
        invalidCount,
        rows.filter((r) => r.duplicate_of != null).length,
        row.id,
      );
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    logActivity({ actorUserId: user.id, eventId: row.event_id, action: "guest_import_confirmed", entityType: "excel_import", entityId: row.id, metadata: { policy, imported, updated, skipped } });
    return ok({ importId: row.id, status: "imported", imported, updated, skipped, policy });
  } catch (error) {
    return errorResponse(error);
  }
}
