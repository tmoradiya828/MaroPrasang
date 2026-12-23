import type { NextRequest } from "next/server";
import { isAdmin, requireRequestUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { errorResponse, HttpError, ok } from "@/lib/http";
import { getCampaignOwner } from "@/lib/whatsapp";

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const owned = getCampaignOwner(Number(id));
    if (!owned || (owned.ownerUserId !== user.id && !isAdmin(user))) throw new HttpError(404, "Campaign not found.");
    const db = getDb();
    const logs = db
      .prepare(
        `SELECT l.*, g.name AS guest_name, g.phone_e164, g.whatsapp_opt_in
         FROM message_logs l LEFT JOIN guests g ON g.id = l.guest_id
         WHERE l.campaign_id = ? ORDER BY l.id`,
      )
      .all(owned.campaign.id) as Array<Record<string, unknown>>;
    const summary = {
      total: logs.length,
      draft: logs.filter((l) => l.status === "draft").length,
      queued: logs.filter((l) => l.status === "queued").length,
      submitted: logs.filter((l) => l.status === "submitted").length,
      sent: logs.filter((l) => l.status === "sent").length,
      delivered: logs.filter((l) => l.status === "delivered").length,
      read: logs.filter((l) => l.status === "read").length,
      failed: logs.filter((l) => l.status === "failed").length,
      cancelled: logs.filter((l) => l.status === "cancelled").length,
    };
    return ok({ campaign: owned.campaign, logs, summary });
  } catch (error) {
    return errorResponse(error);
  }
}
