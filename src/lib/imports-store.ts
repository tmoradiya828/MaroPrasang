import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getDb } from "./db";
import { HttpError } from "./http";
import type { ParsedSheet } from "./import-file";

export type ImportRow = {
  id: number;
  event_id: number;
  uploaded_by: number;
  source_path: string | null;
  filename: string;
  sheet_name: string | null;
  status: "uploaded" | "mapped" | "validated" | "imported" | "failed";
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  duplicate_rows: number;
  mapping_json: string | null;
  duplicate_policy: string;
  summary_json: string | null;
  created_at: string;
  completed_at: string | null;
};

export function importsDir(): string {
  const dir = path.join(process.cwd(), "data", "imports");
  mkdirSync(dir, { recursive: true });
  return dir;
}

export function sheetsFilePath(importId: number): string {
  return path.join(importsDir(), `${importId}.sheets.json`);
}

export function writeImportSheets(importId: number, sheets: ParsedSheet[]): void {
  writeFileSync(sheetsFilePath(importId), JSON.stringify(sheets), "utf8");
}

export function readImportSheets(importId: number): ParsedSheet[] {
  const file = sheetsFilePath(importId);
  if (!existsSync(file)) return [];
  try {
    return JSON.parse(readFileSync(file, "utf8")) as ParsedSheet[];
  } catch {
    return [];
  }
}

export function requireOwnedImport(userId: number, importId: number): ImportRow {
  const row = getDb()
    .prepare(
      `SELECT i.* FROM excel_imports i JOIN events e ON e.id = i.event_id WHERE i.id = ? AND e.owner_user_id = ?`,
    )
    .get(importId, userId) as ImportRow | undefined;
  if (!row) throw new HttpError(404, "Import not found.");
  return row;
}

export function sheetsSummary(sheets: ParsedSheet[]) {
  return sheets.map((sheet) => ({
    name: sheet.name,
    headers: sheet.headers,
    totalRows: sheet.totalRows,
    headerRowNumber: sheet.headerRowNumber,
    sampleRows: sheet.rows.slice(0, 5).map((row) => row.values),
  }));
}

export function csvEscape(value: unknown): string {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
