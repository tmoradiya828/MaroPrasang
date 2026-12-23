"use client";

import Link from "next/link";

export type EventTabKey = "overview" | "editor" | "guests" | "import" | "invitations" | "campaigns";

const TABS: Array<{ key: EventTabKey; label: string; suffix: string }> = [
  { key: "overview", label: "Overview", suffix: "" },
  { key: "editor", label: "Design editor", suffix: "/editor" },
  { key: "guests", label: "Guests", suffix: "/guests" },
  { key: "import", label: "Import", suffix: "/import" },
  { key: "invitations", label: "Invitations", suffix: "/invitations" },
  { key: "campaigns", label: "WhatsApp campaigns", suffix: "/campaigns" },
];

export default function EventTabs({ eventId, active }: { eventId: number | string; active: EventTabKey }) {
  return (
    <nav className="event-tabs" aria-label="Event sections">
      {TABS.map((tab) => (
        <Link key={tab.key} href={`/events/${eventId}${tab.suffix}`} className={`event-tab ${active === tab.key ? "active" : ""}`} aria-current={active === tab.key ? "page" : undefined}>
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
