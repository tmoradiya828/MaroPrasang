import type { NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok, readJson } from "@/lib/http";
import { readImportSheets, requireOwnedImport } from "@/lib/imports-store";
import { guessMapping, validateImportRow, type ImportMapping, type NormalizedImportRow } from "@/lib/imports";
import { normalizeLanguage } from "@/lib/phone";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

const BASE_FIELDS = new Set(["name", "phone", "email", "guest_count", "group", "language"]);

function sanitizeMapping(input: unknown, headers: string[]): ImportMapping {
  if (!input || typeof input !== "object") throw new HttpError(422, "Column mapping is required.");
  const headerSet = new Set(headers);
  const mapping: ImportMapping = {};
  let customCount = 0;
  for (const [field, raw] of Object.entries(input as Record<string, unknown>)) {
    const column = typeof raw === "string" && raw.trim() !== "" ? raw : null;
    if (column && !headerSet.has(column)) throw new HttpError(422, `Column "${column}" does not exist in the selected sheet.`);
    if (BASE_FIELDS.has(field)) {
      mapping[field] = column;
    } else if (field.startsWith("custom:") && field.length > 7) {
      customCount += 1;
      if (customCount > 10) throw new HttpError(422, "At most 10 custom fields can be mapped.");
      mapping[field] = column;
    }
  }
  if (!mapping.name) throw new HttpError(422, "Map the guest name column before validating.", { mapping: ["Guest name must be mapped to a column."] });
  return mapping;
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const row = requireOwnedImport(user.id, Number(id));
    if (row.status === "imported") throw new HttpError(409, "This import was already completed.");
    const body = await readJson<{ sheet_name?: string; mapping?: unknown; duplicate_policy?: string; default_language?: string; default_country?: string }>(request);
    const sheets = readImportSheets(row.id);
    if (!sheets.length) throw new HttpError(422, "The uploaded file could not be read. Please upload it again.");
    const sheet = sheets.find((s) => s.name === body.sheet_name) ?? sheets[0];
    const mapping = sanitizeMapping(body.mapping, sheet.headers);
    const policy = ["skip", "update", "import"].includes(String(body.duplicate_policy)) ? String(body.duplicate_policy) : "skip";
    const defaultLanguage = normalizeLanguage(body.default_language, "en");
    const defaultCountry = typeof body.default_country === "string" && /^[A-Z]{2}$/.test(body.default_country) ? body.default_country : "IN";

    const db = getDb();
    const existingGuests = db.prepare("SELECT id, name, phone_e164, email, group_id FROM guests WHERE event_id = ?").all(row.event_id) as Array<{
      id: number;
      name: string;
      phone_e164: string | null;
      email: string | null;
      group_id: number | null;
    }>;
    const groups = db.prepare("SELECT id, name FROM guest_groups WHERE event_id = ?").all(row.event_id) as Array<{ id: number; name: string }>;
    const groupIdByName = new Map(groups.map((g) => [g.name.toLowerCase(), Number(g.id)]));
    const existingByKey = new Map<string, number>();
    for (const g of existingGuests) {
      if (g.phone_e164) existingByKey.set(`phone:${g.phone_e164}`, Number(g.id));
    }
    for (const g of existingGuests) {
      const groupName = groups.find((gr) => Number(gr.id) === Number(g.group_id))?.name ?? "";
      const key = `name:${g.name.toLowerCase()}|${(g.email ?? "").toLowerCase()}|${groupName.toLowerCase()}`;
      if (!existingByKey.has(key)) existingByKey.set(key, Number(g.id));
    }

    type Prepared = { rowNumber: number; data: Record<string, string>; normalized: NormalizedImportRow | null; errors: Record<string, string>; status: "valid" | "invalid" | "duplicate"; duplicateOf: number | null };
    const prepared: Prepared[] = [];
    const seenInFile = new Map<string, number>();

    for (const rawRow of sheet.rows) {
      const result = validateImportRow(rawRow.values, mapping, { rowNumber: rawRow.rowNumber, defaultLanguage, defaultCountry });
      let status: Prepared["status"] = result.normalized ? "valid" : "invalid";
      let duplicateOf: number | null = null;
      if (result.normalized) {
        const key = result.normalized.dedupe_key;
        const existingId = existingByKey.get(key);
        if (existingId) {
          status = "duplicate";
          duplicateOf = existingId;
        } else if (seenInFile.has(key)) {
          status = "duplicate";
          duplicateOf = seenInFile.get(key)!;
        } else {
          seenInFile.set(key, rawRow.rowNumber);
          if (result.normalized.group && !groupIdByName.has(result.normalized.group.toLowerCase())) {
            // Group will be created on confirm; remember it so later rows are not treated as new duplicates of group.
            groupIdByName.set(result.normalized.group.toLowerCase(), -1);
          }
        }
      }
      prepared.push({ rowNumber: rawRow.rowNumber, data: rawRow.values, normalized: result.normalized, errors: result.errors, status, duplicateOf });
    }

    const validRows = prepared.filter((p) => p.status === "valid").length;
    const invalidRows = prepared.filter((p) => p.status === "invalid").length;
    const duplicateRows = prepared.filter((p) => p.status === "duplicate").length;

    db.exec("BEGIN");
    try {
      db.prepare("DELETE FROM excel_import_rows WHERE import_id = ?").run(row.id);
      const insert = db.prepare(
        "INSERT INTO excel_import_rows (import_id, row_number, row_data_json, normalized_json, validation_errors_json, status, duplicate_of) VALUES (?, ?, ?, ?, ?, ?, ?)",
      );
      for (const p of prepared) {
        insert.run(
          row.id,
          p.rowNumber,
          JSON.stringify(p.data),
          p.normalized ? JSON.stringify(p.normalized) : null,
          Object.keys(p.errors).length ? JSON.stringify(p.errors) : null,
          p.status,
          p.duplicateOf,
        );
      }
      db.prepare(
        "UPDATE excel_imports SET sheet_name = ?, status = 'validated', total_rows = ?, valid_rows = ?, invalid_rows = ?, duplicate_rows = ?, mapping_json = ?, duplicate_policy = ?, summary_json = ?, completed_at = NULL WHERE id = ?",
      ).run(
        sheet.name,
        prepared.length,
        validRows,
        invalidRows,
        duplicateRows,
        JSON.stringify({ current: mapping, guessed: guessMapping(sheet.headers), default_language: defaultLanguage, default_country: defaultCountry }),
        policy,
        JSON.stringify({ sheets: sheets.map((s) => ({ name: s.name, headers: s.headers, totalRows: s.totalRows })) }),
        row.id,
      );
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    logActivity({ actorUserId: user.id, eventId: row.event_id, action: "guest_import_validated", entityType: "excel_import", entityId: row.id });
    const rows = db.prepare("SELECT id, row_number, row_data_json, normalized_json, validation_errors_json, status, duplicate_of FROM excel_import_rows WHERE import_id = ? ORDER BY row_number LIMIT 300").all(row.id);
    return ok({
      importId: row.id,
      sheetName: sheet.name,
      status: "validated",
      counts: { total: prepared.length, valid: validRows, invalid: invalidRows, duplicate: duplicateRows },
      duplicatePolicy: policy,
      rows: rows.map((r) => {
        const rr = r as Record<string, unknown>;
        return {
          id: Number(rr.id),
          rowNumber: Number(rr.row_number),
          data: rr.row_data_json ? JSON.parse(String(rr.row_data_json)) : {},
          normalized: rr.normalized_json ? JSON.parse(String(rr.normalized_json)) : null,
          errors: rr.validation_errors_json ? JSON.parse(String(rr.validation_errors_json)) : {},
          status: rr.status,
          duplicateOf: rr.duplicate_of != null ? Number(rr.duplicate_of) : null,
        };
      }),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
