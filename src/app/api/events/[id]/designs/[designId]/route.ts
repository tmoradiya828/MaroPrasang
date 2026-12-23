import type { NextRequest } from "next/server";
import { designFromRow, requireOwnedDesign } from "@/lib/access";
import { requireRequestUser } from "@/lib/auth";
import { getDb, logActivity } from "@/lib/db";
import { normalizeDesign, validateVariableKeys } from "@/lib/design";
import { errorResponse, HttpError, ok, optionalString, readJson } from "@/lib/http";
import { nowIso } from "@/lib/utils";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string; designId: string }> };

export async function GET(request: NextRequest, { params }: Ctx) {
  try {
    const user = requireRequestUser(request);
    const { id, designId } = await params;
    const row = requireOwnedDesign(user.id, Number(id), Number(designId));
    return ok({ design: { ...row, design: designFromRow(row) } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest, { params }: Ctx) {
  try {
    const user = requireRequestUser(request);
    const { id, designId } = await params;
    const row = requireOwnedDesign(user.id, Number(id), Number(designId));
    const body = await readJson<Record<string, unknown>>(request);
    let design;
    try {
      design = normalizeDesign(body.design);
    } catch (error) {
      throw new HttpError(422, error instanceof Error ? error.message : "Design JSON is invalid.");
    }
    const variableCheck = validateVariableKeys(design);
    if (variableCheck.unknown.length) {
      throw new HttpError(422, `Unknown variable(s): ${variableCheck.unknown.map((k) => `{{${k}}}`).join(", ")}`, {
        design: [`Use only supported variables. Unknown: ${variableCheck.unknown.join(", ")}`],
      });
    }
    const previous = designFromRow(row);
    const changed = JSON.stringify(previous) !== JSON.stringify(design);
    const nextVersion = changed ? row.version + 1 : row.version;
    const status = body.status === "approved" ? "approved" : body.status === "draft" ? "draft" : row.status;
    const name = optionalString(body.name, 120) ?? row.name;
    const db = getDb();
    db.prepare("UPDATE event_designs SET name = ?, design_json = ?, version = ?, status = ?, updated_at = ? WHERE id = ? AND event_id = ?").run(
      name,
      JSON.stringify(design),
      nextVersion,
      status,
      nowIso(),
      row.id,
      row.event_id,
    );
    if (changed) {
      logActivity({ actorUserId: user.id, eventId: row.event_id, action: "design_saved", entityType: "event_design", entityId: row.id, metadata: { version: nextVersion } });
    }
    return ok({ designId: row.id, version: nextVersion, changed, status, design });
  } catch (error) {
    return errorResponse(error);
  }
}
