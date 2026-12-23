import type { NextRequest } from "next/server";
import { listTemplates } from "@/lib/access";
import { errorResponse, HttpError, ok } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const template = listTemplates().find((t) => t.id === Number(id) || t.slug === id);
    if (!template) throw new HttpError(404, "Template not found.");
    return ok({ template });
  } catch (error) {
    return errorResponse(error);
  }
}
