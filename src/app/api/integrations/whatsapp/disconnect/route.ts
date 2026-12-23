import type { NextRequest } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/http";
import { disconnectWhatsApp } from "@/lib/whatsapp";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const user = requireRequestUser(request);
    disconnectWhatsApp(user.id);
    return ok({ disconnected: true });
  } catch (error) {
    return errorResponse(error);
  }
}
