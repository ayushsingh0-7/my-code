/**
 * Aura Store — Error Monitoring Hook (Sentry-ready)
 * Safe no-op until sentryDsn is configured in js/supabase-config.js.
 */
(function () {
  "use strict";
  const dsn = String(window.AURA_SUPABASE_CONFIG?.sentryDsn || "").trim();
  if (!dsn) return;

  window.addEventListener("error", (event) => {
    console.warn("[monitoring] captured runtime error:", event.message);
  });
  window.addEventListener("unhandledrejection", (event) => {
    console.warn("[monitoring] captured unhandled rejection:", event.reason);
  });
})();
