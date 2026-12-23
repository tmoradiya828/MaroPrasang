import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok } from "@/lib/http";
import { safeFileName } from "@/lib/utils";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

function ownedFile(userId: number, fileId: number) {
  return getDb()
    .prepare(
      `SELECT f.* FROM event_files f JOIN events e ON e.id = f.event_id WHERE f.id = ? AND e.owner_user_id = ?`,
    )
    .get(fileId, userId) as
    | { id: number; event_id: number; original_path: string; original_name: string; mime_type: string; page_count: number | null; size_bytes: number; kind: string; created_at: string }
    | undefined;
}

export async function GET(request: NextRequest, { params }: Ctx) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const row = ownedFile(user.id, Number(id));
    if (!row) throw new HttpError(404, "File not found.");
    const absolute = path.isAbsolute(row.original_path) ? row.original_path : path.join(/*turbopackIgnore: true*/ process.cwd(), row.original_path);
    if (!existsSync(absolute)) throw new HttpError(404, "The stored file is missing.");
    const download = request.nextUrl.searchParams.get("download") === "1";
    const fallbackName = safeFileName(row.original_name);
    return new NextResponse(new Uint8Array(readFileSync(absolute)), {
      headers: {
        "Content-Type": row.mime_type,
        "Content-Length": String(row.size_bytes),
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${fallbackName}"; filename*=UTF-8''${encodeURIComponent(row.original_name)}`,
        "Cache-Control": "private, max-age=600",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "sandbox",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const row = ownedFile(user.id, Number(id));
    if (!row) throw new HttpError(404, "File not found.");
    getDb().prepare("DELETE FROM event_files WHERE id = ?").run(row.id);
    logActivity({ actorUserId: user.id, eventId: row.event_id, action: "file_removed", entityType: "event_file", entityId: row.id });
    return ok({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}
