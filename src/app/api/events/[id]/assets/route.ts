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

const ALLOWED = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
]);

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new HttpError(422, "Choose an image file to upload.");
    if (file.size === 0 || file.size > 6 * 1024 * 1024) throw new HttpError(422, "Image must be smaller than 6 MB.");
    const ext = ALLOWED.get(file.type);
    if (!ext) throw new HttpError(422, "Upload a PNG, JPG or WebP image.");

    const buffer = Buffer.from(await file.arrayBuffer());
    let meta;
    try {
      meta = await sharp(buffer).metadata();
    } catch {
      throw new HttpError(422, "The uploaded file is not a readable image.");
    }
    if (!meta.width || !meta.height || !["png", "jpeg", "webp"].includes(meta.format ?? "")) {
      throw new HttpError(422, "The uploaded image format is not supported.");
    }
    if (meta.width > 8000 || meta.height > 8000) throw new HttpError(422, "Image dimensions are too large (maximum 8000 px).");

    const dir = path.join(process.cwd(), "data", "uploads", "assets");
    mkdirSync(dir, { recursive: true });
    const relative = path.join("data", "uploads", "assets", `${randomToken(10)}-${safeFileName(file.name)}`);
    writeFileSync(path.join(process.cwd(), relative), buffer);

    const assetId = Number(
      getDb()
        .prepare("INSERT INTO design_assets (owner_user_id, event_id, file_path, mime_type, original_name, size_bytes, metadata_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .run(user.id, event.id, relative, file.type, file.name.slice(0, 180), buffer.length, JSON.stringify({ width: meta.width, height: meta.height, format: meta.format }), nowIso())
        .lastInsertRowid,
    );
    logActivity({ actorUserId: user.id, eventId: event.id, action: "design_asset_uploaded", entityType: "design_asset", entityId: assetId });
    return ok({ asset: { id: assetId, src: `/api/assets/${assetId}`, width: meta.width, height: meta.height, name: file.name } }, {}, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
