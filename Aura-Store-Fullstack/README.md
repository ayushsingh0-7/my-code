# Aura Store — Full-Stack Public Deployment (Vercel + Supabase + Firebase Auth + UPI)

Production-ready e-commerce storefront hosted publicly on **Vercel** with:
- **Database:** **Supabase (PostgreSQL)** — `supabase/schema.sql` (`users`, `orders`, `addresses`, `wishlists` with RLS)
- **Authentication:** **Firebase Auth** (Google Sign-In, Microsoft Sign-In, Email/Password, Registration, Forgot Password) verified server-side via `firebase-admin`
- **Payments:** Direct NPCI **UPI** payment intent & scannable QR code addressed to **`[REMOVED-UPI]`** + UTR reference tracking

---

## 1. Set Up Supabase Database (PostgreSQL)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the contents of [supabase/schema.sql](supabase/schema.sql), and click **Run**.
3. Copy from **Project Settings → API**:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` *(server-only secret — never expose to frontend)*

---

## 2. Set Up Firebase Authentication

1. Create a free project at [console.firebase.google.com](https://console.firebase.google.com).
2. Go to **Authentication → Sign-in method** and enable:
   - **Email/Password**
   - **Google**
   - **Microsoft**
3. Under **Authentication → Settings → Authorized domains**, add your public Vercel domain (e.g., `aura-store-xxx.vercel.app`).
4. Under **Project settings → General → Your apps → Web app**, copy:
   - `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID`
5. Under **Project settings → Service accounts → Generate new private key**, paste the single-line JSON into `FIREBASE_SERVICE_ACCOUNT_JSON`.

---

## 3. Environment Variables in Vercel

Set these in **Vercel Project Settings → Environment Variables** for public production hosting:
- `NODE_ENV=production`
- `UPI_VPA=[REMOVED-UPI]`
- `UPI_PAYEE_NAME=Aura Store`
- `PUBLIC_BASE_URL=https://<your-vercel-domain>.vercel.app`
- `SESSION_SECRET=<64-char random hex string>`
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID`
- `FIREBASE_SERVICE_ACCOUNT_JSON`

---

## 4. Payment Verification Note

Direct `upi://pay` links and generated QR codes pay **`[REMOVED-UPI]`** directly with zero gateway fee. Automatic real-time settlement verification requires a licensed payment gateway webhook (e.g., Razorpay, Cashfree, or PhonePe PG); without one, customers submit their 12-digit UTR and orders are saved in Supabase with status `UTR_SUBMITTED_PENDING_VERIFICATION`.
