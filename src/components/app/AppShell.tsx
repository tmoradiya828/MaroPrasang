"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "@/lib/client";
import type { UserView } from "@/lib/types";
import { initials } from "@/lib/utils";
import Toaster from "@/components/ui/Toaster";
import LanguageSwitcher from "@/components/i18n/LanguageSwitcher";
import { useI18n } from "@/components/i18n/LanguageProvider";
import { fill, type Dict } from "@/lib/i18n";

type NotificationRow = {
  id: number;
  type: string;
  title: string;
  body: string | null;
  read_at: string | null;
  created_at: string;
};

type ShellDict = Dict["shell"];
type TitleKey = keyof ShellDict["titles"];
type NavKey = keyof ShellDict["nav"];
type RoleKey = keyof ShellDict["roles"];

const ADMIN_ROLES = new Set(["super_admin", "support_admin", "template_manager", "finance_admin"]);

const NAV_MAIN: Array<{ href: string; key: NavKey; icon: string }> = [
  { href: "/dashboard", key: "dashboard", icon: "◈" },
  { href: "/events", key: "events", icon: "❖" },
  { href: "/templates", key: "templates", icon: "▦" },
];
const NAV_ACCOUNT: Array<{ href: string; key: NavKey; icon: string }> = [
  { href: "/billing", key: "billing", icon: "◆" },
  { href: "/whatsapp", key: "whatsapp", icon: "➤" },
  { href: "/settings", key: "settings", icon: "⚙" },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/events") return pathname === "/events" || pathname === "/events/new" || pathname.startsWith("/events/");
  if (href === "/templates") return pathname.startsWith("/templates");
  return pathname === href || pathname.startsWith(`${href}/`);
}

function topbarTitleKey(pathname: string): TitleKey | null {
  if (pathname.startsWith("/dashboard")) return "dashboard";
  if (pathname === "/events") return "events";
  if (pathname === "/events/new") return "newEvent";
  if (pathname.startsWith("/templates")) return "templates";
  if (pathname.startsWith("/billing")) return "billing";
  if (pathname.startsWith("/whatsapp")) return "whatsapp";
  if (pathname.startsWith("/settings")) return "settings";
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/events/")) {
    const section = pathname.split("/")[3];
    if (section === "editor") return "editor";
    if (section === "guests") return "guests";
    if (section === "import") return "importGuests";
    if (section === "invitations") return "invitations";
    if (section === "campaigns") return "campaigns";
    return "eventOverview";
  }
  return null;
}

function roleLabel(shell: ShellDict, role: string): string {
  const key = role as RoleKey;
  return key in shell.roles ? shell.roles[key] : role;
}

