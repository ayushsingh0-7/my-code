/**
 * Aura Store — Real Firebase Authentication, Firestore Profile & Newsletter Client
 * - Zero fake login success messages or simulated subscriptions
 * - Email/password sign-up with strength validation & email verification
 * - Email/password login (no auto-signup; suggests Sign Up when account is missing)
 * - Forgot password reset email, logout & session persistence
 * - Real Firestore profile creation (zero passwords/tokens stored)
 * - Double opt-in newsletter subscription via Cloud Function (requires explicit consent)
 * - Optional Firebase App Check initialization
 */
(function () {
  "use strict";

  var cfg = window.AURA_FIREBASE_CONFIG || {};
  var CONFIGURED = Boolean(cfg.apiKey && cfg.authDomain && cfg.projectId && cfg.appId);
  var FUNCTIONS_BASE = String(cfg.functionsBaseUrl || (cfg.projectId ? "https://us-central1-" + cfg.projectId + ".cloudfunctions.net" : "")).replace(/\/+$/, "");

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function showMsg(el, type, text, isHtml) {
    if (!el) return;
    el.className = "auth-msg " + (type || "");
    if (isHtml) el.innerHTML = text;
    else el.textContent = text;
  }

  function isStrongPassword(pw) {
    return typeof pw === "string" && pw.length >= 8 && /[a-zA-Z]/.test(pw) && /[0-9]/.test(pw);
  }

  function mapAuthError(err) {
    var code = String(err && err.code || "");
    if (code === "auth/email-already-in-use") return "An account with this email already exists. Switch to Login to sign in.";
    if (code === "auth/invalid-email") return "Please enter a valid email address.";
    if (code === "auth/weak-password") return "Password must be at least 8 characters and include letters and numbers.";
    if (code === "auth/wrong-password") return "Incorrect password. Try again or use Forgot Password.";
    if (code === "auth/user-not-found") return "NOT_FOUND";
    if (code === "auth/invalid-credential") return "INVALID_CRED";
    if (code === "auth/too-many-requests") return "Too many failed attempts. Please wait a few minutes before retrying.";
    return (err && err.message) || "Authentication failed. Please try again.";
  }

  function bindUnconfiguredNewsletter() {
    var form = document.getElementById("newsletter-form");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = form.querySelector(".auth-msg");
      showMsg(msg, "err", "Newsletter backend is not configured yet. Add your Firebase config and deploy Cloud Functions (see FIREBASE_SETUP.md).");
    });
  }

  function bindUnconfiguredAuth() {
    var pane = document.querySelector('[data-acc-pane="auth"]');
    if (!pane) return;
    var notice = document.createElement("div");
    notice.className = "auth-msg";
    notice.style.marginBottom = "12px";
    notice.style.background = "var(--accent-soft)";
    notice.style.color = "var(--ink-primary)";
    notice.innerHTML = "Firebase Authentication is awaiting project credentials in <code>js/firebase-config.js</code> (see <code>FIREBASE_SETUP.md</code>).";
    pane.prepend(notice);

    pane.querySelectorAll(".ap-login, .ap-register, .ap-forgot").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        showMsg(form.querySelector(".auth-msg"), "err", "Live authentication is not connected yet. Configure Firebase credentials in js/firebase-config.js.");
      });
    });
  }

  function bindFreeNewsletterEndpoint() {
    var form = document.getElementById("newsletter-form");
    if (!form) return;
    var endpoint = FUNCTIONS_BASE ? FUNCTIONS_BASE + "/subscribeNewsletter" : "/api/newsletter";
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var emailInput = form.querySelector('input[type="email"]');
      var consentEl = document.getElementById("newsletter-consent");
      var btn = form.querySelector('button[type="submit"]');
      var msg = form.querySelector(".auth-msg");
      var email = String(emailInput && emailInput.value || "").trim().toLowerCase();
      if (!consentEl || !consentEl.checked) {
        showMsg(msg, "err", "Please tick the consent box to receive promotional emails.");
        return;
      }
      btn.disabled = true;
      var prev = btn.textContent;
      btn.textContent = "Subscribing...";
      try {
        var res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email, consentGiven: true })
        });
        var data = await res.json();
        if (res.ok) {
          showMsg(msg, "ok", data.message || "Confirmation email sent. Check your inbox!");
          form.reset();
        } else {
          showMsg(msg, "err", data.error || "Could not complete subscription.");
        }
      } catch {
        showMsg(msg, "err", "Unable to reach the subscription service right now.");
      } finally {
        btn.disabled = false;
        btn.textContent = prev;
      }
    });
  }

  function showSubscriptionBannerFromUrl() {
    var params = new URLSearchParams(window.location.search);
    var subState = params.get("subscription");
    var form = document.getElementById("newsletter-form");
    if (!subState || !form) return;
    var msg = form.querySelector(".auth-msg");
    if (subState === "verified") showMsg(msg, "ok", "Email verified! You are now subscribed to Aura Store updates and offers.");
    if (subState === "unsubscribed") showMsg(msg, "ok", "You have been unsubscribed from Aura Store promotional emails.");
  }

  async function init() {
    showSubscriptionBannerFromUrl();

    if (!CONFIGURED) {
      bindUnconfiguredAuth();
      bindFreeNewsletterEndpoint();
      return;
    }

    var mods = await Promise.all([
      import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"),
      import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js")
    ]);
    var app = mods[0].initializeApp({
      apiKey: cfg.apiKey,
      authDomain: cfg.authDomain,
      projectId: cfg.projectId,
      storageBucket: cfg.storageBucket,
      messagingSenderId: cfg.messagingSenderId,
      appId: cfg.appId
    });
    var auth = mods[1].getAuth(app);
    var db = mods[2].getFirestore(app);

    // Optional Firebase App Check
    if (cfg.appCheckSiteKey) {
      try {
        var ac = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-check.js");
        ac.initializeAppCheck(app, {
          provider: new ac.ReCaptchaV3Provider(cfg.appCheckSiteKey),
          isTokenAutoRefreshEnabled: true
        });
      } catch (err) {
        console.warn("App Check initialization skipped:", err && err.message);
      }
    }

    // 1. Real Newsletter Subscription Form (calls subscribeNewsletter Cloud Function)
    var newsForm = document.getElementById("newsletter-form");
    if (newsForm) {
      newsForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        var emailInput = newsForm.querySelector('input[type="email"]');
        var consentEl = document.getElementById("newsletter-consent");
        var btn = newsForm.querySelector('button[type="submit"]');
        var msg = newsForm.querySelector(".auth-msg");
        var email = String(emailInput && emailInput.value || "").trim().toLowerCase();
        var consentGiven = Boolean(consentEl && consentEl.checked);

        if (!consentGiven) {
          showMsg(msg, "err", "Please tick the consent box to receive promotional emails.");
          return;
        }
        btn.disabled = true;
        var prevLabel = btn.textContent;
        btn.textContent = "Subscribing...";
        try {
          var targetEndpoint = FUNCTIONS_BASE ? FUNCTIONS_BASE + "/subscribeNewsletter" : "/api/newsletter";
          var res = await fetch(targetEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email, consentGiven: true })
          });
          var data = await res.json();
          if (res.ok) {
            showMsg(msg, "ok", data.message || "Confirmation email sent. Check your inbox to verify.");
            newsForm.reset();
          } else {
            showMsg(msg, "err", data.error || "Could not complete subscription.");
          }
        } catch {
          showMsg(msg, "err", "Unable to reach the subscription service. Please try again shortly.");
        } finally {
          btn.disabled = false;
          btn.textContent = prevLabel;
        }
      });
    }

    // 2. Real Firebase Authentication (account.html)
    var authPane = document.querySelector('[data-acc-pane="auth"]');
    if (!authPane) return;

    var statusBanner = document.createElement("div");
    statusBanner.id = "fb-live-session-banner";
    statusBanner.style.marginBottom = "12px";
    authPane.prepend(statusBanner);

    mods[1].onAuthStateChanged(auth, function (user) {
      var greet = document.getElementById("acc-greeting-name");
      var av = document.getElementById("acc-avatar");
      if (user) {
        var display = user.displayName || (user.email ? user.email.split("@")[0] : "Aura Member");
        if (greet) greet.textContent = display;
        if (av) av.textContent = display.slice(0, 1).toUpperCase();
        var verifyNote = user.emailVerified
          ? "Verified"
          : 'Unverified &nbsp;<button type="button" id="fb-resend-verify" class="remove-btn" style="font-size:0.74rem;">Resend email</button>';
        showMsg(
          statusBanner,
          user.emailVerified ? "ok" : "",
          "Signed in as <strong>" + esc(user.email) + "</strong> (" + verifyNote + ') &nbsp;<button type="button" id="fb-signout-btn" class="remove-btn" style="font-size:0.74rem;">Sign out</button>',
          true
        );
        document.getElementById("fb-signout-btn")?.addEventListener("click", function () {
          mods[1].signOut(auth);
          document.querySelectorAll('input[type="password"]').forEach(function (el) { el.value = ""; });
        });
        document.getElementById("fb-resend-verify")?.addEventListener("click", async function () {
          try {
            await mods[1].sendEmailVerification(user);
            showMsg(statusBanner, "ok", "Verification email resent to " + user.email + ".");
          } catch (err) {
            showMsg(statusBanner, "err", mapAuthError(err));
          }
        });
      } else {
        showMsg(statusBanner, "", "");
      }
    });

    // Sign Up
    var regForm = authPane.querySelector(".ap-register");
    regForm?.addEventListener("submit", async function (e) {
      e.preventDefault();
      var email = document.getElementById("rg-em").value.trim().toLowerCase();
      var pwEl = document.getElementById("rg-pw");
      var pw = pwEl.value;
      var msg = regForm.querySelector(".auth-msg");
      if (!isStrongPassword(pw)) {
        showMsg(msg, "err", "Password must be at least 8 characters and include letters and numbers.");
        return;
      }
      try {
        var cred = await mods[1].createUserWithEmailAndPassword(auth, email, pw);
        pwEl.value = "";
        await mods[1].sendEmailVerification(cred.user);
        await mods[2].setDoc(mods[2].doc(db, "users", cred.user.uid), {
          fullName: email.split("@")[0].slice(0, 120),
          newsletterOptIn: false,
          createdAt: mods[2].serverTimestamp(),
          updatedAt: mods[2].serverTimestamp()
        }, { merge: true });
        showMsg(msg, "ok", "Account created! Check your email inbox to verify your address.");
      } catch (err) {
        showMsg(msg, "err", mapAuthError(err));
      }
    });

    // Login (never auto-creates accounts)
    var loginForm = authPane.querySelector(".ap-login");
    loginForm?.addEventListener("submit", async function (e) {
      e.preventDefault();
      var email = document.getElementById("li-em").value.trim().toLowerCase();
      var pwEl = document.getElementById("li-pw");
      var pw = pwEl.value;
      var msg = loginForm.querySelector(".auth-msg");
      try {
        var cred = await mods[1].signInWithEmailAndPassword(auth, email, pw);
        pwEl.value = "";
        if (!cred.user.emailVerified) {
          showMsg(msg, "", "Signed in. Please verify your email address for full account security.");
        } else {
          showMsg(msg, "ok", "Signed in successfully.");
        }
      } catch (err) {
        var mapped = mapAuthError(err);
        if (mapped === "NOT_FOUND" || mapped === "INVALID_CRED") {
          showMsg(msg, "err", 'Invalid email or password. New to Aura Store? <label for="at-register" style="text-decoration:underline;cursor:pointer;font-weight:700;">Create an account</label>.', true);
        } else {
          showMsg(msg, "err", mapped);
        }
      }
    });

    // Forgot Password
    var forgotForm = authPane.querySelector(".ap-forgot");
    forgotForm?.addEventListener("submit", async function (e) {
      e.preventDefault();
      var email = document.getElementById("fp-em").value.trim().toLowerCase();
      var msg = forgotForm.querySelector(".auth-msg");
      try {
        await mods[1].sendPasswordResetEmail(auth, email);
        showMsg(msg, "ok", "If an account exists for that email, a password reset link has been sent.");
      } catch (err) {
        showMsg(msg, "err", mapAuthError(err));
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
