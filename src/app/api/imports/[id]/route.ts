import { existsSync, unlinkSync } from "node:fs";
import path from "node:path";
import type { NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { errorResponse, HttpError, ok } from "@/lib/http";
import { readImportSheets, requireOwnedImport, sheetsFilePath, sheetsSummary } from "@/lib/imports-store";

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const row = requireOwnedImport(user.id, Number(id));
    const sheets = readImportSheets(row.id);
    const summary = row.summary_json ? (JSON.parse(row.summary_json) as { sheets?: unknown }) : {};
    const mapped = row.mapping_json ? (JSON.parse(row.mapping_json) as { current?: Record<string, string | null>; guessed?: Record<string, string | null> }) : {};
    return ok({
      import: row,
      sheets: summary.sheets ?? sheetsSummary(sheets),
      mapping: mapped.current ?? mapped.guessed ?? {},
      mappingLocked: row.status === "imported",
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const row = requireOwnedImport(user.id, Number(id));
    if (row.status === "imported") throw new HttpError(409, "Imported lists are kept for audit history and cannot be deleted.");
    getDb().prepare("DELETE FROM excel_imports WHERE id = ?").run(row.id);
    removeFileIfExists(sheetsFilePath(row.id));
    if (row.source_path) removeFileIfExists(path.isAbsolute(row.source_path) ? row.source_path : path.join(/*turbopackIgnore: true*/ process.cwd(), row.source_path));
    return ok({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}

function removeFileIfExists(filePath: string): void {
  try {
    if (existsSync(filePath)) unlinkSync(filePath);
  } catch {
    // Best-effort cleanup only.
  }
}
