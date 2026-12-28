/**
 * Aura Store — Role-Gated Admin Console Client
 * All sensitive mutations execute inside the server-side `admin-ops` Edge Function,
 * which verifies the caller's JWT and public.user_roles membership independently.
 */
(function () {
  "use strict";

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  async function bootAdmin() {
    const statusEl = document.getElementById("admin-access-status");
    const panels = document.getElementById("admin-panels");
    const rolePanel = document.getElementById("admin-role-panel");
    const auditPanel = document.getElementById("admin-audit-panel");

    // Wait briefly for supabase-auth module init
    await new Promise((r) => setTimeout(r, 250));
    if (!window.AuraAuth?.configured) {
      statusEl.textContent = "Supabase Auth is not configured yet. Configure js/supabase-config.js and deploy the admin-ops Edge Function to access this console.";
      return;
    }

    const session = await window.AuraAuth.getSession();
    if (!session?.user) {
      statusEl.innerHTML = `Sign in required. Visit <a href="account.html#auth" style="color:var(--accent-blue);font-weight:700;">Account &rarr; Login</a> with an authorized staff account.`;
      return;
    }

    const roles = await window.AuraAuth.getUserRoles();
    const isAdmin = roles.includes("admin");
    const isManager = roles.includes("manager") || isAdmin;
    if (!isManager) {
      statusEl.textContent = "Access denied. Your account does not hold manager or admin permissions.";
      return;
    }

    statusEl.textContent = `Signed in with roles: ${roles.join(", ")}. Server-side RBAC checks are enforced on every action.`;
    panels.style.display = "grid";

    document.getElementById("admin-order-status-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const orderId = document.getElementById("adm-order-id").value.trim();
      const status = document.getElementById("adm-order-status").value;
      const msg = document.getElementById("adm-order-msg");
      if (!window.confirm(`Update order ${orderId} to "${status}"?`)) return;
      const res = await window.AuraAuth.callEdgeFunction("admin-ops", { action: "update_order_status", orderId, status });
      msg.className = res.ok ? "auth-msg ok" : "auth-msg err";
      msg.textContent = res.ok ? `Order ${orderId} updated to ${status}.` : (res.data?.error || "Update rejected.");
    });

    if (isAdmin) {
      rolePanel.style.display = "block";
      auditPanel.style.display = "block";

      document.getElementById("admin-role-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const targetUserId = document.getElementById("adm-user-id").value.trim();
        const role = document.getElementById("adm-role").value;
        const action = document.getElementById("adm-role-action").value;
        const msg = document.getElementById("adm-role-msg");
        if (!window.confirm(`Confirm "${action}" for role "${role}" on user ${targetUserId}?`)) return;
        const res = await window.AuraAuth.callEdgeFunction("admin-ops", { action, targetUserId, role });
        msg.className = res.ok ? "auth-msg ok" : "auth-msg err";
        msg.textContent = res.ok ? `Action ${action} completed for ${role}.` : (res.data?.error || "Action rejected.");
      });

      const { data: logs, error } = await window.AuraAuth.client
        .from("audit_logs")
        .select("action,target_table,target_id,created_at")
        .order("created_at", { ascending: false })
        .limit(25);
      const root = document.getElementById("adm-audit-root");
      if (error || !logs?.length) {
        root.textContent = error ? "Could not load audit logs." : "No audit log entries recorded yet.";
      } else {
        root.innerHTML = logs.map((l) => `<div class="review-card" style="margin:0 0 8px;padding:10px 14px;"><strong>${esc(l.action)}</strong> on <code>${esc(l.target_table)}</code> (${esc(l.target_id)}) &bull; ${esc(new Date(l.created_at).toLocaleString("en-IN"))}</div>`).join("");
      }
    }
  }

  document.addEventListener("DOMContentLoaded", bootAdmin);
})();
