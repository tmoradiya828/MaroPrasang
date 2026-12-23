import type { NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { errorResponse, ok, optionalString, readJson } from "@/lib/http";
import { connectWhatsApp, listAccountTemplates } from "@/lib/whatsapp";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const user = requireRequestUser(request);
    const body = await readJson<{ mode?: string; display_phone?: string; business_name?: string }>(request).catch(() => ({} as Record<string, string>));
    const account = connectWhatsApp({
      userId: user.id,
      mode: body.mode === "cloud_api" ? "cloud_api" : "mock",
      displayPhone: optionalString(body.display_phone, 40),
      businessName: optionalString(body.business_name, 140),
    });
    return ok({
      account: {
        id: account.id,
        status: account.status,
        mode: account.mode,
        displayPhone: account.display_phone,
        businessName: account.business_name,
        connectedAt: account.connected_at,
      },
      templates: listAccountTemplates(account.id),
      note: account.mode === "mock" ? "Connected in Mock mode. Message statuses are simulated and clearly labelled; nothing is sent to WhatsApp." : "Connected to the official WhatsApp Cloud API.",
    });
  } catch (error) {
    return errorResponse(error);
  }
}
