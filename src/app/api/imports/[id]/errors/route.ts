import { NextResponse, type NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { csvEscape, requireOwnedImport } from "@/lib/imports-store";

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const row = requireOwnedImport(user.id, Number(id));
    const rows = getDb()
      .prepare("SELECT row_number, row_data_json, validation_errors_json, status, duplicate_of FROM excel_import_rows WHERE import_id = ? AND status IN ('invalid','duplicate','skipped') ORDER BY row_number")
      .all(row.id) as Array<{ row_number: number; row_data_json: string; validation_errors_json: string | null; status: string; duplicate_of: number | null }>;

    const headerSet = new Set<string>();
    const parsedRows = rows.map((r) => {
      const data = JSON.parse(r.row_data_json) as Record<string, string>;
      Object.keys(data).forEach((key) => headerSet.add(key));
      const errors = r.validation_errors_json ? (JSON.parse(r.validation_errors_json) as Record<string, string>) : {};
      return { rowNumber: r.row_number, data, errors, status: r.status, duplicateOf: r.duplicate_of };
    });
    const columns = Array.from(headerSet);
    const lines = [["row_number", "status", ...columns, "errors"].map(csvEscape).join(",")];
    for (const r of parsedRows) {
      lines.push(
        [
          r.rowNumber,
          r.status,
          ...columns.map((c) => r.data[c] ?? ""),
          Object.entries(r.errors)
            .map(([field, message]) => `${field}: ${message}`)
            .join("; "),
        ]
          .map(csvEscape)
          .join(","),
      );
    }
    const csv = `\uFEFF${lines.join("\r\n")}\r\n`;
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="import-${row.id}-issues.csv"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