function localTimeAgo(iso: string, labels: ShellDict["timeAgo"]): string {
  const then = new Date(iso.replace(" ", "T") + (iso.includes("Z") || /[+-]\d\d:?\d\d$/.test(iso) ? "" : "Z")).getTime();
  if (Number.isNaN(then)) return "";
  const seconds = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (seconds < 60) return labels.now;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return fill(labels.minutes, { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return fill(labels.hours, { n: hours });
  const days = Math.floor(hours / 24);
  if (days < 30) return fill(labels.days, { n: days });
  if (days < 365) return fill(labels.months, { n: Math.floor(days / 30) });
  return fill(labels.years, { n: Math.floor(days / 365) });
}

export default function AppShell({ user: initialUser, children }: { user: UserView; children: ReactNode }) {
  const pathname = usePathname() || "/dashboard";
  const router = useRouter();
  const { t } = useI18n();
  const shell = t.shell;
  const [user, setUser] = useState<UserView>(initialUser);
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unread, setUnread] = useState(0);
  const [notifLoaded, setNotifLoaded] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const refreshUser = useCallback(async () => {
    try {
      const data = await api<{ user: UserView }>("/api/me");
      setUser(data.user);
    } catch {
      // Session may have expired; the next API call will redirect the user.
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const data = await api<{ notifications: NotificationRow[]; unread: number }>("/api/notifications");
      setNotifications(data.notifications);
      setUnread(data.unread);
      setNotifLoaded(true);
    } catch {
      // Non-critical; the bell simply stays empty.
    }
  }, []);

  useEffect(() => {
    setUser(initialUser);
    void loadNotifications();
  }, [initialUser, loadNotifications]);

  useEffect(() => {
    function onRefresh() {
      void refreshUser();
      void loadNotifications();
    }
    window.addEventListener("mp:refresh-user", onRefresh);
    return () => window.removeEventListener("mp:refresh-user", onRefresh);
  }, [refreshUser, loadNotifications]);

  // Refresh user when navigating (e.g. credits changed on another page).
  useEffect(() => {
    void refreshUser();
  }, [pathname, refreshUser]);

  // Mobile navigation drawer: close after navigating, on Escape and when the viewport grows past phone/tablet width.
  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!navOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setNavOpen(false);
    }
    const desktop = window.matchMedia("(min-width: 861px)");
    function onGrow(event: MediaQueryListEvent) {
      if (event.matches) setNavOpen(false);
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onGrow);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onGrow);
    };
  }, [navOpen]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (menuRef.current && !menuRef.current.contains(target)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function markAllRead() {
    if (!unread) return;
    try {
      await api("/api/notifications", { method: "PATCH", body: { all: true } });
      setNotifications((rows) => rows.map((row) => ({ ...row, read_at: row.read_at ?? new Date().toISOString() })));
      setUnread(0);
    } catch {
      // ignore
    }
  }

  async function logout() {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore and still navigate
    }
    router.replace("/login");
    router.refresh();
  }

  const isAdmin = ADMIN_ROLES.has(user.role);
  const editing = /^\/events\/[^/]+\/editor/.test(pathname);
  const titleKey = topbarTitleKey(pathname);

  return (
    <div className="shell">
      <aside id="app-sidebar" className={`sidebar ${navOpen ? "open" : ""}`} aria-label={shell.sidebar}>
        <div className="side-head">
          <Link href="/dashboard" className="brand" onClick={() => setNavOpen(false)}>
            <span className="brand-mark">મ</span>
            <span className="brand-name">
              MaroPrasang
              <small>મારો પ્રસંગ</small>
            </span>
          </Link>
          <button type="button" className="side-close" aria-label={shell.closeMenu} onClick={() => setNavOpen(false)}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        <div className="side-label">{shell.workspace}</div>
        {NAV_MAIN.map((item) => (
          <Link key={item.href} href={item.href} className={`side-link ${isActive(pathname, item.href) ? "active" : ""}`} onClick={() => setNavOpen(false)}>
            <span className="ico" aria-hidden="true">
              {item.icon}
            </span>
            {shell.nav[item.key]}
          </Link>
        ))}
        <div className="side-label">{shell.account}</div>
        {NAV_ACCOUNT.map((item) => (
          <Link key={item.href} href={item.href} className={`side-link ${isActive(pathname, item.href) ? "active" : ""}`} onClick={() => setNavOpen(false)}>
            <span className="ico" aria-hidden="true">
              {item.icon}
            </span>
            {shell.nav[item.key]}
          </Link>
        ))}
        {isAdmin ? (
          <>
            <div className="side-label">{shell.administration}</div>
            <Link href="/admin" className={`side-link ${isActive(pathname, "/admin") ? "active" : ""}`} onClick={() => setNavOpen(false)}>
              <span className="ico" aria-hidden="true">
                ⛨
              </span>
              {shell.adminConsole}
            </Link>
          </>
        ) : null}
        <div className="side-foot">
          {t.common.brandTagline}
          <br />
          {isAdmin ? roleLabel(shell, user.role) : shell.hostWorkspace}
        </div>
      </aside>
      {navOpen ? <div className="nav-scrim" aria-hidden="true" onClick={() => setNavOpen(false)} /> : null}

      <div className="main-col">
        <header className="topbar">
          <button
            type="button"
            className="menu-btn"
            aria-label={shell.openMenu}
            aria-controls="app-sidebar"
            aria-expanded={navOpen}
            onClick={() => {
              setNavOpen((open) => !open);
              setNotifOpen(false);
              setMenuOpen(false);
            }}
          >
            <span aria-hidden="true">☰</span>
          </button>
          <div className="topbar-title">{titleKey ? shell.titles[titleKey] : "MaroPrasang"}</div>
          <div className="grow" />
          <LanguageSwitcher compact className="topbar-lang" />
          <Link href="/billing" className="credit-chip" title={shell.creditTitle}>
            <span aria-hidden="true">✦</span> {fill(shell.credits, { count: user.credits })}
          </Link>
          <div className="notif-wrap" ref={notifRef}>
            <button
              type="button"
              className="notif-btn"
              aria-label={unread ? fill(shell.notificationsUnread, { count: unread }) : shell.notifications}
              aria-expanded={notifOpen}
              onClick={() => {
                setNotifOpen((open) => !open);
                setMenuOpen(false);
                if (!notifOpen) void loadNotifications();
              }}
            >
              🔔
              {unread > 0 ? <span className="notif-dot">{unread > 9 ? "9+" : unread}</span> : null}
            </button>
            {notifOpen ? (
              <div className="notif-panel">
                <div className="row between" style={{ padding: "0.7rem 0.95rem", borderBottom: "1px solid var(--line)" }}>
                  <strong style={{ fontFamily: "var(--font-display)", fontSize: "0.9rem" }}>{shell.notifications}</strong>
                  <button type="button" className="btn-link small" onClick={() => void markAllRead()} disabled={!unread}>
                    {shell.markAllRead}
                  </button>
                </div>
                <div className="notif-scroll">
                  {!notifLoaded ? (
                    <div className="loading-block" style={{ padding: "1.4rem" }}>
                      <span className="spinner" />
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="notif-item muted">{shell.allCaughtUp}</div>
                  ) : (
                    notifications.map((item) => (
                      <div key={item.id} className={`notif-item ${item.read_at ? "" : "unread"}`}>
                        <strong>{item.title}</strong>
                        {item.body ? <span className="muted">{item.body}</span> : null}
                        <div className="tiny muted" style={{ marginTop: "0.2rem" }}>
                          {localTimeAgo(item.created_at, shell.timeAgo)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>
          <div className="notif-wrap" ref={menuRef}>
            <button
              type="button"
              className="user-chip"
              aria-label={shell.accountMenu}
              aria-expanded={menuOpen}
              onClick={() => {
                setMenuOpen((open) => !open);
                setNotifOpen(false);
              }}
            >
              <span className="avatar">{initials(user.name)}</span>
              <span className="u-meta">
                <span className="u-name" style={{ display: "block" }}>
                  {user.name}
                </span>
                <span className="u-role">{roleLabel(shell, user.role)}</span>
              </span>
            </button>
            {menuOpen ? (
              <div className="user-menu">
                <div style={{ padding: "0.45rem 0.65rem 0.55rem", borderBottom: "1px solid var(--line)", marginBottom: "0.3rem" }}>
                  <div className="strong small">{user.name}</div>
                  <div className="tiny muted">{user.email ?? user.phone ?? "—"}</div>
                </div>
                <Link href="/settings" onClick={() => setMenuOpen(false)}>
                  ⚙ {shell.nav.settings}
                </Link>
                <Link href="/billing" onClick={() => setMenuOpen(false)}>
                  ◆ {shell.nav.billing}
                </Link>
                {isAdmin ? (
                  <Link href="/admin" onClick={() => setMenuOpen(false)}>
                    ⛨ {shell.adminConsole}
                  </Link>
                ) : null}
                <button type="button" onClick={() => void logout()}>
                  ⇥ {shell.signOut}
                </button>
              </div>
            ) : null}
          </div>
        </header>
        {editing ? (
          <main>{children}</main>
        ) : (
          <main className="page">{children}</main>
        )}
      </div>
      <Toaster />
    </div>
  );
}
