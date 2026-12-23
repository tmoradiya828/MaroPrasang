import { NextResponse, type NextRequest } from "next/server";
import { getDb, logActivity } from "@/lib/db";
import { applyMessageStatus } from "@/lib/whatsapp";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

const STATUS_MAP: Record<string, string> = {
  sent: "sent",
  delivered: "delivered",
  read: "read",
  failed: "failed",
  deleted: "cancelled",
};

/** Webhook verification handshake for the official WhatsApp Cloud API. */
export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const mode = params.get("hub.mode");
  const token = params.get("hub.verify_token");
  const challenge = params.get("hub.challenge");
  const expected = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
  if (mode === "subscribe" && expected && token === expected && challenge) {
    return new NextResponse(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

type WebhookStatus = { id?: string; status?: string; timestamp?: string; recipient_id?: string; errors?: Array<{ code?: number; title?: string; message?: string }> };
type WebhookPayload = {
  object?: string;
  entry?: Array<{ id?: string; changes?: Array<{ field?: string; value?: { statuses?: WebhookStatus[]; messages?: Array<{ id?: string; from?: string }>; metadata?: { phone_number_id?: string } } }> }>;
};

/**
 * Receives official Cloud API status callbacks. Delivery status updates are applied only to message logs
 * that were submitted through the Cloud API provider (provider_message_id matches), never to manual shares.
 */
export async function POST(request: NextRequest) {
  try {
    const expected = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
    if (expected) {
      const provided = request.headers.get("x-webhook-token") ?? request.nextUrl.searchParams.get("token");
      if (provided !== expected) return NextResponse.json({ received: false }, { status: 403 });
    }
    const payload = (await request.json().catch(() => ({}))) as WebhookPayload;
    const db = getDb();
    const insertEvent = db.prepare("INSERT OR IGNORE INTO webhook_events (provider, external_event_id, event_type, payload_json, processed_at, status, created_at) VALUES ('whatsapp', ?, ?, ?, ?, 'processed', ?)");
    let applied = 0;

    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value ?? {};
        for (const status of value.statuses ?? []) {
          const mapped = STATUS_MAP[String(status.status ?? "").toLowerCase()];
          const externalId = `${status.id ?? "unknown"}:${status.status ?? "unknown"}:${status.timestamp ?? ""}`;
          insertEvent.run(externalId, `status.${status.status ?? "unknown"}`, JSON.stringify(status), nowIso(), nowIso());
          if (!mapped || !status.id) continue;
          const log = db.prepare("SELECT id FROM message_logs WHERE provider_message_id = ? AND provider = 'cloud_api'").get(status.id) as { id: number } | undefined;
          if (!log) continue;
          const firstError = status.errors?.[0];
          applyMessageStatus(Number(log.id), mapped, {
            providerStatus: status.status ?? mapped,
            errorCode: firstError?.code != null ? String(firstError.code) : null,
            errorMessage: firstError?.message ?? firstError?.title ?? null,
          });
          applied += 1;
        }
        for (const inbound of value.messages ?? []) {
          insertEvent.run(`${inbound.id ?? "unknown"}:inbound`, "message.inbound", JSON.stringify(inbound), nowIso(), nowIso());
        }
      }
    }
    if (applied > 0) logActivity({ action: "whatsapp_webhook_processed", entityType: "webhook", metadata: { applied } });
    return NextResponse.json({ received: true, applied });
  } catch {
    return NextResponse.json({ received: true, applied: 0 });
  }
}
