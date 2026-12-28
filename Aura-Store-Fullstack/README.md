# Aura Store — Full-Stack Edition (Node.js + UPI + Google & Microsoft OAuth)

This folder is the **separate full-stack deployment** of Aura Store. It keeps the static GitHub Pages storefront (`../Aura-Store`) untouched while adding a real Node.js + Express backend for:

1. **Direct NPCI UPI payment intent & QR generation** addressed to **`[REMOVED-UPI]`** (`POST /api/orders/upi-intent`)
2. **UTR / transaction reference submission & order tracking** (`POST /api/orders/:id/utr`, `GET /api/orders/:id`)
3. **Real Google OAuth 2.0 login** (`GET /auth/google`, `GET /auth/google/callback`)
4. **Real Microsoft Entra ID OAuth 2.0 login** (`GET /auth/microsoft`, `GET /auth/microsoft/callback`)
5. **Signed HTTP-only session cookies** (`GET /auth/me`, `POST /auth/logout`)

> **Important honesty note:**
> - **GitHub Pages** only serves static HTML/CSS/JS — it cannot execute `server.js`. Deploy this folder to a free Node.js host such as **Render**, **Railway**, or **Fly.io** to make the backend live.
> - **UPI verification:** Opening the NPCI `upi://pay` link or scanning the generated QR pays `[REMOVED-UPI]` directly, **without** a payment gateway fee. Automatic settlement confirmation requires a licensed gateway webhook (e.g., Razorpay/Cashfree/PhonePe PG); otherwise, customers submit their 12-digit UTR for manual reconciliation.
> - **OAuth credentials:** You must register your own Google Cloud Console and Microsoft Entra ID apps and place their IDs/secrets in `server/.env`. Never commit `.env` to Git.

---

## Quick Start (Local)

```bash
cd server
npm install
cp .env.example .env
# Edit .env with your SESSION_SECRET, Google OAuth, and Microsoft OAuth credentials
npm start
```

Open `http://localhost:4000`.

Check health status:
```bash
curl http://localhost:4000/api/health
```

---

## Google OAuth 2.0 Setup

1. Open [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
2. Create an **OAuth 2.0 Client ID** (Web application).
3. Add **Authorized redirect URI**:
   - Local: `http://localhost:4000/auth/google/callback`
   - Production: `https://<your-render-or-railway-domain>/auth/google/callback`
4. Copy the Client ID and Client Secret into `server/.env`:
   ```env
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   ```

---

## Microsoft Entra ID OAuth 2.0 Setup

1. Open [Microsoft Entra / Azure Portal](https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade).
2. Register a new application (**Accounts in any organizational directory and personal Microsoft accounts**).
3. Add **Redirect URI** (Web):
   - Local: `http://localhost:4000/auth/microsoft/callback`
   - Production: `https://<your-render-or-railway-domain>/auth/microsoft/callback`
4. Create a **Client Secret** under *Certificates & secrets*.
5. Copy values into `server/.env`:
   ```env
   MICROSOFT_CLIENT_ID=...
   MICROSOFT_CLIENT_SECRET=...
   MICROSOFT_TENANT=common
   ```

---

## Deploy Free on Vercel (Recommended)

This folder is pre-configured for **Vercel** with `vercel.json`, root `package.json`, `public/` static CDN output, and serverless Express entry point `api/index.js`.

1. Push to GitHub (already located in `Aura-Store-Fullstack/` on `ayushsingh0-7/my-code`).
2. Go to [vercel.com/new](https://vercel.com/new) and import `ayushsingh0-7/my-code`.
3. Configure the project:
   - **Root Directory:** `Aura-Store-Fullstack`
   - **Framework Preset:** `Other`
   - **Install Command:** `npm install` (default)
   - **Output Directory:** `public` (also pinned in `vercel.json`)
4. Add **Environment Variables** in Vercel Project Settings → *Environment Variables*:
   - `NODE_ENV` = `production`
   - `SESSION_SECRET` = a long random string
   - `UPI_VPA` = `[REMOVED-UPI]`
   - `UPI_PAYEE_NAME` = `Aura Store`
   - `PUBLIC_BASE_URL` = `https://<your-project>.vercel.app`
   - `GOOGLE_CLIENT_ID` = *(from Google Cloud Console)*
   - `GOOGLE_CLIENT_SECRET` = *(from Google Cloud Console)*
   - `MICROSOFT_CLIENT_ID` = *(from Microsoft Entra ID)*
   - `MICROSOFT_CLIENT_SECRET` = *(from Microsoft Entra ID)*
   - `MICROSOFT_TENANT` = `common`
5. Click **Deploy**.
6. Update your Google & Microsoft OAuth redirect URIs to:
   - `https://<your-project>.vercel.app/auth/google/callback`
   - `https://<your-project>.vercel.app/auth/microsoft/callback`

> **Vercel persistence note:** On Vercel Serverless Functions, the filesystem is read-only except `/tmp` (which resets across cold starts). `server/server.js` automatically switches to `/tmp/aura-store-data` when `process.env.VERCEL` is set so UPI intent creation & UTR recording work without crashing; for permanent order storage across deployments, connect a database such as Vercel Postgres, Neon, Supabase, or MongoDB Atlas.

---

## Alternative: Deploy on Render

1. Create a **New Web Service** on [Render](https://render.com) from `ayushsingh0-7/my-code`.
2. **Root Directory:** `Aura-Store-Fullstack/server`
3. **Build Command:** `npm install` | **Start Command:** `npm start`
4. Add the same environment variables listed above and update your OAuth redirect URIs.
