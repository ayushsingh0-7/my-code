/* Aura Store Fullstack Bridge — connects account.html & cart.html to the Express backend */
(function () {
  "use strict";

  async function initOAuthUI() {
    const authPane = document.querySelector('[data-acc-pane="auth"]');
    if (!authPane) return;

    const params = new URLSearchParams(window.location.search);
    const authMsg = params.get("auth");
    const authErr = params.get("auth_error");

    const notice = document.createElement("div");
    notice.id = "oauth-status-banner";
    notice.style.marginBottom = "14px";
    authPane.prepend(notice);

    const errMap = {
      google_not_configured: "Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in server/.env.",
      microsoft_not_configured: "Microsoft OAuth is not configured yet. Add MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET in server/.env.",
      invalid_state: "Security check failed (state mismatch). Please try signing in again.",
      google_token_failed: "Google token exchange failed. Check your redirect URI and credentials.",
      microsoft_token_failed: "Microsoft token exchange failed. Check your redirect URI and credentials."
    };

    if (authErr) {
      notice.className = "auth-msg err";
      notice.textContent = errMap[authErr] || "Authentication could not be completed. Please try again.";
    } else if (authMsg) {
      notice.className = "auth-msg ok";
      notice.textContent = `Signed in successfully via ${authMsg.startsWith("google") ? "Google" : "Microsoft"}.`;
    }

    const oauthStack = document.createElement("div");
    oauthStack.className = "oauth-stack";
    oauthStack.innerHTML = `
      <a href="/auth/google" class="oauth-btn" id="oauth-google-btn">
        <span aria-hidden="true">&#9679;</span> Continue with Google
      </a>
      <a href="/auth/microsoft" class="oauth-btn" id="oauth-microsoft-btn">
        <span aria-hidden="true">&#9632;</span> Continue with Microsoft
      </a>
      <div class="auth-divider">or use email</div>`;
    notice.after(oauthStack);

    try {
      const res = await fetch("/auth/me", { credentials: "same-origin" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.user) {
        const greet = document.getElementById("acc-greeting-name");
        const av = document.getElementById("acc-avatar");
        if (greet) greet.textContent = data.user.name || data.user.email;
        if (av) av.textContent = (data.user.name || "A").slice(0, 1).toUpperCase();
        const fFirst = document.getElementById("prof-first");
        const fEmail = document.getElementById("prof-email");
        if (fFirst && !fFirst.value) fFirst.value = data.user.name || "";
        if (fEmail && !fEmail.value) fEmail.value = data.user.email || "";
        const logoutBox = document.createElement("div");
        logoutBox.className = "auth-msg ok";
        logoutBox.innerHTML = `Signed in as <strong>${data.user.email}</strong> (${data.user.provider}) &nbsp; <button type="button" id="server-logout-btn" class="remove-btn" style="font-size:0.75rem;">Sign out</button>`;
        notice.replaceWith(logoutBox);
        document.getElementById("server-logout-btn")?.addEventListener("click", async () => {
          await fetch("/auth/logout", { method: "POST", credentials: "same-origin" });
          window.location.href = "/account.html";
        });
      }
    } catch {
      /* Static fallback when backend is not running */
    }
  }

  async function initUpiQrCheckout() {
    const upiBox = document.getElementById("upi-pay-box");
    if (!upiBox) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-glass btn-sm";
    btn.textContent = "Generate Live UPI QR";

    const qrContainer = document.createElement("div");
    qrContainer.id = "server-upi-qr-container";
    upiBox.appendChild(btn);
    upiBox.appendChild(qrContainer);

    btn.addEventListener("click", async () => {
      try {
        const cart = JSON.parse(localStorage.getItem("aura_cart_v3") || "[]");
        const coupon = JSON.parse(localStorage.getItem("aura_coupon_v2") || '""');
        const totalText = document.querySelector("#cart-summary-root div[style*='font-size:1.22rem'] span:last-child")?.textContent || "";
        const amount = Number(totalText.replace(/[^0-9.]/g, "")) || cart.reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 1), 0);
        if (!amount || amount < 1) {
          qrContainer.innerHTML = `<p style="font-size:0.8rem;color:var(--danger);">Add at least one item to generate a UPI payment QR.</p>`;
          return;
        }
        btn.disabled = true;
        btn.textContent = "Generating QR...";
        const res = await fetch("/api/orders/upi-intent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount, items: cart, coupon })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to generate QR");

        qrContainer.innerHTML = `
          <div class="upi-qr-wrap" style="margin-top:8px;">
            <img src="${data.qrDataUrl}" alt="UPI QR for ${data.order.upiVpa}" class="upi-qr-img" />
            <div style="flex:1;min-width:190px;display:grid;gap:6px;font-size:0.8rem;">
              <div><strong>Order Ref:</strong> ${data.order.id}</div>
              <div><strong>Amount:</strong> &#8377;${Number(data.order.amount).toLocaleString("en-IN")}</div>
              <div><strong>UPI ID:</strong> ${data.order.upiVpa}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
                <a href="${data.order.upiUrl}" class="btn btn-primary btn-sm">Open UPI App</a>
                <button type="button" id="submit-utr-server-btn" class="btn btn-accent btn-sm">Submit UTR</button>
              </div>
              <div id="utr-server-status" style="font-size:0.75rem;color:var(--ink-secondary);"></div>
            </div>
          </div>`;

        document.getElementById("submit-utr-server-btn")?.addEventListener("click", async () => {
          const utr = (document.getElementById("upi-utr-input")?.value || "").trim();
          const st = document.getElementById("utr-server-status");
          const uRes = await fetch(`/api/orders/${encodeURIComponent(data.order.id)}/utr`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ utr })
          });
          const uData = await uRes.json();
          if (st) {
            st.style.color = uRes.ok ? "var(--success)" : "var(--danger)";
            st.textContent = uRes.ok
              ? `UTR ${uData.order.utr} recorded — status: ${uData.order.status}`
              : (uData.error || "Could not record UTR.");
          }
        });
      } catch (err) {
        qrContainer.innerHTML = `<p style="font-size:0.8rem;color:var(--danger);">${err.message}</p>`;
      } finally {
        btn.disabled = false;
        btn.textContent = "Regenerate Live UPI QR";
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initOAuthUI();
    initUpiQrCheckout();
  });
})();
