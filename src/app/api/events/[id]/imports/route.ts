import { writeFileSync } from "node:fs";
import path from "node:path";
import type { NextRequest } from "next/server";
import { requireOwnedEvent } from "@/lib/access";
import { requireRequestUser } from "@/lib/auth";
import { randomToken } from "@/lib/crypto";
import { getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok } from "@/lib/http";
import { parseSpreadsheet } from "@/lib/import-file";
import { guessMapping } from "@/lib/imports";
import { importsDir, sheetsSummary, writeImportSheets } from "@/lib/imports-store";
import { nowIso, safeFileName } from "@/lib/utils";

export const runtime = "nodejs";

const MAX_BYTES = 10 * 1024 * 1024;

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const rows = getDb()
      .prepare("SELECT id, filename, sheet_name, status, total_rows, valid_rows, invalid_rows, duplicate_rows, duplicate_policy, created_at, completed_at FROM excel_imports WHERE event_id = ? ORDER BY id DESC")
      .all(event.id);
    return ok({ imports: rows });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new HttpError(422, "Choose an .xlsx or .csv file to upload.");
    if (file.size === 0) throw new HttpError(422, "The uploaded file is empty.");
    if (file.size > MAX_BYTES) throw new HttpError(422, "Guest lists must be 10 MB or smaller.");

    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".xlsx") && !lower.endsWith(".csv")) {
      throw new HttpError(422, "Only .xlsx and .csv guest lists are supported.");
    }
    if (lower.endsWith(".xlsx") && !file.name.toLowerCase().endsWith(".xlsx")) throw new HttpError(422, "Unsupported file.");

    const buffer = Buffer.from(await file.arrayBuffer());
    if (lower.endsWith(".xlsx")) {
      const zipMagic = buffer[0] === 0x50 && buffer[1] === 0x4b;
      if (!zipMagic) throw new HttpError(422, "This does not look like a valid .xlsx workbook.");
    }

    let sheets;
    try {
      sheets = await parseSpreadsheet(buffer, file.name);
    } catch (error) {
      throw new HttpError(422, error instanceof Error ? error.message : "The spreadsheet could not be read.");
    }
    const totalRows = sheets.reduce((sum, sheet) => sum + sheet.totalRows, 0);
    if (totalRows === 0) throw new HttpError(422, "No guest rows were found below the header row.");
    if (totalRows > 5000) throw new HttpError(422, "Guest lists with more than 5,000 rows are not supported in one import.");

    const dir = importsDir();
    const storedName = `${randomToken(8)}-${safeFileName(file.name)}`;
    writeFileSync(path.join(dir, storedName), buffer);
    const relativePath = path.join("data", "imports", storedName);

    const db = getDb();
    const primary = sheets[0];
    const importId = Number(
      db
        .prepare(
          `INSERT INTO excel_imports (event_id, uploaded_by, source_path, filename, sheet_name, status, total_rows, mapping_json, summary_json, created_at)
           VALUES (?, ?, ?, ?, ?, 'uploaded', ?, ?, ?, ?)`,
        )
        .run(
          event.id,
          user.id,
          relativePath,
          file.name.slice(0, 180),
          primary.name,
          primary.totalRows,
          JSON.stringify({ guessed: guessMapping(primary.headers) }),
          JSON.stringify({ sheets: sheetsSummary(sheets) }),
          nowIso(),
        ).lastInsertRowid,
    );
    writeImportSheets(importId, sheets);
    logActivity({ actorUserId: user.id, eventId: event.id, action: "guest_import_uploaded", entityType: "excel_import", entityId: importId, metadata: { filename: file.name, sheets: sheets.length } });
    return ok(
      {
        importId,
        filename: file.name,
        sheets: sheetsSummary(sheets),
        guessedMapping: guessMapping(primary.headers),
        nextStep: "Map your columns to guest fields, then validate.",
      },
      {},
      201,
    );
  } catch (error) {
    return errorResponse(error);
  }
}
