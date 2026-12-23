import type { NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok, readJson } from "@/lib/http";
import { dispatchCampaign, getCampaignOwner, getWhatsAppAccount, resumePendingSimulations } from "@/lib/whatsapp";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const owned = getCampaignOwner(Number(id));
    if (!owned || owned.ownerUserId !== user.id) throw new HttpError(404, "Campaign not found.");
    const body = await readJson<{ action?: string }>(request);
    const action = String(body.action ?? "");
    const db = getDb();
    const campaignId = owned.campaign.id;
    const ts = nowIso();

    if (action === "start") {
      if (owned.campaign.status !== "draft") throw new HttpError(409, "Only draft campaigns can be started.");
      const account = getWhatsAppAccount(user.id);
      if (!account || account.status !== "connected") throw new HttpError(409, "Connect WhatsApp before starting a campaign.");
      db.prepare("UPDATE message_campaigns SET status = 'running', started_at = ?, updated_at = ? WHERE id = ?").run(ts, ts, campaignId);
      const result = await dispatchCampaign(campaignId);
      logActivity({ actorUserId: user.id, eventId: owned.eventId, action: "campaign_started", entityType: "message_campaign", entityId: campaignId, metadata: { mode: account.mode, ...result } });
      return ok({ status: getCampaignStatus(campaignId), ...result, simulated: account.mode === "mock" });
    }
    if (action === "pause") {
      if (owned.campaign.status !== "running") throw new HttpError(409, "Only running campaigns can be paused.");
      db.prepare("UPDATE message_campaigns SET status = 'paused', updated_at = ? WHERE id = ?").run(ts, campaignId);
      return ok({ status: "paused" });
    }
    if (action === "resume") {
      if (owned.campaign.status !== "paused") throw new HttpError(409, "Only paused campaigns can be resumed.");
      db.prepare("UPDATE message_campaigns SET status = 'running', updated_at = ? WHERE id = ?").run(ts, campaignId);
      resumePendingSimulations(campaignId);
      const result = await dispatchCampaign(campaignId);
      return ok({ status: getCampaignStatus(campaignId), ...result });
    }
    if (action === "cancel") {
      if (!["draft", "running", "paused"].includes(owned.campaign.status)) throw new HttpError(409, "This campaign can no longer be cancelled.");
      db.prepare("UPDATE message_campaigns SET status = 'cancelled', completed_at = ?, updated_at = ? WHERE id = ?").run(ts, ts, campaignId);
      db.prepare("UPDATE message_logs SET status = 'cancelled', provider_status = 'campaign_cancelled', updated_at = ? WHERE campaign_id = ? AND status IN ('draft','queued','submitted')").run(ts, campaignId);
      logActivity({ actorUserId: user.id, eventId: owned.eventId, action: "campaign_cancelled", entityType: "message_campaign", entityId: campaignId });
      return ok({ status: "cancelled" });
    }
    throw new HttpError(422, "action must be start, pause, resume or cancel.");
  } catch (error) {
    return errorResponse(error);
  }
}

function getCampaignStatus(campaignId: number): string {
  const row = getDb().prepare("SELECT status FROM message_campaigns WHERE id = ?").get(campaignId) as { status: string } | undefined;
  return row?.status ?? "unknown";
}
