import type { NextRequest } from "next/server";
import { clearSessionCookie, revokeRequestSession } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    revokeRequestSession(request);
    const response = ok({ loggedOut: true });
    clearSessionCookie(response);
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
