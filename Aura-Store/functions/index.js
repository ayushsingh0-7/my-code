/**
 * Aura Store — Firebase Cloud Functions v2
 * - subscribeNewsletter: double opt-in consent, duplicate prevention (SHA-256 doc ID), rate limit, confirmation email
 * - verifySubscription: verifies SHA-256 token hash & activates marketing subscription
 * - unsubscribeNewsletter: verifies token hash & revokes marketing consent immediately
 * - sendPromotionalEmail: admin-only custom claim endpoint; sends only to verified + consented subscribers
 * - setUserRole: admin-only custom claim assignment with immutable audit log
 *
 * Secrets (configured via `firebase functions:secrets:set`):
 *   RESEND_API_KEY, EMAIL_FROM, SITE_BASE_URL
 */
const crypto = require("crypto");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { onRequest, onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret, defineString } = require("firebase-functions/params");

initializeApp();
const db = getFirestore();

const RESEND_API_KEY = defineSecret("RESEND_API_KEY");
const EMAIL_FROM = defineString("EMAIL_FROM", { default: "Aura Store <no-reply@example.com>" });
const SITE_BASE_URL = defineString("SITE_BASE_URL", { default: "https://aura-store-tan.vercel.app" });

const ALLOWED_ORIGINS = [
  "https://aura-store-tan.vercel.app",
  "https://ayushsingh0-7.github.io"
];

