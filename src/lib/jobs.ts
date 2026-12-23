import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { designFromRow, type DesignRow, type EventRow, type GuestRow } from "./access";
import { sha256 } from "./crypto";
import { addCredits, getCreditBalance, getDb } from "./db";
import { HttpError } from "./http";
import { buildPersonalizationContext, ensureRsvpToken, type InvitationRow } from "./invitations";
import { renderDesign } from "./render";
import { nowIso, parseJson } from "./utils";

export const CREDITS_PER_CARD = 1;

export type JobRow = {
  id: number;
  user_id: number | null;
  event_id: number | null;
  type: string;
  status: "queued" | "processing" | "completed" | "failed";
  payload_json: string | null;
  result_json: string | null;
  attempts: number;
  error: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
};

export type JobProgress = {
  total: number;
  done: number;
  generated: number;
  failed: number;
  currentInvitationId: number | null;
  failures: Array<{ invitationId: number; error: string }>;
};

type GlobalJobs = typeof globalThis & { __mpJobsRunning?: Set<number> };
const globalJobs = globalThis as GlobalJobs;

function runningJobs(): Set<number> {
  if (!globalJobs.__mpJobsRunning) globalJobs.__mpJobsRunning = new Set<number>();
  return globalJobs.__mpJobsRunning;
}

function updateProgress(jobId: number, progress: JobProgress): void {
  getDb().prepare("UPDATE jobs SET result_json = ? WHERE id = ?").run(JSON.stringify(progress), jobId);
}

