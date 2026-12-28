/**
 * Aura Store — Public Supabase Frontend Configuration (GitHub Pages Safe)
 *
 * SECURITY RULE:
 *  - Place ONLY your public Supabase Project URL and PUBLISHABLE key below.
 *  - NEVER put service_role keys, Razorpay secret keys, or webhook secrets here.
 */
window.AURA_SUPABASE_CONFIG = {
  supabaseUrl: "",            // e.g. "https://YOUR_PROJECT_REF.supabase.co"
  supabasePublishableKey: "", // e.g. "sb_publishable_..." (public, safe with RLS)
  turnstileSiteKey: "",       // optional Cloudflare Turnstile public site key
  sentryDsn: "",              // optional Sentry public DSN
  allowedRedirectOrigins: [
    "https://ayushsingh0-7.github.io",
    "https://aura-store-tan.vercel.app"
  ]
};
