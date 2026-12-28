/* Aura Store Fullstack Bridge — Hardened XSS escaping, Firebase Auth (Google/Microsoft/Email), Supabase & UPI */
(function () {
  "use strict";

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  async function loadRuntimeConfig() {
    try {
      const res = await fetch("/api/config", { credentials: "same-origin" });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  async function syncFirebaseSession(idToken, name) {
    const res = await fetch("/auth/firebase/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ idToken, name })
    });
    return await res.json();
  }

  function applySignedInUI(user, noticeEl) {
    if (!user) return;
    const greet = document.getElementById("acc-greeting-name");
    const av = document.getElementById("acc-avatar");
    if (greet) greet.textContent = user.name || user.email;
    if (av) av.textContent = (user.name || "A").slice(0, 1).toUpperCase();
    const fFirst = document.getElementById("prof-first");
    const fEmail = document.getElementById("prof-email");
    if (fFirst && !fFirst.value) fFirst.value = user.name || "";
    if (fEmail && !fEmail.value) fEmail.value = user.email || "";

    if (noticeEl) {
      noticeEl.className = "auth-msg ok";
      noticeEl.innerHTML = `Signed in as <strong>${esc(user.email)}</strong> via Firebase Auth &nbsp; <button type="button" id="fb-logout-btn" class="remove-btn" style="font-size:0.75rem;">Sign out</button>`;
      document.getElementById("fb-logout-btn")?.addEventListener("click", async () => {
        await fetch("/auth/logout", { method: "POST", credentials: "same-origin" });
        const pwInputs = document.querySelectorAll('input[type="password"]');
        pwInputs.forEach((el) => { el.value = ""; });
        window.location.href = "/account.html";
      });
    }
  }

  async function initFirebaseAuthUI(cfg) {
    const authPane = document.querySelector('[data-acc-pane="auth"]');
    if (!authPane) return;

    const notice = document.createElement("div");
    notice.id = "firebase-auth-status";
    notice.style.marginBottom = "14px";
    authPane.prepend(notice);

    const oauthStack = document.createElement("div");
    oauthStack.className = "oauth-stack";
    oauthStack.innerHTML = `
      <button type="button" class="oauth-btn" id="fb-google-btn"><span aria-hidden="true">&#9679;</span> Continue with Google</button>
      <button type="button" class="oauth-btn" id="fb-microsoft-btn"><span aria-hidden="true">&#9632;</span> Continue with Microsoft</button>
      <div class="auth-divider">or continue with email</div>`;
    notice.after(oauthStack);

    // Ensure password inputs advertise proper browser password manager semantics
    const liPw = document.getElementById("li-pw");
    const rgPw = document.getElementById("rg-pw");
    if (liPw) liPw.setAttribute("autocomplete", "current-password");
    if (rgPw) rgPw.setAttribute("autocomplete", "new-password");

    try {
      const meRes = await fetch("/auth/me", { credentials: "same-origin" });
      if (meRes.ok) {
        const me = await meRes.json();
        if (me.user) applySignedInUI(me.user, notice);
      }
    } catch { /* offline handled by global offline support overlay */ }

    if (!cfg?.firebaseConfigured || !cfg.firebase) {
      const warn = (e) => {
        e.preventDefault();
        notice.className = "auth-msg err";
        notice.textContent = "Firebase Auth keys are not configured yet. Add FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_PROJECT_ID, and FIREBASE_APP_ID in Vercel Environment Variables.";
      };
      document.getElementById("fb-google-btn")?.addEventListener("click", warn);
      document.getElementById("fb-microsoft-btn")?.addEventListener("click", warn);
      return;
    }

    try {
      const [{ initializeApp }, authMod] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js")
      ]);
      const fbApp = initializeApp(cfg.firebase);
      const auth = authMod.getAuth(fbApp);

      async function handlePopup(provider) {
        notice.className = "auth-msg";
        notice.textContent = "Opening sign-in window...";
        try {
          const cred = await authMod.signInWithPopup(auth, provider);
          const token = await cred.user.getIdToken();
          const data = await syncFirebaseSession(token, cred.user.displayName || "");
          if (data.user) {
            applySignedInUI(data.user, notice);
          } else {
            notice.className = "auth-msg err";
            notice.textContent = data.error || "Could not create session.";
          }
        } catch (err) {
          notice.className = "auth-msg err";
          notice.textContent = err.message || "Sign-in was cancelled or failed.";
        }
      }

      document.getElementById("fb-google-btn")?.addEventListener("click", () => {
        handlePopup(new authMod.GoogleAuthProvider());
      });
      document.getElementById("fb-microsoft-btn")?.addEventListener("click", () => {
        handlePopup(new authMod.OAuthProvider("microsoft.com"));
      });

      const loginForm = authPane.querySelector(".ap-login");
      const regForm = authPane.querySelector(".ap-register");
      const forgotForm = authPane.querySelector(".ap-forgot");

      loginForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const email = document.getElementById("li-em")?.value.trim();
        const pwInput = document.getElementById("li-pw");
        const pw = pwInput?.value;
        const msg = loginForm.querySelector(".auth-msg");
        try {
          const cred = await authMod.signInWithEmailAndPassword(auth, email, pw);
          if (pwInput) pwInput.value = "";
          const token = await cred.user.getIdToken();
          const data = await syncFirebaseSession(token, cred.user.displayName || "");
          if (msg) { msg.className = "auth-msg ok"; msg.textContent = `Welcome back, ${email}!`; }
          if (data.user) applySignedInUI(data.user, notice);
        } catch (err) {
          if (msg) { msg.className = "auth-msg err"; msg.textContent = err.message || "Sign-in failed."; }
        }
      }, true);

      regForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const email = document.getElementById("rg-em")?.value.trim();
        const pwInput = document.getElementById("rg-pw");
        const pw = pwInput?.value;
        const msg = regForm.querySelector(".auth-msg");
        try {
          const cred = await authMod.createUserWithEmailAndPassword(auth, email, pw);
          if (pwInput) pwInput.value = "";
          const token = await cred.user.getIdToken();
          const data = await syncFirebaseSession(token, "");
          if (msg) { msg.className = "auth-msg ok"; msg.textContent = "Account created securely with Firebase Auth!"; }
          if (data.user) applySignedInUI(data.user, notice);
        } catch (err) {
          if (msg) { msg.className = "auth-msg err"; msg.textContent = err.message || "Registration failed."; }
        }
      }, true);

      forgotForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const email = document.getElementById("fp-em")?.value.trim();
        const msg = forgotForm.querySelector(".auth-msg");
        try {
          await authMod.sendPasswordResetEmail(auth, email);
          if (msg) { msg.className = "auth-msg ok"; msg.textContent = `Password reset email sent to ${email}.`; }
        } catch (err) {
          if (msg) { msg.className = "auth-msg err"; msg.textContent = err.message || "Could not send reset email."; }
        }
      }, true);
    } catch (err) {
      notice.className = "auth-msg err";
      notice.textContent = `Firebase SDK load failed: ${err.message}`;
    }
  }

  async function initUpiQrCheckout(cfg) {
    const upiBox = document.getElementById("upi-pay-box");
    if (!upiBox) return;

    const vpa = cfg?.upiVpa || "[REMOVED-UPI]";
    const vpaEl = document.getElementById("upi-merchant-vpa");
    if (vpaEl) vpaEl.textContent = vpa;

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
          credentials: "same-origin",
          body: JSON.stringify({ amount, items: cart, coupon })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to generate QR");

        qrContainer.innerHTML = `
          <div class="upi-qr-wrap" style="margin-top:8px;">
            <img src="${esc(data.qrDataUrl)}" alt="UPI QR for ${esc(data.order.upiVpa)}" class="upi-qr-img" />
            <div style="flex:1;min-width:190px;display:grid;gap:6px;font-size:0.8rem;">
              <div><strong>Order Ref:</strong> ${esc(data.order.id)}</div>
              <div><strong>Amount:</strong> &#8377;${Number(data.order.amount).toLocaleString("en-IN")}</div>
              <div><strong>UPI ID:</strong> ${esc(data.order.upiVpa)}</div>
              <div><strong>Database:</strong> ${data.storage === "supabase" ? "Supabase Postgres" : "Temporary Storage"}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
                <a href="${esc(data.order.upiUrl)}" class="btn btn-primary btn-sm">Open UPI App</a>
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
            credentials: "same-origin",
            body: JSON.stringify({ utr })
          });
          const uData = await uRes.json();
          if (st) {
            st.style.color = uRes.ok ? "var(--success)" : "var(--danger)";
            st.textContent = uRes.ok
              ? `UTR ${uData.order.utr} saved (${uData.storage}) — status: ${uData.order.status}`
              : (uData.error || "Could not record UTR.");
          }
        });
      } catch (err) {
        qrContainer.innerHTML = `<p style="font-size:0.8rem;color:var(--danger);">${esc(err.message)}</p>`;
      } finally {
        btn.disabled = false;
        btn.textContent = "Regenerate Live UPI QR";
      }
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const cfg = await loadRuntimeConfig();
    initFirebaseAuthUI(cfg);
    initUpiQrCheckout(cfg);
  });
})();