/** Renders one invitation version and stores PNG/JPG/PDF on disk. Never touches WhatsApp; RSVP links are embedded only. */
export async function generateInvitationVersion(invitationId: number): Promise<{ versionId: number; versionNumber: number }> {
  const db = getDb();
  const invitation = db.prepare("SELECT * FROM invitations WHERE id = ?").get(invitationId) as InvitationRow | undefined;
  if (!invitation) throw new Error(`Invitation ${invitationId} no longer exists.`);
  const guest = db.prepare("SELECT * FROM guests WHERE id = ?").get(invitation.guest_id) as GuestRow | undefined;
  const event = db.prepare("SELECT * FROM events WHERE id = ?").get(invitation.event_id) as EventRow | undefined;
  const designRow = db.prepare("SELECT * FROM event_designs WHERE id = ?").get(invitation.design_id) as DesignRow | undefined;
  if (!guest || !event || !designRow) throw new Error("Invitation data is incomplete.");

  const design = designFromRow(designRow);
  const { url: rsvpUrl } = ensureRsvpToken(invitation);
  const displayUrl = rsvpUrl.replace(/^https?:\/\//, "");
  const context = buildPersonalizationContext(event, guest, displayUrl);
  const buffers = await renderDesign({ design, context, formats: ["png", "jpg", "pdf"] });
  if (!buffers.png || !buffers.jpg || !buffers.pdf) throw new Error("Renderer did not return all formats.");

  const versionNumber = invitation.current_version_number + 1;
  const dir = path.join(process.cwd(), "data", "invitations", String(invitation.id));
  mkdirSync(dir, { recursive: true });
  const base = `invitation-${invitation.id}-v${versionNumber}`;
  const rel = (name: string) => path.join("data", "invitations", String(invitation.id), name);
  writeFileSync(path.join(dir, `${base}.png`), buffers.png);
  writeFileSync(path.join(dir, `${base}.jpg`), buffers.jpg);
  writeFileSync(path.join(dir, `${base}.pdf`), buffers.pdf);

  const checksum = sha256(buffers.png.toString("base64"));
  const ts = nowIso();
  const versionId = Number(
    db
      .prepare(
        `INSERT INTO invitation_versions (invitation_id, version_number, design_snapshot_json, event_snapshot_json, guest_snapshot_json, png_path, jpg_path, pdf_path, checksum, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ready', ?)`,
      )
      .run(
        invitation.id,
        versionNumber,
        JSON.stringify({ design, design_version: designRow.version, design_id: designRow.id }),
        JSON.stringify({ id: event.id, title: event.title, event_date: event.event_date, venue_name: event.venue_name, venue_address: event.venue_address, host_name: event.host_name, preferred_language: event.preferred_language }),
        JSON.stringify({ id: guest.id, name: guest.name, phone_e164: guest.phone_e164, guest_count: guest.guest_count, language: guest.language, custom_fields: parseJson(guest.custom_fields_json, {}) }),
        rel(`${base}.png`),
        rel(`${base}.jpg`),
        rel(`${base}.pdf`),
        checksum,
        ts,
      ).lastInsertRowid,
  );
  db.prepare("UPDATE invitations SET status = 'generated', current_version_number = ?, design_version = ?, updated_at = ? WHERE id = ?").run(versionNumber, designRow.version, ts, invitation.id);
  return { versionId, versionNumber };
}

export async function runJob(jobId: number): Promise<void> {
  const db = getDb();
  const running = runningJobs();
  if (running.has(jobId)) return;
  running.add(jobId);
  try {
    const job = db.prepare("SELECT * FROM jobs WHERE id = ?").get(jobId) as JobRow | undefined;
    if (!job || job.status !== "queued") return;
    db.prepare("UPDATE jobs SET status = 'processing', started_at = ?, attempts = attempts + 1 WHERE id = ?").run(nowIso(), jobId);
    const payload = parseJson<{ invitationIds?: number[] }>(job.payload_json, {});
    const invitationIds = Array.isArray(payload.invitationIds) ? payload.invitationIds.map(Number).filter((n) => Number.isFinite(n)) : [];
    const progress: JobProgress = { total: invitationIds.length, done: 0, generated: 0, failed: 0, currentInvitationId: null, failures: [] };
    updateProgress(jobId, progress);

    for (const invitationId of invitationIds) {
      progress.currentInvitationId = invitationId;
      try {
        await generateInvitationVersion(invitationId);
        progress.generated += 1;
      } catch (error) {
        progress.failed += 1;
        const message = error instanceof Error ? error.message : "Rendering failed.";
        progress.failures.push({ invitationId, error: message });
        db.prepare("UPDATE invitations SET status = CASE WHEN current_version_number > 0 THEN 'generated' ELSE 'failed' END, updated_at = ? WHERE id = ?").run(nowIso(), invitationId);
        const inv = db.prepare("SELECT event_id FROM invitations WHERE id = ?").get(invitationId) as { event_id: number } | undefined;
        if (job.user_id) {
          try {
            addCredits({ userId: job.user_id, eventId: inv?.event_id ?? job.event_id, quantity: CREDITS_PER_CARD, type: "refund", description: `Refund for failed card #${invitationId}`, referenceType: "job", referenceId: String(jobId) });
          } catch {
            // Refund bookkeeping must never stop the batch.
          }
        }
      }
      progress.done += 1;
      updateProgress(jobId, progress);
      await new Promise((resolve) => setTimeout(resolve, 15));
    }

    progress.currentInvitationId = null;
    const status = progress.total > 0 && progress.generated === 0 ? "failed" : "completed";
    db.prepare("UPDATE jobs SET status = ?, result_json = ?, error = ?, completed_at = ? WHERE id = ?").run(
      status,
      JSON.stringify(progress),
      status === "failed" ? progress.failures[0]?.error ?? "All cards failed to render." : null,
      nowIso(),
      jobId,
    );
  } catch (error) {
    db.prepare("UPDATE jobs SET status = 'failed', error = ?, completed_at = ? WHERE id = ?").run(error instanceof Error ? error.message : "Job failed.", nowIso(), jobId);
  } finally {
    running.delete(jobId);
  }
}

export function enqueuePersonalizationJob(input: {
  userId: number;
  eventId: number;
  invitationIds: number[];
  kind: "generate" | "regenerate";
}): { jobId: number; total: number; creditsCharged: number } {
  const invitationIds = Array.from(new Set(input.invitationIds.map(Number).filter((n) => Number.isFinite(n) && n > 0)));
  if (!invitationIds.length) throw new HttpError(422, "There are no invitations to generate.");
  const db = getDb();
  const placeholders = invitationIds.map(() => "?").join(",");
  const owned = db.prepare(`SELECT id FROM invitations WHERE event_id = ? AND id IN (${placeholders})`).all(input.eventId, ...invitationIds) as Array<{ id: number }>;
  if (owned.length !== invitationIds.length) throw new HttpError(404, "One or more invitations were not found for this event.");

  const cost = CREDITS_PER_CARD * invitationIds.length;
  const balance = getCreditBalance(input.userId);
  if (balance < cost) {
    throw new HttpError(
      402,
      `You need ${cost} credit${cost === 1 ? "" : "s"} to generate ${invitationIds.length} card${invitationIds.length === 1 ? "" : "s"}, but your balance is ${balance}. Top up from Billing or generate fewer cards.`,
      { credits: [`Insufficient credits: ${balance} available, ${cost} required.`] },
    );
  }

  const ts = nowIso();
  const jobId = Number(
    db
      .prepare("INSERT INTO jobs (user_id, event_id, type, status, payload_json, result_json, created_at) VALUES (?, ?, ?, 'queued', ?, ?, ?)")
      .run(
        input.userId,
        input.eventId,
        input.kind === "regenerate" ? "invitation.regenerate" : "invitation.generate",
        JSON.stringify({ invitationIds, kind: input.kind }),
        JSON.stringify({ total: invitationIds.length, done: 0, generated: 0, failed: 0, currentInvitationId: null, failures: [] }),
        ts,
      ).lastInsertRowid,
  );
  for (const invitationId of invitationIds) {
    addCredits({
      userId: input.userId,
      eventId: input.eventId,
      quantity: -CREDITS_PER_CARD,
      type: "debit",
      description: `${input.kind === "regenerate" ? "Regenerate" : "Generate"} invitation card · invitation #${invitationId}`,
      referenceType: "job",
      referenceId: String(jobId),
    });
  }
  // In-process async runner: good enough for the single-node MVP. Production should use a real queue worker.
  setTimeout(() => {
    void runJob(jobId);
  }, 40);
  return { jobId, total: invitationIds.length, creditsCharged: cost };
}

export function getJob(jobId: number): (JobRow & { progress: JobProgress | null }) | null {
  const row = getDb().prepare("SELECT * FROM jobs WHERE id = ?").get(jobId) as JobRow | undefined;
  if (!row) return null;
  return { ...row, progress: parseJson<JobProgress | null>(row.result_json, null) };
}
