import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { errorResponse, HttpError } from "@/lib/http";
import { requireOwnedInvitation, type InvitationVersionRow } from "@/lib/invitations";
import { safeFileName } from "@/lib/utils";

export const runtime = "nodejs";

const FORMATS = {
  png: { column: "png_path", mime: "image/png", ext: "png" },
  jpg: { column: "jpg_path", mime: "image/jpeg", ext: "jpg" },
  pdf: { column: "pdf_path", mime: "application/pdf", ext: "pdf" },
} as const;

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const invitation = requireOwnedInvitation(user.id, Number(id));
    const format = (request.nextUrl.searchParams.get("format") ?? "png").toLowerCase();
    if (!(format in FORMATS)) throw new HttpError(422, "format must be png, jpg or pdf.");
    const spec = FORMATS[format as keyof typeof FORMATS];
    const versionParam = request.nextUrl.searchParams.get("version");
    const db = getDb();
    const version = (
      versionParam
        ? db.prepare("SELECT * FROM invitation_versions WHERE invitation_id = ? AND version_number = ?").get(invitation.id, Number(versionParam))
        : db.prepare("SELECT * FROM invitation_versions WHERE invitation_id = ? ORDER BY version_number DESC LIMIT 1").get(invitation.id)
    ) as InvitationVersionRow | undefined;
    if (!version || version.status !== "ready") throw new HttpError(404, "Generate the card before downloading it.");
    const relative = version[spec.column];
    if (!relative) throw new HttpError(404, "That format is not available for this version.");
    const absolute = path.isAbsolute(relative) ? relative : path.join(/*turbopackIgnore: true*/ process.cwd(), relative);
    if (!existsSync(absolute)) throw new HttpError(404, "The generated file is missing. Regenerate the card.");

    const guest = db.prepare("SELECT name FROM guests WHERE id = ?").get(invitation.guest_id) as { name: string } | undefined;
    const filename = `invitation-${safeFileName(guest?.name ?? `guest-${invitation.guest_id}`)}-v${version.version_number}.${spec.ext}`;
    const inline = request.nextUrl.searchParams.get("inline") === "1";
    return new NextResponse(new Uint8Array(readFileSync(absolute)), {
      headers: {
        "Content-Type": spec.mime,
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
