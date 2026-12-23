import type { NextRequest } from "next/server";
import { requireOwnedEvent } from "@/lib/access";
import { AI_MODEL, AI_PROVIDER, generateWording, type WordingKind, type WordingLanguage, type WordingTone } from "@/lib/ai";
import { requireRequestUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { formatEventDate, formatEventTime, localeFor } from "@/lib/design";
import { errorResponse, ok, readJson } from "@/lib/http";
import { normalizeLanguage } from "@/lib/phone";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

/** Local AI wording assistant. This is a rules-based generator, not an external AI model. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const body = await readJson<{ kind?: string; tone?: string; language?: string }>(request).catch(() => ({} as Record<string, string>));
    const kind = (["invitation", "reminder", "thank_you", "save_the_date"].includes(String(body.kind)) ? body.kind : "invitation") as WordingKind;
    const tone = (["formal", "warm", "playful"].includes(String(body.tone)) ? body.tone : "warm") as WordingTone;
    const language = normalizeLanguage(body.language ?? event.preferred_language, "en") as WordingLanguage;
    const input = {
      kind,
      tone,
      language,
      eventName: event.title,
      eventDate: formatEventDate(event.event_date, language),
      eventTime: formatEventTime(event.event_date, language),
      venueName: event.venue_name ?? "",
      hostName: event.host_name ?? "",
    };
    const suggestions = generateWording(input);
    const db = getDb();
    db.prepare("INSERT INTO ai_generations (user_id, event_id, kind, provider, model, prompt, status, output_json, cost_metadata_json, created_at, completed_at) VALUES (?, ?, 'wording', ?, ?, ?, 'completed', ?, ?, ?, ?)").run(
      user.id,
      event.id,
      AI_PROVIDER,
      AI_MODEL,
      JSON.stringify({ ...input, tones: tone, language, locale: localeFor(language) }),
      JSON.stringify({ suggestions }),
      JSON.stringify({ credits: 0 }),
      nowIso(),
      nowIso(),
    );
    return ok({
      suggestions,
      provider: AI_PROVIDER,
      model: AI_MODEL,
      simulated: true,
      note: "Generated locally from curated phrase banks (no external AI provider). Edit before using.",
    });
  } catch (error) {
    return errorResponse(error);
  }
}
