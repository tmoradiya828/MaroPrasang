import type { NextRequest } from "next/server";
import { designFromRow, getLatestDesign, requireOwnedEvent } from "@/lib/access";
import { AI_MODEL, AI_PROVIDER, generateDesignConcept } from "@/lib/ai";
import { requireRequestUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { blankDesign, normalizeDesign, parseDesign } from "@/lib/design";
import { errorResponse, HttpError, ok, readJson, requireString } from "@/lib/http";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

/** Local design concept generator: restyles a base layout with a curated palette + font pairing. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const body = await readJson<{ brief?: string; base_design?: unknown }>(request);
    const brief = requireString(body.brief, "brief", { min: 3, max: 600 });
    let base;
    if (body.base_design && typeof body.base_design === "object") {
      try {
        base = normalizeDesign(body.base_design);
      } catch (error) {
        throw new HttpError(422, error instanceof Error ? error.message : "Base design is invalid.");
      }
    } else {
      const design = getLatestDesign(event.id);
      if (design) base = designFromRow(design);
      else {
        const template = getDb().prepare("SELECT design_json FROM templates WHERE status = 'published' ORDER BY id LIMIT 1").get() as { design_json: string } | undefined;
        base = template ? parseDesign(template.design_json) : blankDesign();
      }
    }
    const concept = generateDesignConcept({ brief, base });
    getDb()
      .prepare("INSERT INTO ai_generations (user_id, event_id, kind, provider, model, prompt, status, output_json, cost_metadata_json, created_at, completed_at) VALUES (?, ?, 'design', ?, ?, ?, 'completed', ?, ?, ?, ?)")
      .run(user.id, event.id, AI_PROVIDER, AI_MODEL, brief, JSON.stringify({ palette: concept.palette.key, notes: concept.notes }), JSON.stringify({ credits: 0 }), nowIso(), nowIso());
    return ok({
      concept: { design: concept.design, palette: { key: concept.palette.key, label: concept.palette.label, accent: concept.palette.accent }, notes: concept.notes },
      provider: AI_PROVIDER,
      model: AI_MODEL,
      simulated: true,
      note: "Restyled locally from curated palettes and font pairings (no external AI provider). Review before saving.",
    });
  } catch (error) {
    return errorResponse(error);
  }
}
