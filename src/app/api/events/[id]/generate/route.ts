import type { NextRequest } from "next/server";
import { getLatestDesign, requireOwnedDesign, requireOwnedEvent } from "@/lib/access";
import { requireRequestUser } from "@/lib/auth";
import { getCreditBalance, getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok, readJson } from "@/lib/http";
import { ensureInvitation } from "@/lib/invitations";
import { CREDITS_PER_CARD, enqueuePersonalizationJob } from "@/lib/jobs";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const body = await readJson<{ guest_ids?: number[] | "all" | "ungenerated"; regenerate?: boolean; design_id?: number }>(request).catch(() => ({} as Record<string, never>));
    const db = getDb();
    const design = body.design_id ? requireOwnedDesign(user.id, event.id, Number(body.design_id)) : getLatestDesign(event.id);
    if (!design) throw new HttpError(409, "Create or pick a design before generating invitations.");

    let guestIds: number[];
    if (body.guest_ids === undefined || body.guest_ids === "all" || body.guest_ids === "ungenerated") {
      guestIds = (db.prepare("SELECT id FROM guests WHERE event_id = ? ORDER BY id").all(event.id) as Array<{ id: number }>).map((r) => Number(r.id));
    } else if (Array.isArray(body.guest_ids)) {
      const wanted = Array.from(new Set(body.guest_ids.map(Number).filter((n) => Number.isFinite(n))));
      const found = wanted.length
        ? (db.prepare(`SELECT id FROM guests WHERE event_id = ? AND id IN (${wanted.map(() => "?").join(",")})`).all(event.id, ...wanted) as Array<{ id: number }>).map((r) => Number(r.id))
        : [];
      if (found.length !== wanted.length) throw new HttpError(422, "One or more selected guests do not belong to this event.");
      guestIds = found;
    } else {
      throw new HttpError(422, "guest_ids must be an array of guest ids or \"all\".");
    }
    if (!guestIds.length) throw new HttpError(422, "Add guests before generating invitations.");

    const regenerate = body.regenerate === true;
    const invitationIds: number[] = [];
    let skipped = 0;
    for (const guestId of guestIds) {
      const invitation = ensureInvitation(event.id, guestId, design.id, design.version);
      if (!regenerate && invitation.status === "generated" && invitation.current_version_number > 0) {
        skipped += 1;
        continue;
      }
      invitationIds.push(invitation.id);
    }
    if (!invitationIds.length) {
      throw new HttpError(409, "All selected guests already have a generated card for this design version. Choose Regenerate to create fresh versions.");
    }

    const result = enqueuePersonalizationJob({ userId: user.id, eventId: event.id, invitationIds, kind: regenerate ? "regenerate" : "generate" });
    logActivity({
      actorUserId: user.id,
      eventId: event.id,
      action: regenerate ? "invitations_regenerate_queued" : "invitations_generate_queued",
      entityType: "job",
      entityId: result.jobId,
      metadata: { total: result.total, creditsCharged: result.creditsCharged, skipped },
    });
    return ok({ ...result, skipped, skippedNote: skipped ? `${skipped} guest${skipped === 1 ? " already had a generated card and was" : "s already had generated cards and were"} skipped.` : null, creditsPerCard: CREDITS_PER_CARD, balance: getCreditBalance(user.id) }, {}, 202);
  } catch (error) {
    return errorResponse(error);
  }
}
