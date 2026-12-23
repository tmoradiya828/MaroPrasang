import type { NextRequest } from "next/server";
import { listTemplates } from "@/lib/access";
import { errorResponse, ok } from "@/lib/http";

export const runtime = "nodejs";

export function GET(request: NextRequest) {
  try {
    const category = request.nextUrl.searchParams.get("category") ?? undefined;
    const q = request.nextUrl.searchParams.get("q") ?? undefined;
    return ok({ templates: listTemplates({ category, q }) });
  } catch (error) {
    return errorResponse(error);
  }
}
