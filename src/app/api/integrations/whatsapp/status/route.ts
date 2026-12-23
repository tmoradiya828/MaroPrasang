import type { NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/http";
import { cloudApiConfigured, getWhatsAppAccount, listAccountTemplates } from "@/lib/whatsapp";

export const runtime = "nodejs";

export function GET(request: NextRequest) {
  try {
    const user = requireRequestUser(request);
    const account = getWhatsAppAccount(user.id);
    return ok({
      account: account
        ? {
            id: account.id,
            status: account.status,
            mode: account.mode,
            displayPhone: account.display_phone,
            businessName: account.business_name,
            phoneNumberId: account.phone_number_id,
            connectedAt: account.connected_at,
          }
        : null,
      templates: account ? listAccountTemplates(account.id) : [],
      cloudApiConfigured: cloudApiConfigured(),
      note: "Mock mode is a simulation for exploring campaigns. It does not use WhatsApp and cannot deliver messages. Live sending requires the official WhatsApp Cloud API configured on the server.",
    });
  } catch (error) {
    return errorResponse(error);
  }
}
