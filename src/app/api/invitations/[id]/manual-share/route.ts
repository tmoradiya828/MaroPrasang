import type { NextRequest } from "next/server";
import type { EventRow, GuestRow } from "@/lib/access";
import { requireRequestUser } from "@/lib/auth";
import { getDb, logActivity } from "@/lib/db";
import { formatEventDate, formatEventTime } from "@/lib/design";
import { errorResponse, HttpError, ok, readJson } from "@/lib/http";
import {
  buildShareMessage,
  ensureRsvpToken,
  latestVersion,
  requireOwnedInvitation,
  whatsappManualUrl,
} from "@/lib/invitations";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

const NEXT_STATUS: Record<string, string[]> = {
  prepared: ["prepared", "share_opened", "user_marked_sent", "download_only"],
  share_opened: ["share_opened", "user_marked_sent", "download_only"],
  user_marked_sent: ["user_marked_sent", "share_opened"],
  download_only: ["download_only", "share_opened", "user_marked_sent"],
};

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const invitation = requireOwnedInvitation(user.id, Number(id));
    const body = await readJson<{ action?: string; version?: number; kind?: string }>(request).catch(() => ({} as Record<string, string>));
    const db = getDb();
    const event = db.prepare("SELECT * FROM events WHERE id = ?").get(invitation.event_id) as EventRow | undefined;
    const guest = db.prepare("SELECT * FROM guests WHERE id = ?").get(invitation.guest_id) as GuestRow | undefined;
    if (!event || !guest) throw new HttpError(404, "Invitation data is missing.");

    const version = body.version
      ? (db.prepare("SELECT * FROM invitation_versions WHERE invitation_id = ? AND version_number = ? AND status = 'ready'").get(invitation.id, Number(body.version)) as { id: number; version_number: number } | undefined)
      : latestVersion(invitation.id);
    if (!version) throw new HttpError(409, "Generate the invitation card before preparing a WhatsApp share.");

    const { url: rsvpUrl } = ensureRsvpToken(invitation);
    const message = buildShareMessage({
      guestName: guest.name,
      eventTitle: event.title,
      eventDate: formatEventDate(event.event_date, guest.language),
      eventTime: formatEventTime(event.event_date, guest.language),
      venueName: event.venue_name ?? "",
      hostName: event.host_name ?? "",
      rsvpUrl,
      language: guest.language,
      kind: body.kind === "reminder" ? "reminder" : "invitation",
    });
    const waUrl = whatsappManualUrl(guest.phone_e164, message);
    const action = typeof body.action === "string" && body.action in NEXT_STATUS ? body.action : "prepare";
    const ts = nowIso();

    const existing = db.prepare("SELECT * FROM share_events WHERE invitation_id = ? AND version_id = ? ORDER BY id DESC LIMIT 1").get(invitation.id, version.id) as
      | { id: number; status: string; whatsapp_url: string | null; message: string | null }
      | undefined;

    let shareId: number;
    if (!existing) {
      const initialStatus = action === "prepare" ? "prepared" : action;
      shareId = Number(
        db
          .prepare("INSERT INTO share_events (invitation_id, version_id, channel, status, whatsapp_url, message, created_at, updated_at) VALUES (?, ?, 'whatsapp_manual', ?, ?, ?, ?, ?)")
          .run(invitation.id, version.id, initialStatus, waUrl, message, ts, ts).lastInsertRowid,
      );
    } else {
      const allowed = NEXT_STATUS[existing.status] ?? ["prepared"];
      const nextStatus = action === "prepare" ? existing.status : allowed.includes(action) ? action : existing.status;
      shareId = existing.id;
      db.prepare("UPDATE share_events SET status = ?, whatsapp_url = ?, message = ?, updated_at = ? WHERE id = ?").run(nextStatus, waUrl, message, ts, shareId);
    }
    if (action !== "prepare") {
      logActivity({ actorUserId: user.id, eventId: invitation.event_id, action: `manual_share_${action}`, entityType: "invitation", entityId: invitation.id, metadata: { version: version.version_number } });
    }
    const share = db.prepare("SELECT * FROM share_events WHERE id = ?").get(shareId);
    const guestName = guest.name;
    const guestCount = guest.guest_count;
    return ok({
      share,
      whatsappUrl: waUrl,
      message,
      guestName,
      guestCount,
      versionNumber: version.version_number,
      rsvpUrl,
      note: "Manual sharing: WhatsApp opens with a pre-filled message. Attach the downloaded card in WhatsApp and press send yourself. This is not a provider delivery and MaroPrasang cannot confirm that the message was sent or read.",
    });
  } catch (error) {
    return errorResponse(error);
  }
}
