import type { NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { errorResponse, ok } from "@/lib/http";
import { ensureRsvpToken, latestVersion, requireOwnedInvitation } from "@/lib/invitations";

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const invitation = requireOwnedInvitation(user.id, Number(id));
    const db = getDb();
    const guest = db.prepare("SELECT * FROM guests WHERE id = ?").get(invitation.guest_id);
    const event = db.prepare("SELECT * FROM events WHERE id = ?").get(invitation.event_id);
    const versions = db
      .prepare("SELECT id, version_number, status, error, checksum, created_at FROM invitation_versions WHERE invitation_id = ? ORDER BY version_number DESC")
      .all(invitation.id);
    const shares = db.prepare("SELECT * FROM share_events WHERE invitation_id = ? ORDER BY id DESC LIMIT 20").all(invitation.id);
    const latest = latestVersion(invitation.id);
    const rsvp = invitation.status === "generated" ? ensureRsvpToken(invitation) : null;
    return ok({ invitation, guest, event, versions, shares, latest, rsvpUrl: rsvp?.url ?? null });
  } catch (error) {
    return errorResponse(error);
  }
}
