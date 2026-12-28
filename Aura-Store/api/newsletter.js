/**
 * Aura Store — Free Vercel Serverless Newsletter Endpoint (/api/newsletter)
 * Zero Firebase Blaze plan required! Runs on Vercel Hobby (free) + Resend Free (3,000 emails/mo).
 *
 * Vercel Environment Variables (never committed to Git):
 *   RESEND_API_KEY   - Free API key from resend.com
 *   EMAIL_FROM       - e.g. "Aura Store <onboarding@resend.dev>" (free testing) or your verified domain
 *   SITE_BASE_URL    - e.g. "https://aura-store-tan.vercel.app"
 */
const crypto = require("crypto");

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

function escHtml(v) {
  return String(v == null ? "" : v)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// Lightweight per-instance rate limiter (5 requests / 10 min per IP hash)
const buckets = new Map();
function allowRate(ip) {
  const key = crypto.createHash("sha256").update(String(ip || "unknown")).digest("hex").slice(0, 16);
  const now = Date.now();
  const prev = buckets.get(key);
  if (!prev || now > prev.resetAt) {
    if (buckets.size > 1000) buckets.clear();
    buckets.set(key, { count: 1, resetAt: now + 600_000 });
    return true;
  }
  prev.count += 1;
  return prev.count <= 5;
}

// Per-instance duplicate guard (use Firestore/Supabase for durable global dedup across cold starts)
const seen = new Set();

module.exports = async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  if (!allowRate(ip)) {
    return res.status(429).json({ error: "Too many subscription requests. Please try again later." });
  }

  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const fromEmail = (process.env.EMAIL_FROM || "Aura Store <onboarding@resend.dev>").trim();
  const baseUrl = (process.env.SITE_BASE_URL || "https://aura-store-tan.vercel.app").replace(/\/+$/, "");

  if (!apiKey) {
    return res.status(503).json({
      error: "Email delivery is not configured yet. Add your free RESEND_API_KEY in Vercel Environment Variables."
    });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const email = String(body?.email || "").trim().toLowerCase();
  const consentGiven = body?.consentGiven === true;

  if (!isValidEmail(email)) return res.status(400).json({ error: "Enter a valid email address." });
  if (!consentGiven) return res.status(400).json({ error: "Explicit consent is required to subscribe." });

  const emailHash = crypto.createHash("sha256").update(email).digest("hex");
  if (seen.has(emailHash)) {
    return res.status(409).json({ error: "This email was already submitted recently." });
  }

  try {
    const emailRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject: "Welcome to Aura Store — Subscription Confirmed",
        html: `
          <div style="font-family:-apple-system,Segoe UI,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#121417;">
            <h2 style="margin-bottom:8px;">You're subscribed to Aura Store</h2>
            <p>Thank you for consenting to receive launch alerts, seasonal offers, and store updates.</p>
            <p style="margin:20px 0;">
              <a href="${escHtml(baseUrl)}" style="background:#121417;color:#ffffff;padding:11px 20px;border-radius:999px;text-decoration:none;font-weight:600;">Visit Aura Store</a>
            </p>
            <p style="font-size:12px;color:#666;">If you did not subscribe, simply reply to unsubscribe or ignore this message.</p>
          </div>`
      })
    });

    if (!emailRes.ok) {
      const text = await emailRes.text();
      console.error("Resend error:", emailRes.status, text.slice(0, 180));
      return res.status(502).json({ error: "Email delivery service rejected the request." });
    }

    seen.add(emailHash);
    return res.status(201).json({
      ok: true,
      message: "Confirmation email sent! Check your inbox for Aura Store updates."
    });
  } catch (err) {
    console.error("newsletter endpoint error:", err.message);
    return res.status(500).json({ error: "Could not send confirmation email right now." });
  }
};
