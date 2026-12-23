import type { NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok } from "@/lib/http";
import { requireOwnedInvitation } from "@/lib/invitations";
import { enqueuePersonalizationJob } from "@/lib/jobs";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const invitation = requireOwnedInvitation(user.id, Number(id));
    const event = getDb().prepare("SELECT owner_user_id FROM events WHERE id = ?").get(invitation.event_id) as { owner_user_id: number } | undefined;
    if (!event || Number(event.owner_user_id) !== user.id) throw new HttpError(404, "Invitation not found.");
    const result = enqueuePersonalizationJob({ userId: user.id, eventId: invitation.event_id, invitationIds: [invitation.id], kind: "regenerate" });
    logActivity({ actorUserId: user.id, eventId: invitation.event_id, action: "invitation_regenerate_queued", entityType: "invitation", entityId: invitation.id, metadata: { jobId: result.jobId } });
    return ok({ ...result }, {}, 202);
  } catch (error) {
    return errorResponse(error);
  }
}
