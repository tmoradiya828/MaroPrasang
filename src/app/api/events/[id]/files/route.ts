import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { NextRequest } from "next/server";
import sharp from "sharp";
import { requireOwnedEvent } from "@/lib/access";
import { requireRequestUser } from "@/lib/auth";
import { randomToken } from "@/lib/crypto";
import { getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok } from "@/lib/http";
import { nowIso, safeFileName } from "@/lib/utils";

export const runtime = "nodejs";

const MAX_BYTES = 12 * 1024 * 1024;

function countPdfPages(buffer: Buffer): number {
  const text = buffer.toString("latin1");
  const matches = text.match(/\/Type\s*\/Page\b/g);
  return Math.max(1, matches?.length ?? 1);
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const rows = getDb()
      .prepare(
        "SELECT id, original_name, mime_type, size_bytes, page_count, processing_status, kind, created_at FROM event_files WHERE event_id = ? ORDER BY id DESC",
      )
      .all(event.id) as Array<Record<string, unknown>>;
    return ok({
      files: rows.map((row) => ({
        id: Number(row.id),
        name: String(row.original_name),
        mimeType: String(row.mime_type),
        sizeBytes: Number(row.size_bytes),
        pageCount: row.page_count != null ? Number(row.page_count) : null,
        kind: String(row.kind),
        processingStatus: String(row.processing_status),
        createdAt: String(row.created_at),
        previewUrl: `/api/files/${row.id}`,
        downloadUrl: `/api/files/${row.id}?download=1`,
      })),
    });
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
    if (!(file instanceof File)) throw new HttpError(422, "Choose a PDF, JPG or PNG file to upload.");
    if (file.size === 0) throw new HttpError(422, "The uploaded file is empty.");
    if (file.size > MAX_BYTES) throw new HttpError(422, "Uploads must be 12 MB or smaller.");

    const buffer = Buffer.from(await file.arrayBuffer());
    const declared = (file.type || "").toLowerCase();
    const ext = file.name.toLowerCase().split(".").pop() ?? "";
    let mime = "";
    let pageCount: number | null = null;
    let kind = "upload";

    const isPdf = buffer.subarray(0, 5).toString("latin1") === "%PDF-";
    const isPng = buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const isJpg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;

    if (isPdf && (ext === "pdf" || declared === "application/pdf" || declared === "")) {
      mime = "application/pdf";
      pageCount = countPdfPages(buffer);
      if (pageCount > 40) throw new HttpError(422, "PDFs with more than 40 pages are not supported.");
      kind = "existing_card";
    } else if ((isPng || isJpg) && (declared.startsWith("image/") || ["png", "jpg", "jpeg"].includes(ext))) {
      mime = isPng ? "image/png" : "image/jpeg";
      try {
        const meta = await sharp(buffer).metadata();
        if (!meta.width || !meta.height || meta.width > 10000 || meta.height > 10000) throw new Error("dimensions");
      } catch {
        throw new HttpError(422, "The uploaded image could not be read or is too large.");
      }
      kind = "existing_card";
    } else {
      throw new HttpError(422, "Only PDF, JPG and PNG files are accepted. The file content must match its extension.");
    }

    const storedExt = mime === "application/pdf" ? "pdf" : mime === "image/png" ? "png" : "jpg";
    const relative = path.join("data", "uploads", "files", `${randomToken(10)}-${safeFileName(file.name).replace(/\.[^.]+$/, "")}.${storedExt}`);
    const absolute = path.join(process.cwd(), relative);
    mkdirSync(path.dirname(absolute), { recursive: true });
    writeFileSync(absolute, buffer);

    const fileId = Number(
      getDb()
        .prepare(
          "INSERT INTO event_files (event_id, uploaded_by, original_path, original_name, mime_type, size_bytes, page_count, processing_status, kind, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'ready', ?, ?)",
        )
        .run(event.id, user.id, relative, file.name.slice(0, 180), mime, buffer.length, pageCount, kind, nowIso()).lastInsertRowid,
    );
    logActivity({ actorUserId: user.id, eventId: event.id, action: "file_uploaded", entityType: "event_file", entityId: fileId, metadata: { mime, pageCount } });
    return ok(
      {
        file: {
          id: fileId,
          name: file.name,
          mimeType: mime,
          sizeBytes: buffer.length,
          pageCount,
          previewUrl: `/api/files/${fileId}`,
          downloadUrl: `/api/files/${fileId}?download=1`,
          note: mime === "application/pdf" ? "Original PDF preserved. Flattened or scanned PDFs may not be fully editable and can be shared or downloaded as-is." : "Original image preserved and ready to share.",
        },
      },
      {},
      201,
    );
  } catch (error) {
    return errorResponse(error);
  }
}
