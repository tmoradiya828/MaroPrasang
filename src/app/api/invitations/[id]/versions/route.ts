import type { NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { errorResponse, ok } from "@/lib/http";
import { requireOwnedInvitation } from "@/lib/invitations";

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const invitation = requireOwnedInvitation(user.id, Number(id));
    const versions = getDb()
      .prepare("SELECT id, invitation_id, version_number, status, error, checksum, created_at FROM invitation_versions WHERE invitation_id = ? ORDER BY version_number DESC")
      .all(invitation.id);
    return ok({ invitationId: invitation.id, currentVersionNumber: invitation.current_version_number, versions });
  } catch (error) {
    return errorResponse(error);
  }
}
