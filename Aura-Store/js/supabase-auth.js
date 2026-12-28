/**
 * Aura Store — Production Supabase Auth Client (v2.49.1 pinned)
 * Supports:
 *  - Email/Password Sign-Up with Email Verification
 *  - Sign-In / Sign-Out (zero fake localStorage auth)
 *  - Google OAuth Login (PKCE flow, safe redirect allowlist)
 *  - Password Recovery & Password Reset (PASSWORD_RECOVERY event)
 *  - Session Persistence, Auto-Refresh & Expiration Handling
 *  - Read-only RBAC role lookup from public.user_roles
 */
(function () {
  "use strict";

  const cfg = window.AURA_SUPABASE_CONFIG || {};
  const SUPABASE_URL = String(cfg.supabaseUrl || "").trim();
  const SUPABASE_KEY = String(cfg.supabasePublishableKey || "").trim();
  const ALLOWED_ORIGINS = Array.isArray(cfg.allowedRedirectOrigins) ? cfg.allowedRedirectOrigins : [];
  const CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_KEY);

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeRedirectUrl(path) {
    try {
      const target = new URL(path, window.location.origin);
      if (ALLOWED_ORIGINS.length && !ALLOWED_ORIGINS.includes(target.origin)) {
        return `${ALLOWED_ORIGINS[0]}/my-code/Aura-Store/account.html`;
      }
      return target.toString();
    } catch {
      return `${window.location.origin}/my-code/Aura-Store/account.html`;
    }
  }

  function friendlyAuthError(err) {
    const msg = String(err?.message || "Authentication request failed.");
    if (/invalid login credentials/i.test(msg)) return "Incorrect email or password. Please try again.";
    if (/email not confirmed/i.test(msg)) return "Please verify your email address before signing in.";
    if (/rate limit/i.test(msg)) return "Too many attempts. Please wait a few minutes before retrying.";
    if (/password.*weak|at least/i.test(msg)) return "Use a stronger password (at least 8 characters with letters and numbers).";
    if (/already registered/i.test(msg)) return "An account with this email already exists. Try signing in instead.";
    return msg;
  }

  async function initSupabase() {
    const authPane = document.querySelector('[data-acc-pane="auth"]');
    let banner = null;
    if (authPane) {
      banner = document.createElement("div");
      banner.id = "sb-auth-status";
      banner.style.marginBottom = "14px";
      authPane.prepend(banner);

      const oauthWrap = document.createElement("div");
      oauthWrap.className = "oauth-stack";
      oauthWrap.innerHTML = `
        <button type="button" class="oauth-btn" id="sb-google-btn"><span aria-hidden="true">&#9679;</span> Continue with Google (Supabase Auth)</button>
        <div class="auth-divider">or continue with email</div>`;
      banner.after(oauthWrap);

      const liPw = document.getElementById("li-pw");
      const rgPw = document.getElementById("rg-pw");
      if (liPw) liPw.setAttribute("autocomplete", "current-password");
      if (rgPw) rgPw.setAttribute("autocomplete", "new-password");
    }

    if (!CONFIGURED) {
      window.AuraAuth = { configured: false, client: null, getSession: async () => null, getUserRoles: async () => ["guest"] };
      if (banner) {
        banner.className = "auth-msg";
        banner.style.background = "var(--accent-soft)";
        banner.style.color = "var(--ink-primary)";
        banner.innerHTML = `<strong>Supabase Auth not configured yet:</strong> add your public Project URL and Publishable Key in <code>js/supabase-config.js</code> (see <code>SUPABASE_SETUP.md</code>).`;
      }
      document.getElementById("sb-google-btn")?.addEventListener("click", () => {
        if (banner) {
          banner.className = "auth-msg err";
          banner.textContent = "Configure supabaseUrl and supabasePublishableKey in js/supabase-config.js to enable Google OAuth.";
        }
      });
      return;
    }

    const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2.49.1");
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce"
      }
    });

    async function fetchRoles(userId) {
      if (!userId) return ["guest"];
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
      if (error || !data?.length) return ["customer"];
      return data.map((r) => r.role);
    }

    function renderSessionUI(session, roles) {
      const user = session?.user;
      const greet = document.getElementById("acc-greeting-name");
      const av = document.getElementById("acc-avatar");
      if (user) {
        const display = user.user_metadata?.full_name || user.email?.split("@")[0] || "Aura Member";
        if (greet) greet.textContent = display;
        if (av) av.textContent = display.slice(0, 1).toUpperCase();
        if (banner) {
          banner.className = "auth-msg ok";
          banner.innerHTML = `Signed in as <strong>${esc(user.email)}</strong> &bull; Roles: <strong>${esc((roles || ["customer"]).join(", "))}</strong> &nbsp; <button type="button" id="sb-logout-btn" class="remove-btn" style="font-size:0.74rem;">Sign out</button>`;
          document.getElementById("sb-logout-btn")?.addEventListener("click", async () => {
            await supabase.auth.signOut();
            document.querySelectorAll('input[type="password"]').forEach((el) => { el.value = ""; });
          });
        }
      } else if (banner) {
        banner.className = "auth-msg";
        banner.textContent = "";
      }
    }

    // Handle password reset UI on PASSWORD_RECOVERY link return
    function showPasswordResetForm() {
      if (!authPane || document.getElementById("sb-reset-pw-form")) return;
      const form = document.createElement("form");
      form.id = "sb-reset-pw-form";
      form.className = "review-card";
      form.style.marginTop = "14px";
      form.innerHTML = `
        <h3 style="font-size:0.98rem;font-weight:700;margin-bottom:8px;">Set a New Password</h3>
        <div class="auth-msg"></div>
        <div class="field"><label for="sb-new-pw">New Password</label><input id="sb-new-pw" class="input" type="password" minlength="8" autocomplete="new-password" required /></div>
        <button type="submit" class="btn btn-primary btn-sm">Update Password</button>`;
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const pwEl = document.getElementById("sb-new-pw");
        const msg = form.querySelector(".auth-msg");
        const { error } = await supabase.auth.updateUser({ password: pwEl.value });
        pwEl.value = "";
        if (error) { msg.className = "auth-msg err"; msg.textContent = friendlyAuthError(error); }
        else { msg.className = "auth-msg ok"; msg.textContent = "Password updated successfully."; }
      });
      authPane.prepend(form);
    }

    window.AuraAuth = {
      configured: true,
      client: supabase,
      getSession: async () => (await supabase.auth.getSession()).data.session,
      getUserRoles: async () => {
        const s = (await supabase.auth.getSession()).data.session;
        return s?.user ? fetchRoles(s.user.id) : ["guest"];
      },
      callEdgeFunction: async (fnName, payload, idempotencyKey) => {
        const s = (await supabase.auth.getSession()).data.session;
        const headers = { "Content-Type": "application/json", apikey: SUPABASE_KEY };
        if (s?.access_token) headers.Authorization = `Bearer ${s.access_token}`;
        if (idempotencyKey) headers["x-idempotency-key"] = idempotencyKey;
        const res = await fetch(`${SUPABASE_URL}/functions/v1/${encodeURIComponent(fnName)}`, {
          method: "POST",
          headers,
          body: JSON.stringify(payload)
        });
        return { ok: res.ok, status: res.status, data: await res.json() };
      }
    };

    const { data: initial } = await supabase.auth.getSession();
    if (initial.session?.user) {
      const roles = await fetchRoles(initial.session.user.id);
      renderSessionUI(initial.session, roles);
    }

    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "PASSWORD_RECOVERY") showPasswordResetForm();
      if (event === "SIGNED_OUT") renderSessionUI(null, ["guest"]);
      if ((event === "SIGNED_IN" || event === "TOKEN_REFRESHED") && session?.user) {
        const roles = await fetchRoles(session.user.id);
        renderSessionUI(session, roles);
      }
    });

    document.getElementById("sb-google-btn")?.addEventListener("click", async () => {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: safeRedirectUrl("/my-code/Aura-Store/account.html#auth") }
      });
      if (error && banner) {
        banner.className = "auth-msg err";
        banner.textContent = friendlyAuthError(error);
      }
    });

    if (authPane) {
      authPane.querySelector(".ap-login")?.addEventListener("submit", async (e) => {
        e.preventDefault(); e.stopPropagation();
        const email = document.getElementById("li-em")?.value.trim();
        const pwEl = document.getElementById("li-pw");
        const msg = e.target.querySelector(".auth-msg");
        const { error } = await supabase.auth.signInWithPassword({ email, password: pwEl.value });
        pwEl.value = "";
        if (error) { msg.className = "auth-msg err"; msg.textContent = friendlyAuthError(error); }
        else { msg.className = "auth-msg ok"; msg.textContent = "Signed in successfully."; }
      }, true);

      authPane.querySelector(".ap-register")?.addEventListener("submit", async (e) => {
        e.preventDefault(); e.stopPropagation();
        const email = document.getElementById("rg-em")?.value.trim();
        const pwEl = document.getElementById("rg-pw");
        const msg = e.target.querySelector(".auth-msg");
        const { error } = await supabase.auth.signUp({
          email,
          password: pwEl.value,
          options: { emailRedirectTo: safeRedirectUrl("/my-code/Aura-Store/account.html#auth") }
        });
        pwEl.value = "";
        if (error) { msg.className = "auth-msg err"; msg.textContent = friendlyAuthError(error); }
        else { msg.className = "auth-msg ok"; msg.textContent = "Check your email inbox to verify your account before signing in."; }
      }, true);

      authPane.querySelector(".ap-forgot")?.addEventListener("submit", async (e) => {
        e.preventDefault(); e.stopPropagation();
        const email = document.getElementById("fp-em")?.value.trim();
        const msg = e.target.querySelector(".auth-msg");
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: safeRedirectUrl("/my-code/Aura-Store/account.html#auth")
        });
        if (error) { msg.className = "auth-msg err"; msg.textContent = friendlyAuthError(error); }
        else { msg.className = "auth-msg ok"; msg.textContent = "Password recovery email sent if an account matches."; }
      }, true);
    }
  }

  document.addEventListener("DOMContentLoaded", initSupabase);
})();