function sha256(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

function escHtml(v) {
  return String(v == null ? "" : v)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function applyCors(req, res) {
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Firebase-AppCheck");
  res.setHeader("Vary", "Origin");
  res.setHeader("X-Content-Type-Options", "nosniff");
}

async function sendViaResend({ apiKey, to, subject, html, headers = {} }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: EMAIL_FROM.value(),
      to: [to],
      subject,
      html,
      headers
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Email provider error (${res.status}): ${errText.slice(0, 180)}`);
  }
  return await res.json();
}

// Simple Firestore-backed rate limit (5 requests / 10 min per IP hash)
async function checkRateLimit(bucket, ip, maxCount = 5, windowMs = 600_000) {
  const id = `${bucket}_${sha256(ip || "unknown").slice(0, 24)}`;
  const ref = db.collection("_rateLimits").doc(id);
  const now = Date.now();
  return await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.exists ? snap.data() : null;
    if (!data || now > data.resetAt) {
      tx.set(ref, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (data.count >= maxCount) return false;
    tx.update(ref, { count: data.count + 1 });
    return true;
  });
}

/* --------------------------------------------------------------------------
   1. Subscribe to Newsletter & Promotional Offers (Double Opt-In)
   -------------------------------------------------------------------------- */
exports.subscribeNewsletter = onRequest(
  { secrets: [RESEND_API_KEY], maxInstances: 10 },
  async (req, res) => {
    applyCors(req, res);
    if (req.method === "OPTIONS") return res.status(204).send("");
    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });

    const ip = String(req.headers["x-forwarded-for"] || req.ip || "").split(",")[0].trim();
    const allowed = await checkRateLimit("newsletter", ip, 5, 600_000);
    if (!allowed) return res.status(429).json({ error: "Too many subscription requests. Please try again shortly." });

    const email = String(req.body?.email || "").trim().toLowerCase();
    const consentGiven = req.body?.consentGiven === true;
    if (!isValidEmail(email)) return res.status(400).json({ error: "Enter a valid email address." });
    if (!consentGiven) {
      return res.status(400).json({ error: "Explicit marketing consent is required to subscribe." });
    }

    const emailHash = sha256(email);
    const subRef = db.collection("subscriptions").doc(emailHash);
    const existing = await subRef.get();
    if (existing.exists && existing.data().status === "active" && existing.data().verified) {
      return res.status(409).json({ error: "This email is already subscribed and verified." });
    }

    const verifyToken = crypto.randomBytes(24).toString("hex");
    const unsubToken = crypto.randomBytes(24).toString("hex");
    const now = FieldValue.serverTimestamp();

    await subRef.set({
      email,
      emailHash,
      status: "pending_verification",
      verified: false,
      consentGiven: true,
      consentTimestamp: now,
      consentSource: "aura-store-newsletter-form",
      preferences: {
        offers: true,
        newProducts: true,
        storeUpdates: true
      },
      verificationTokenHash: sha256(verifyToken),
      unsubscribeTokenHash: sha256(unsubToken),
      createdAt: existing.exists ? existing.data().createdAt : now,
      updatedAt: now
    });

    const projectId = process.env.GCLOUD_PROJECT || process.env.FIREBASE_CONFIG && JSON.parse(process.env.FIREBASE_CONFIG).projectId;
    const region = process.env.FUNCTION_REGION || "us-central1";
    const fnBase = `https://${region}-${projectId}.cloudfunctions.net`;
    const verifyUrl = `${fnBase}/verifySubscription?id=${emailHash}&token=${verifyToken}`;
    const unsubUrl = `${fnBase}/unsubscribeNewsletter?id=${emailHash}&token=${unsubToken}`;

    await sendViaResend({
      apiKey: RESEND_API_KEY.value(),
      to: email,
      subject: "Confirm your Aura Store subscription",
      headers: { "List-Unsubscribe": `<${unsubUrl}>` },
      html: `
        <div style="font-family:-apple-system,Segoe UI,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#121417;">
          <h2 style="margin-bottom:8px;">Confirm your Aura Store subscription</h2>
          <p>Thanks for opting in to Aura Store launch alerts, exclusive discounts, and product updates.</p>
          <p style="margin:24px 0;">
            <a href="${escHtml(verifyUrl)}" style="background:#121417;color:#ffffff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600;">Verify Email Address</a>
          </p>
          <p style="font-size:12px;color:#666;">If you didn't request this, ignore this email or <a href="${escHtml(unsubUrl)}">unsubscribe immediately</a>.</p>
        </div>`
    });

    return res.status(201).json({
      ok: true,
      message: "Confirmation email sent. Please verify your inbox to activate promotional updates."
    });
  }
);

/* --------------------------------------------------------------------------
   2. Verify Newsletter Subscription
   -------------------------------------------------------------------------- */
exports.verifySubscription = onRequest(async (req, res) => {
  const id = String(req.query.id || "").trim();
  const token = String(req.query.token || "").trim();
  if (!/^[a-f0-9]{64}$/.test(id) || !/^[a-f0-9]{48}$/.test(token)) {
    return res.status(400).send("Invalid verification link.");
  }

  const ref = db.collection("subscriptions").doc(id);
  const snap = await ref.get();
  if (!snap.exists || snap.data().verificationTokenHash !== sha256(token)) {
    return res.status(400).send("Verification link is invalid or expired.");
  }

  await ref.update({
    verified: true,
    status: "active",
    verifiedAt: FieldValue.serverTimestamp(),
    verificationTokenHash: FieldValue.delete(),
    updatedAt: FieldValue.serverTimestamp()
  });
  return res.redirect(`${SITE_BASE_URL.value()}/?subscription=verified`);
});

/* --------------------------------------------------------------------------
   3. Unsubscribe (One-Click RFC-compliant)
   -------------------------------------------------------------------------- */
exports.unsubscribeNewsletter = onRequest(async (req, res) => {
  const id = String(req.query.id || "").trim();
  const token = String(req.query.token || "").trim();
  if (!/^[a-f0-9]{64}$/.test(id) || !/^[a-f0-9]{48}$/.test(token)) {
    return res.status(400).send("Invalid unsubscribe link.");
  }

  const ref = db.collection("subscriptions").doc(id);
  const snap = await ref.get();
  if (!snap.exists || snap.data().unsubscribeTokenHash !== sha256(token)) {
    return res.status(400).send("Unsubscribe link is invalid.");
  }

  await ref.update({
    status: "unsubscribed",
    consentGiven: false,
    unsubscribedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp()
  });
  return res.redirect(`${SITE_BASE_URL.value()}/?subscription=unsubscribed`);
});

/* --------------------------------------------------------------------------
   4. Send Promotional Email (ADMIN Custom Claim Required)
   -------------------------------------------------------------------------- */
exports.sendPromotionalEmail = onCall(
  { secrets: [RESEND_API_KEY], enforceAppCheck: true },
  async (request) => {
    if (!request.auth || request.auth.token.admin !== true) {
      throw new HttpsError("permission-denied", "Admin privileges required.");
    }
    const subject = String(request.data?.subject || "").trim().slice(0, 140);
    const message = String(request.data?.message || "").trim().slice(0, 4000);
    if (!subject || !message) {
      throw new HttpsError("invalid-argument", "Subject and message are required.");
    }

    const snap = await db.collection("subscriptions")
      .where("status", "==", "active")
      .where("verified", "==", true)
      .where("consentGiven", "==", true)
      .get();

    let sent = 0;
    for (const doc of snap.docs) {
      const sub = doc.data();
      try {
        await sendViaResend({
          apiKey: RESEND_API_KEY.value(),
          to: sub.email,
          subject,
          html: `<div style="font-family:-apple-system,Segoe UI,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#121417;">${escHtml(message).replace(/\n/g, "<br />")}</div>`
        });
        sent += 1;
      } catch (err) {
        console.error("Promo email failed for doc", doc.id, err.message);
      }
    }

    await db.collection("adminAuditLogs").add({
      actorUid: request.auth.uid,
      action: "sendPromotionalEmail",
      subject,
      recipientsSent: sent,
      createdAt: FieldValue.serverTimestamp()
    });
    return { ok: true, recipientsSent: sent };
  }
);

/* --------------------------------------------------------------------------
   5. Assign / Revoke Admin Role (ADMIN Custom Claim Required)
   -------------------------------------------------------------------------- */
exports.setUserRole = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth || request.auth.token.admin !== true) {
    throw new HttpsError("permission-denied", "Admin privileges required.");
  }
  const targetUid = String(request.data?.uid || "").trim();
  const makeAdmin = Boolean(request.data?.admin);
  if (!targetUid) throw new HttpsError("invalid-argument", "Target user UID required.");

  await getAuth().setCustomUserClaims(targetUid, { admin: makeAdmin });
  await db.collection("adminAuditLogs").add({
    actorUid: request.auth.uid,
    action: "setUserRole",
    targetUid,
    admin: makeAdmin,
    createdAt: FieldValue.serverTimestamp()
  });
  return { ok: true, targetUid, admin: makeAdmin };
});
