import { randomToken } from "./crypto";
import { getDb, logActivity } from "./db";
import { HttpError } from "./http";
import { ensureRsvpToken, rsvpTokenFor, rsvpUrlFor } from "./invitations";
import { nowIso, parseJson } from "./utils";

/**
 * WhatsApp adapter boundary.
 *
 * - WhatsAppProvider is the only way messages leave the system.
 * - MockWhatsAppProvider simulates an official Business Platform provider so the MVP can be exercised
 *   without credentials. Every status it produces is simulation only and is labelled as such.
 * - CloudApiProvider talks to the official Meta WhatsApp Cloud API and is used only when credentials
 *   are configured AND the account is connected in "cloud_api" mode.
 *
 * There is deliberately no WhatsApp Web automation, no QR session, and no unofficial library here.
 */

export type WhatsAppTemplate = { name: string; language: string; category: string; approvalStatus: string; bodyPreview: string };

export type SendTemplateInput = {
  to: string;
  templateName: string;
  language: string;
  bodyParams: string[];
};

export type SendTemplateResult = { providerMessageId: string; raw?: unknown };

export type WhatsAppAccount = {
  id: number;
  user_id: number;
  business_account_id: string | null;
  phone_number_id: string | null;
  display_phone: string | null;
  business_name: string | null;
  status: "disconnected" | "pending" | "connected" | "error";
  mode: "mock" | "cloud_api";
  connected_at: string | null;
  created_at: string;
  updated_at: string;
};

export interface WhatsAppProvider {
  readonly provider: "mock" | "cloud_api";
  readonly simulated: boolean;
  sendTemplate(input: SendTemplateInput): Promise<SendTemplateResult>;
}

export const WHATSAPP_TEMPLATES: WhatsAppTemplate[] = [
  {
    name: "maroprasang_invitation_v1",
    language: "en",
    category: "UTILITY",
    approvalStatus: "approved",
    bodyPreview: "Hello {{1}}, you are invited to {{2}} on {{3}} at {{4}}. Kindly RSVP: {{5}}",
  },
  {
    name: "maroprasang_invitation_v1",
    language: "gu",
    category: "UTILITY",
    approvalStatus: "approved",
    bodyPreview: "નમસ્તે {{1}}, આપને {{2}} માં આમંત્રિત કરીએ છીએ. તારીખ {{3}}, સ્થળ {{4}}. હાજરી જણાવો: {{5}}",
  },
  {
    name: "maroprasang_invitation_v1",
    language: "hi",
    category: "UTILITY",
    approvalStatus: "approved",
    bodyPreview: "नमस्ते {{1}}, आपको {{2}} में आमंत्रित किया गया है। दिनांक {{3}}, स्थान {{4}}। कृपया उपस्थिति दर्ज करें: {{5}}",
  },
  {
    name: "maroprasang_reminder_v1",
    language: "en",
    category: "UTILITY",
    approvalStatus: "approved",
    bodyPreview: "Reminder: {{1}} is on {{2}} at {{4}}. Please confirm your RSVP: {{5}}",
  },
];

const MAX_LOGS_PER_CAMPAIGN = 1000;

export function cloudApiConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

export function getWhatsAppAccount(userId: number): WhatsAppAccount | null {
  const row = getDb().prepare("SELECT * FROM whatsapp_accounts WHERE user_id = ? ORDER BY id DESC LIMIT 1").get(userId) as WhatsAppAccount | undefined;
  return row ?? null;
}

