import type { NextRequest } from "next/server";
import { getLatestDesign, requireOwnedEvent } from "@/lib/access";
import { requireRequestUser } from "@/lib/auth";
import { getDb, logActivity } from "@/lib/db";
import { errorResponse, HttpError, ok, optionalString, readJson, requireString } from "@/lib/http";
import { getWhatsAppAccount, MAX_LOGS_PER_CAMPAIGN } from "@/lib/whatsapp";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const campaigns = getDb()
      .prepare(
        `SELECT c.*,
          (SELECT COUNT(*) FROM message_logs l WHERE l.campaign_id = c.id) AS total_logs,
          (SELECT COUNT(*) FROM message_logs l WHERE l.campaign_id = c.id AND l.status IN ('sent','delivered','read')) AS sent_logs,
          (SELECT COUNT(*) FROM message_logs l WHERE l.campaign_id = c.id AND l.status IN ('delivered','read')) AS delivered_logs,
          (SELECT COUNT(*) FROM message_logs l WHERE l.campaign_id = c.id AND l.status = 'read') AS read_logs,
          (SELECT COUNT(*) FROM message_logs l WHERE l.campaign_id = c.id AND l.status IN ('failed','undeliverable')) AS failed_logs,
          (SELECT COUNT(*) FROM message_logs l WHERE l.campaign_id = c.id AND l.status = 'cancelled') AS cancelled_logs,
          (SELECT COUNT(*) FROM message_logs l WHERE l.campaign_id = c.id AND l.status IN ('draft','queued','submitted')) AS pending_logs
         FROM message_campaigns c WHERE c.event_id = ? ORDER BY c.id DESC`,
      )
      .all(event.id);
    return ok({ campaigns });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const body = await readJson<Record<string, unknown>>(request);
    const name = requireString(body.name, "name", { min: 2, max: 120 });
    const account = getWhatsAppAccount(user.id);
    if (!account || account.status !== "connected") {
      throw new HttpError(409, "Connect WhatsApp first (Mock mode is available) before creating a campaign.");
    }
    const templateName = optionalString(body.template_name, 120) ?? "maroprasang_invitation_v1";
    const language = ["en", "gu", "hi"].includes(String(body.language)) ? String(body.language) : "auto";
    const design = getLatestDesign(event.id);
    if (!design) throw new HttpError(409, "Create a design before creating a campaign.");

    const db = getDb();
    const allGuests = db
      .prepare(
        `SELECT g.id, g.name, g.phone_e164, g.whatsapp_opt_in,
           (SELECT i.id FROM invitations i WHERE i.guest_id = g.id AND i.design_id = ? AND i.status = 'generated' AND i.current_version_number > 0 ORDER BY i.id DESC LIMIT 1) AS invitation_id
         FROM guests g WHERE g.event_id = ? ORDER BY g.id`,
      )
      .all(design.id, event.id) as Array<{ id: number; name: string; phone_e164: string | null; whatsapp_opt_in: number; invitation_id: number | null }>;

    const wantedIds = Array.isArray(body.guest_ids) ? new Set(body.guest_ids.map(Number)) : null;
    const scoped = wantedIds ? allGuests.filter((g) => wantedIds.has(Number(g.id))) : allGuests;
    const eligible = scoped.filter((g) => Number(g.whatsapp_opt_in) === 1 && g.phone_e164 && g.invitation_id);
    const skippedNoOptIn = scoped.filter((g) => Number(g.whatsapp_opt_in) !== 1).length;
    const skippedNoCard = scoped.filter((g) => Number(g.whatsapp_opt_in) === 1 && g.phone_e164 && !g.invitation_id).length;
    if (!eligible.length) {
      throw new HttpError(422, "No eligible guests. A guest needs a generated card, a valid phone number and recorded WhatsApp opt-in. Opt-in is never inferred from a phone number.", {
        eligible: ["No guests meet the opt-in + generated card requirements."],
      });
    }
    if (eligible.length > MAX_LOGS_PER_CAMPAIGN) {
      throw new HttpError(422, `A campaign can include at most ${MAX_LOGS_PER_CAMPAIGN} messages.`);
    }

    const ts = nowIso();
    let campaignId = 0;
    db.exec("BEGIN");
    try {
      campaignId = Number(
        db
          .prepare(
            "INSERT INTO message_campaigns (event_id, created_by, name, channel, status, template_name, template_language, created_at, updated_at) VALUES (?, ?, ?, 'whatsapp_business', 'draft', ?, ?, ?, ?)",
          )
          .run(event.id, user.id, name, templateName, language, ts, ts).lastInsertRowid,
      );
      const insertLog = db.prepare(
        "INSERT INTO message_logs (campaign_id, invitation_id, guest_id, provider, status, created_at, updated_at) VALUES (?, ?, ?, ?, 'draft', ?, ?)",
      );
      for (const g of eligible) {
        insertLog.run(campaignId, g.invitation_id, g.id, account.mode === "cloud_api" ? "cloud_api" : "mock", ts, ts);
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    logActivity({ actorUserId: user.id, eventId: event.id, action: "campaign_created", entityType: "message_campaign", entityId: campaignId, metadata: { eligible: eligible.length, skippedNoOptIn, skippedNoCard } });
    return ok(
      {
        campaignId,
        eligible: eligible.length,
        skippedNoOptIn,
        skippedNoCard,
        mode: account.mode,
        note: "Campaign is a draft. Only guests with recorded WhatsApp opt-in and a generated card were included.",
      },
      {},
      201,
    );
  } catch (error) {
    return errorResponse(error);
  }
}
