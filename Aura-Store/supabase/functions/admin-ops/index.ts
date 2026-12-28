// Aura Store Edge Function: admin-ops
// Enforces RBAC server-side against public.user_roles and writes immutable audit_logs.
//  * assign_role / revoke_role: admin ONLY (blocks removing the final admin)
//  * update_order_status: manager or admin ONLY

import { getCorsHeaders, getServiceClient, json, requireRole } from "../_shared/security.ts";

const ALLOWED_ROLES = new Set(["customer", "support", "manager", "admin"]);
const ALLOWED_STATUSES = new Set(["processing", "shipped", "delivered", "cancelled", "refunded"]);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: getCorsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "Method not allowed" }, 405);

  try {
    const admin = getServiceClient();
    const body = await req.json();
    const action = String(body?.action ?? "");

    if (action === "assign_role" || action === "revoke_role") {
      const auth = await requireRole(req, admin, ["admin"]);
      if (!auth.ok || !auth.user) return json(req, { error: "Admin permission required" }, auth.status);

      const targetUserId = String(body?.targetUserId ?? "");
      const role = String(body?.role ?? "");
      if (!targetUserId || !ALLOWED_ROLES.has(role)) return json(req, { error: "Invalid userId or role" }, 400);

      if (action === "revoke_role" && role === "admin") {
        const { count } = await admin.from("user_roles").select("*", { count: "exact", head: true }).eq("role", "admin");
        if ((count ?? 0) <= 1) return json(req, { error: "Cannot revoke the last remaining admin" }, 409);
      }

      if (action === "assign_role") {
        await admin.from("user_roles").upsert({ user_id: targetUserId, role, granted_by: auth.user.id });
      } else {
        await admin.from("user_roles").delete().eq("user_id", targetUserId).eq("role", role);
      }

      await admin.from("audit_logs").insert({
        actor_id: auth.user.id,
        action,
        target_table: "user_roles",
        target_id: targetUserId,
        metadata: { role }
      });
      return json(req, { ok: true, action, targetUserId, role });
    }

    if (action === "update_order_status") {
      const auth = await requireRole(req, admin, ["manager", "admin"]);
      if (!auth.ok || !auth.user) return json(req, { error: "Manager or Admin permission required" }, auth.status);

      const orderId = String(body?.orderId ?? "");
      const status = String(body?.status ?? "");
      if (!orderId || !ALLOWED_STATUSES.has(status)) return json(req, { error: "Invalid orderId or status" }, 400);

      const { error } = await admin.from("orders").update({ status }).eq("id", orderId);
      if (error) return json(req, { error: "Order update failed" }, 400);

      await admin.from("audit_logs").insert({
        actor_id: auth.user.id,
        action,
        target_table: "orders",
        target_id: orderId,
        metadata: { status }
      });
      return json(req, { ok: true, orderId, status });
    }

    return json(req, { error: "Unsupported action" }, 400);
  } catch (err) {
    console.error("admin-ops error:", err);
    return json(req, { error: "Internal server error" }, 500);
  }
});