export function ensureDefaultTemplates(accountId: number): void {
  const db = getDb();
  const existing = db.prepare("SELECT COUNT(*) AS n FROM whatsapp_templates WHERE whatsapp_account_id = ?").get(accountId) as { n: number };
  if (Number(existing.n) > 0) return;
  const insert = db.prepare(
    "INSERT INTO whatsapp_templates (whatsapp_account_id, provider_template_id, name, language, category, approval_status, components_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  );
  for (const t of WHATSAPP_TEMPLATES) {
    insert.run(accountId, `tpl_${t.name}_${t.language}`, t.name, t.language, t.category, t.approvalStatus, JSON.stringify({ body: t.bodyPreview }), nowIso());
  }
}

export function connectWhatsApp(input: { userId: number; mode?: string; displayPhone?: string | null; businessName?: string | null }): WhatsAppAccount {
  const db = getDb();
  const ts = nowIso();
  let mode: "mock" | "cloud_api" = "mock";
  let status: WhatsAppAccount["status"] = "connected";
  let businessAccountId: string | null = null;
  let phoneNumberId: string | null = null;
  let displayPhone = input.displayPhone ?? null;
  let businessName = input.businessName ?? null;

  if (input.mode === "cloud_api") {
    if (!cloudApiConfigured()) {
      throw new HttpError(
        422,
        "Official WhatsApp Cloud API is not configured on this server. Add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID to the environment, or connect in Mock mode to explore the campaign flow.",
      );
    }
    mode = "cloud_api";
    phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID ?? null;
    businessAccountId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID ?? null;
    displayPhone = displayPhone ?? process.env.WHATSAPP_DISPLAY_PHONE ?? null;
    businessName = businessName ?? "Connected WhatsApp Business account";
  }

  const existing = getWhatsAppAccount(input.userId);
  let accountId: number;
  if (existing) {
    accountId = existing.id;
    db.prepare(
      "UPDATE whatsapp_accounts SET business_account_id = ?, phone_number_id = ?, display_phone = ?, business_name = ?, status = ?, mode = ?, connected_at = ?, updated_at = ? WHERE id = ?",
    ).run(businessAccountId ?? existing.business_account_id, phoneNumberId ?? existing.phone_number_id, displayPhone ?? existing.display_phone, businessName ?? existing.business_name, status, mode, ts, ts, accountId);
  } else {
    accountId = Number(
      db
        .prepare(
          "INSERT INTO whatsapp_accounts (user_id, business_account_id, phone_number_id, display_phone, business_name, status, mode, connected_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .run(input.userId, businessAccountId, phoneNumberId, displayPhone, businessName, status, mode, ts, ts, ts).lastInsertRowid,
    );
  }
  ensureDefaultTemplates(accountId);
  logActivity({ actorUserId: input.userId, action: "whatsapp_connected", entityType: "whatsapp_account", entityId: accountId, metadata: { mode } });
  return getWhatsAppAccount(input.userId)!;
}

export function disconnectWhatsApp(userId: number): void {
  const account = getWhatsAppAccount(userId);
  if (!account) return;
  getDb().prepare("UPDATE whatsapp_accounts SET status = 'disconnected', updated_at = ? WHERE id = ?").run(nowIso(), account.id);
  logActivity({ actorUserId: userId, action: "whatsapp_disconnected", entityType: "whatsapp_account", entityId: account.id });
}

export function listAccountTemplates(accountId: number): WhatsAppTemplate[] {
  const rows = getDb().prepare("SELECT name, language, category, approval_status, components_json FROM whatsapp_templates WHERE whatsapp_account_id = ? ORDER BY id").all(accountId) as Array<{
    name: string;
    language: string;
    category: string;
    approval_status: string;
    components_json: string | null;
  }>;
  return rows.map((row) => ({
    name: row.name,
    language: row.language,
    category: row.category,
    approvalStatus: row.approval_status,
    bodyPreview: parseJson<{ body?: string }>(row.components_json, {}).body ?? "",
  }));
}

// ---------------------------------------------------------------------------
// Mock provider (simulation only)
// ---------------------------------------------------------------------------

const MOCK_STATUS_FLOW: Array<{ status: "sent" | "delivered" | "read"; delayMs: number }> = [
  { status: "sent", delayMs: 1600 },
  { status: "delivered", delayMs: 3600 },
  { status: "read", delayMs: 6200 },
];

export class MockWhatsAppProvider implements WhatsAppProvider {
  readonly provider = "mock" as const;
  readonly simulated = true;

  async sendTemplate(_input: SendTemplateInput): Promise<SendTemplateResult> {
    return { providerMessageId: `mock.wamid.${randomToken(9)}` };
  }
}

export class CloudApiProvider implements WhatsAppProvider {
  readonly provider = "cloud_api" as const;
  readonly simulated = false;

  async sendTemplate(input: SendTemplateInput): Promise<SendTemplateResult> {
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const version = process.env.WHATSAPP_GRAPH_VERSION || "v21.0";
    if (!token || !phoneNumberId) throw new Error("WhatsApp Cloud API credentials are not configured on the server.");
    const response = await fetch(`https://graph.facebook.com/${version}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: input.to.replace(/[^\d]/g, ""),
        type: "template",
        template: {
          name: input.templateName,
          language: { code: input.language },
          components: [{ type: "body", parameters: input.bodyParams.map((text) => ({ type: "text", text })) }],
        },
      }),
    });
    const payload = (await response.json().catch(() => ({}))) as { messages?: Array<{ id?: string }>; error?: { message?: string } };
    if (!response.ok) throw new Error(payload.error?.message || `WhatsApp Cloud API responded with ${response.status}.`);
    const id = payload.messages?.[0]?.id;
    if (!id) throw new Error("WhatsApp Cloud API did not return a message id.");
    return { providerMessageId: id, raw: payload };
  }
}

export function getProviderForAccount(account: WhatsAppAccount): WhatsAppProvider {
  if (account.mode === "cloud_api" && account.status === "connected") return new CloudApiProvider();
  return new MockWhatsAppProvider();
}

// ---------------------------------------------------------------------------
// Message log status handling
// ---------------------------------------------------------------------------

const TERMINAL = new Set(["delivered", "read", "failed", "cancelled", "undeliverable"]);

export function applyMessageStatus(messageLogId: number, status: string, meta: { providerStatus?: string | null; errorCode?: string | null; errorMessage?: string | null } = {}): void {
  const db = getDb();
  const log = db.prepare("SELECT * FROM message_logs WHERE id = ?").get(messageLogId) as { id: number; status: string; status_timestamps_json: string | null; campaign_id: number | null } | undefined;
  if (!log) return;
  const timestamps = parseJson<Record<string, string>>(log.status_timestamps_json, {});
  timestamps[status] = nowIso();
  db.prepare("UPDATE message_logs SET status = ?, provider_status = COALESCE(?, provider_status), error_code = COALESCE(?, error_code), error_message = COALESCE(?, error_message), status_timestamps_json = ?, updated_at = ? WHERE id = ?").run(
    status,
    meta.providerStatus ?? status,
    meta.errorCode ?? null,
    meta.errorMessage ?? null,
    JSON.stringify(timestamps),
    nowIso(),
    log.id,
  );
  if (log.campaign_id) finalizeCampaignIfDone(Number(log.campaign_id));
}

export function finalizeCampaignIfDone(campaignId: number): void {
  const db = getDb();
  const campaign = db.prepare("SELECT * FROM message_campaigns WHERE id = ?").get(campaignId) as { id: number; status: string } | undefined;
  if (!campaign || campaign.status !== "running") return;
  const logs = db.prepare("SELECT status FROM message_logs WHERE campaign_id = ?").all(campaignId) as Array<{ status: string }>;
  const pending = logs.filter((l) => !TERMINAL.has(l.status)).length;
  if (pending === 0) {
    db.prepare("UPDATE message_campaigns SET status = 'completed', completed_at = ?, updated_at = ? WHERE id = ?").run(nowIso(), nowIso(), campaignId);
  }
}

function scheduleMockProgression(messageLogId: number, campaignId: number): void {
  MOCK_STATUS_FLOW.forEach((step) => {
    setTimeout(() => {
      const db = getDb();
      const log = db.prepare("SELECT status FROM message_logs WHERE id = ?").get(messageLogId) as { status: string } | undefined;
      const campaign = db.prepare("SELECT status FROM message_campaigns WHERE id = ?").get(campaignId) as { status: string } | undefined;
      if (!log || !campaign) return;
      if (!["submitted", "sent", "delivered"].includes(log.status)) return;
      if (campaign.status !== "running") return; // paused or cancelled: freeze progression
      applyMessageStatus(messageLogId, step.status, { providerStatus: step.status });
    }, step.delayMs);
  });
}

/** Re-arms the simulated delivery progression for logs that were frozen while a mock campaign was paused. */
export function resumePendingSimulations(campaignId: number): void {
  const rows = getDb().prepare("SELECT id FROM message_logs WHERE campaign_id = ? AND provider = 'mock' AND status IN ('submitted','sent','delivered')").all(campaignId) as Array<{ id: number }>;
  for (const row of rows) scheduleMockProgression(Number(row.id), campaignId);
}

// ---------------------------------------------------------------------------
// Campaign runner
// ---------------------------------------------------------------------------

type CampaignRow = {
  id: number;
  event_id: number;
  created_by: number;
  name: string;
  channel: string;
  status: string;
  template_name: string | null;
  template_language: string | null;
};

function buildBodyParams(templateName: string, guestName: string, event: { title: string; event_date: string; venue_name: string | null }, rsvpUrl: string): string[] {
  const dateText = event.event_date.slice(0, 16).replace("T", " ");
  const venue = event.venue_name || "venue to be announced";
  if (templateName.startsWith("maroprasang_reminder")) return [guestName, event.title, dateText, venue, rsvpUrl];
  return [guestName, event.title, dateText, venue, rsvpUrl];
}

/** Sends (or simulates sending) every dispatchable log of a running campaign. */
export async function dispatchCampaign(campaignId: number): Promise<{ submitted: number; blocked: number; failed: number }> {
  const db = getDb();
  const campaign = db.prepare("SELECT * FROM message_campaigns WHERE id = ?").get(campaignId) as CampaignRow | undefined;
  if (!campaign) throw new HttpError(404, "Campaign not found.");
  const account = getWhatsAppAccount(Number(campaign.created_by));
  if (!account || account.status !== "connected") throw new HttpError(409, "Connect WhatsApp before starting a campaign.");
  const provider = getProviderForAccount(account);
  const event = db.prepare("SELECT * FROM events WHERE id = ?").get(campaign.event_id) as { id: number; title: string; event_date: string; venue_name: string | null } | undefined;
  if (!event) throw new HttpError(404, "Event not found.");

  const logs = db.prepare("SELECT * FROM message_logs WHERE campaign_id = ? AND status IN ('draft','queued') ORDER BY id").all(campaignId) as Array<{ id: number; guest_id: number | null; invitation_id: number | null }>;
  let submitted = 0;
  let blocked = 0;
  let failed = 0;
  for (const log of logs) {
    const stillRunning = (db.prepare("SELECT status FROM message_campaigns WHERE id = ?").get(campaignId) as { status: string } | undefined)?.status;
    if (stillRunning !== "running") break;
    const guest = log.guest_id
      ? (db.prepare("SELECT id, name, phone_e164, whatsapp_opt_in, language FROM guests WHERE id = ?").get(log.guest_id) as { id: number; name: string; phone_e164: string | null; whatsapp_opt_in: number; language: string } | undefined)
      : undefined;
    const invitation = log.invitation_id
      ? (db.prepare("SELECT id, guest_id, current_version_number, status FROM invitations WHERE id = ?").get(log.invitation_id) as { id: number; guest_id: number; current_version_number: number; status: string } | undefined)
      : undefined;
    if (invitation) ensureRsvpToken({ id: invitation.id, guest_id: invitation.guest_id, event_id: campaign.event_id });

    // Re-check eligibility at send time. Opt-in is never inferred.
    if (!guest || !guest.phone_e164 || Number(guest.whatsapp_opt_in) !== 1) {
      applyMessageStatus(log.id, "cancelled", { providerStatus: "blocked_no_opt_in", errorMessage: "Guest has not recorded WhatsApp opt-in or has no phone number." });
      blocked += 1;
      continue;
    }
    if (!invitation || invitation.status !== "generated" || invitation.current_version_number < 1) {
      applyMessageStatus(log.id, "cancelled", { providerStatus: "blocked_no_invitation", errorMessage: "No generated invitation card exists for this guest." });
      blocked += 1;
      continue;
    }
    const rsvpUrl = rsvpUrlFor(rsvpTokenFor(invitation.id, invitation.guest_id));
    try {
      applyMessageStatus(log.id, "queued", { providerStatus: "queued" });
      const result = await provider.sendTemplate({
        to: guest.phone_e164,
        templateName: campaign.template_name || "maroprasang_invitation_v1",
        language: campaign.template_language && campaign.template_language !== "auto" ? campaign.template_language : guest.language || "en",
        bodyParams: buildBodyParams(campaign.template_name || "maroprasang_invitation_v1", guest.name, event, rsvpUrl || "RSVP link in card"),
      });
      db.prepare("UPDATE message_logs SET provider_message_id = ?, provider = ?, updated_at = ? WHERE id = ?").run(result.providerMessageId, provider.provider, nowIso(), log.id);
      applyMessageStatus(log.id, "submitted", { providerStatus: provider.simulated ? "simulated_submitted" : "accepted" });
      submitted += 1;
      if (provider.simulated) scheduleMockProgression(log.id, campaignId);
    } catch (error) {
      applyMessageStatus(log.id, "failed", { providerStatus: "error", errorMessage: error instanceof Error ? error.message : "Provider send failed." });
      failed += 1;
    }
  }
  finalizeCampaignIfDone(campaignId);
  return { submitted, blocked, failed };
}

export function getCampaignOwner(campaignId: number): { campaign: CampaignRow; ownerUserId: number; eventId: number } | null {
  const row = getDb()
    .prepare("SELECT c.*, e.owner_user_id FROM message_campaigns c JOIN events e ON e.id = c.event_id WHERE c.id = ?")
    .get(campaignId) as (CampaignRow & { owner_user_id: number }) | undefined;
  if (!row) return null;
  return { campaign: row, ownerUserId: Number(row.owner_user_id), eventId: Number(row.event_id) };
}

export { MAX_LOGS_PER_CAMPAIGN };
