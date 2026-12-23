import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { errorResponse, HttpError } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const row = getDb()
      .prepare(
        `SELECT a.* FROM design_assets a
         LEFT JOIN events e ON e.id = a.event_id
         WHERE a.id = ? AND (a.owner_user_id = ? OR e.owner_user_id = ?)`,
      )
      .get(Number(id), user.id, user.id) as { file_path: string; mime_type: string } | undefined;
    if (!row) throw new HttpError(404, "Asset not found.");
    const absolute = path.isAbsolute(row.file_path) ? row.file_path : path.join(/*turbopackIgnore: true*/ process.cwd(), row.file_path);
    if (!existsSync(absolute)) throw new HttpError(404, "Asset file is missing.");
    return new NextResponse(new Uint8Array(readFileSync(absolute)), {
      headers: {
        "Content-Type": row.mime_type,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
