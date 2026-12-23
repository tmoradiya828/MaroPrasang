import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { errorResponse, ok } from "@/lib/http";

export const runtime = "nodejs";

export function GET(request: NextRequest) {
  try {
    requireAdmin(request);
    const db = getDb();
    const one = (sql: string) => {
      const row = db.prepare(sql).get() as Record<string, number | null> | undefined;
      return Number(Object.values(row ?? {})[0] ?? 0);
    };
    const revenue = db
      .prepare("SELECT provider, COUNT(*) AS payments, COALESCE(SUM(amount_minor), 0) AS amount_minor FROM payments WHERE status = 'paid' GROUP BY provider")
      .all() as Array<{ provider: string; payments: number; amount_minor: number }>;
    const recentPayments = db
      .prepare(
        `SELECT p.id, p.provider, p.amount_minor, p.currency, p.status, p.created_at, p.provider_payment_id, u.name AS user_name, u.email AS user_email
         FROM payments p JOIN users u ON u.id = p.user_id ORDER BY p.id DESC LIMIT 10`,
      )
      .all();
    const recentActivity = db
      .prepare(
        `SELECT a.id, a.action, a.entity_type, a.entity_id, a.event_id, a.created_at, u.name AS actor_name, e.title AS event_title
         FROM activity_logs a LEFT JOIN users u ON u.id = a.actor_user_id LEFT JOIN events e ON e.id = a.event_id
         ORDER BY a.id DESC LIMIT 15`,
      )
      .all();
    const recentUsers = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.phone, u.role, u.status, u.created_at,
           (SELECT COALESCE(SUM(quantity), 0) FROM credit_transactions c WHERE c.user_id = u.id) AS credits,
           (SELECT COUNT(*) FROM events e WHERE e.owner_user_id = u.id) AS events
         FROM users u ORDER BY u.id DESC LIMIT 8`,
      )
      .all();
    const templates = db
      .prepare("SELECT t.id, t.slug, t.name, t.status, t.is_premium, t.version, c.name AS category_name FROM templates t JOIN template_categories c ON c.id = t.category_id ORDER BY t.id")
      .all();
    const counts = {
      users: one("SELECT COUNT(*) FROM users"),
      activeUsers: one("SELECT COUNT(*) FROM users WHERE status = 'active'"),
      suspendedUsers: one("SELECT COUNT(*) FROM users WHERE status = 'suspended'"),
      events: one("SELECT COUNT(*) FROM events"),
      guests: one("SELECT COUNT(*) FROM guests"),
      cardsGenerated: one("SELECT COUNT(*) FROM invitation_versions WHERE status = 'ready'"),
      pendingInvitations: one("SELECT COUNT(*) FROM invitations WHERE status IN ('pending','failed')"),
      campaigns: one("SELECT COUNT(*) FROM message_campaigns"),
      messagesDelivered: one("SELECT COUNT(*) FROM message_logs WHERE status IN ('delivered','read')"),
      manualSharesMarkedSent: one("SELECT COUNT(*) FROM share_events WHERE status = 'user_marked_sent'"),
      rsrpResponses: one("SELECT COUNT(*) FROM rsvp_responses"),
      templates: one("SELECT COUNT(*) FROM templates"),
      aiGenerations: one("SELECT COUNT(*) FROM ai_generations"),
      webhookEvents: one("SELECT COUNT(*) FROM webhook_events"),
    };
    return ok({ counts, revenue, recentPayments, recentActivity, recentUsers, templates });
  } catch (error) {
    return errorResponse(error);
  }
}
