"use client";

import type { ReactNode } from "react";

type Tone = "purple" | "gold" | "green" | "red" | "amber" | "blue" | "grey" | "dark";

export function Badge({ tone = "grey", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

const SHARE_LABELS: Record<string, { label: string; tone: Tone }> = {
  prepared: { label: "Share prepared", tone: "purple" },
  share_opened: { label: "Share opened", tone: "blue" },
  user_marked_sent: { label: "Marked sent by you", tone: "green" },
  download_only: { label: "Downloaded", tone: "grey" },
};

/** Manual WhatsApp share statuses. "Marked sent" always means the user told us they sent it. */
export function ShareStatusBadge({ status }: { status: string | null | undefined }) {
  if (!status) return <Badge tone="grey">Not shared</Badge>;
  const meta = SHARE_LABELS[status] ?? { label: status, tone: "grey" as Tone };
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function InvitationStatusBadge({ status }: { status: string | null | undefined }) {
  if (status === "generated") return <Badge tone="green">Card ready</Badge>;
  if (status === "failed") return <Badge tone="red">Failed</Badge>;
  if (status === "pending") return <Badge tone="amber">Queued</Badge>;
  return <Badge tone="grey">Not generated</Badge>;
}

export function RsvpBadge({ status }: { status: string | null | undefined }) {
  if (status === "attending") return <Badge tone="green">Attending</Badge>;
  if (status === "declined") return <Badge tone="red">Declined</Badge>;
  if (status === "maybe") return <Badge tone="amber">Maybe</Badge>;
  return <Badge tone="grey">Awaiting RSVP</Badge>;
}

const CAMPAIGN_LABELS: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "grey" },
  queued: { label: "Queued", tone: "amber" },
  running: { label: "Running", tone: "blue" },
  paused: { label: "Paused", tone: "amber" },
  completed: { label: "Completed", tone: "green" },
  cancelled: { label: "Cancelled", tone: "grey" },
  failed: { label: "Failed", tone: "red" },
};

export function CampaignStatusBadge({ status }: { status: string }) {
  const meta = CAMPAIGN_LABELS[status] ?? { label: status, tone: "grey" as Tone };
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

const MESSAGE_LABELS: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "grey" },
  queued: { label: "Queued", tone: "grey" },
  submitted: { label: "Submitted", tone: "amber" },
  sent: { label: "Sent", tone: "blue" },
  delivered: { label: "Delivered", tone: "green" },
  read: { label: "Read", tone: "green" },
  failed: { label: "Failed", tone: "red" },
  cancelled: { label: "Cancelled", tone: "grey" },
  undeliverable: { label: "Undeliverable", tone: "red" },
};

export function MessageStatusBadge({ status }: { status: string }) {
  const meta = MESSAGE_LABELS[status] ?? { label: status, tone: "grey" as Tone };
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}
