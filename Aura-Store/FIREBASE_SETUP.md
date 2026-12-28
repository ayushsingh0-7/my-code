# Aura Store — 100% Free Tier Setup (No Credit Card Required)

This stack runs **completely free** — no Firebase Blaze plan required:

| Service | Free Plan | Used For |
|---|---|---|
| **Vercel Hobby** | Free forever | Hosting + free `/api/newsletter` serverless function |
| **Firebase Spark** | Free (no card) | Firebase Authentication (Email/Password, 50K MAU) + Cloud Firestore (1 GiB) + Rules + App Check |
| **Resend Free** | 3,000 emails/mo | Sending confirmation & promotional emails via `/api/newsletter` |

> Firebase **Cloud Functions** (`functions/`) require the paid Blaze plan, so they are **optional**. By default, Aura Store uses the **free** Vercel endpoint **`/api/newsletter`** (`api/newsletter.js`).

---

## 1. Enable Free Firebase Auth & Firestore (Spark Plan — 2 min)
1. Go to [console.firebase.google.com](https://console.firebase.google.com) → create a project (stay on **Spark / Free**).
2. Enable **Authentication → Sign-in method → Email/Password**.
3. Add `aura-store-tan.vercel.app` and `ayushsingh0-7.github.io` under **Authentication → Settings → Authorized domains**.
4. Create **Cloud Firestore** → paste `firestore.rules` into the **Rules** tab and click **Publish**.
5. Copy your public Web App config into `js/firebase-config.js` (safe to commit — Firebase Web IDs are public).

## 2. Enable Free Email Sending (Resend — 2 min)
1. Create a free account at [resend.com](https://resend.com) (no credit card required).
2. Create an API key (`re_...`).
3. In **Vercel → `aura-store` → Settings → Environment Variables**, add:
   - `RESEND_API_KEY` = your Resend API key
   - `EMAIL_FROM` = `Aura Store <onboarding@resend.dev>` *(free testing sender, or your own verified domain)*
   - `SITE_BASE_URL` = `https://aura-store-tan.vercel.app`
4. Redeploy `aura-store` on Vercel.

---

## Security Notes
- Never commit `RESEND_API_KEY` or service-account JSON files to GitHub.
- `firestore.rules` blocks direct client access to `subscriptions`, `orders`, and `adminAuditLogs` and prevents users from modifying roles.
- `/api/newsletter` enforces explicit consent, email validation, IP rate limiting, and per-instance deduplication without exposing API keys.
