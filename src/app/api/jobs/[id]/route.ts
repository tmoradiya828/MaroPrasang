import type { NextRequest } from "next/server";
import { isAdmin, requireRequestUser } from "@/lib/auth";
import { errorResponse, HttpError, ok } from "@/lib/http";
import { getJob } from "@/lib/jobs";

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireRequestUser(request);
    const { id } = await params;
    const job = getJob(Number(id));
    if (!job || (Number(job.user_id) !== user.id && !isAdmin(user))) throw new HttpError(404, "Job not found.");
    return ok({
      job: {
        id: job.id,
        eventId: job.event_id,
        type: job.type,
        status: job.status,
        progress: job.progress,
        error: job.error,
        createdAt: job.created_at,
        startedAt: job.started_at,
        completedAt: job.completed_at,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
