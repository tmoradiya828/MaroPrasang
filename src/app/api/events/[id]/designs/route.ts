import type { NextRequest } from "next/server";
import { requireOwnedEvent } from "@/lib/access";
import { requireRequestUser } from "@/lib/auth";
import { addCredits, getCreditBalance, getDb, logActivity } from "@/lib/db";
import { cloneDesign, normalizeDesign, parseDesign } from "@/lib/design";
import { errorResponse, HttpError, ok, optionalString, readJson } from "@/lib/http";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const event = requireOwnedEvent(user.id, Number(id));
    const body = await readJson<Record<string, unknown>>(request);
    const db = getDb();
    let template: { id: number; version: number; name: string; design_json: string; is_premium: number } | undefined;
    if (body.template_id !== undefined) {
      template = db.prepare("SELECT id, version, name, design_json, is_premium FROM templates WHERE id = ? AND status = 'published'").get(Number(body.template_id)) as typeof template;
    } else if (body.template_slug) {
      template = db.prepare("SELECT id, version, name, design_json, is_premium FROM templates WHERE slug = ? AND status = 'published'").get(String(body.template_slug)) as typeof template;
    }
    if (!template) throw new HttpError(404, "Template not found.");

    if (template.is_premium) {
      if (getCreditBalance(user.id) < 5) throw new HttpError(402, "You need 5 credits to use a premium template.");
      addCredits({ userId: user.id, eventId: event.id, quantity: -5, type: "debit", description: `Premium template: ${template.name}`, referenceType: "template", referenceId: String(template.id) });
    }
    const design = normalizeDesign(cloneDesign(parseDesign(template.design_json)));
    const ts = nowIso();
    const designId = Number(
      db
        .prepare(
          "INSERT INTO event_designs (event_id, template_id, template_version, name, design_json, version, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, 'draft', ?, ?)",
        )
        .run(event.id, template.id, template.version, optionalString(body.name, 120) ?? `${template.name} — Master`, JSON.stringify(design), ts, ts).lastInsertRowid,
    );
    logActivity({ actorUserId: user.id, eventId: event.id, action: "design_created_from_template", entityType: "event_design", entityId: designId, metadata: { template: template.name } });
    return ok({ designId, design, version: 1 }, {}, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
