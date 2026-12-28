# Aura Store — Supabase Security, RBAC, Auth & Edge Functions Setup

This storefront is hosted on **GitHub Pages** (`https://ayushsingh0-7.github.io/my-code/Aura-Store/`), so **only public Supabase publishable credentials** may appear in browser code (`js/supabase-config.js`). All privileged operations run inside **Supabase Edge Functions** and PostgreSQL **Row Level Security (RLS)**.

---

## 1. Apply Database Migrations

In your Supabase project (**SQL Editor** or via CLI `supabase db push`), run in order:
1. `supabase/migrations/202612280001_schema_and_rbac.sql` — 17 normalized tables, integer minor units (`bigint` paise), enums, triggers, `app_private` helper schema.
2. `supabase/migrations/202612280002_rls_policies.sql` — strict RLS on **every** public table, explicit `TO anon`/`TO authenticated`, `(select auth.uid())`, `USING` + `WITH CHECK`.
3. `supabase/migrations/202612280003_storage_and_views.sql` — `security_invoker` catalog view & Storage policies (`product-media`, `review-media`).

Run RLS verification tests locally:
```bash
psql "$DATABASE_URL" -f supabase/tests/rls_verification.sql
```

---

## 2. Configure Supabase Auth (Dashboard Settings)

- **Authentication → URL Configuration:**
  - Site URL: `https://ayushsingh0-7.github.io/my-code/Aura-Store/`
  - Redirect URLs:
    - `https://ayushsingh0-7.github.io/my-code/Aura-Store/account.html`
    - `https://ayushsingh0-7.github.io/my-code/Aura-Store/account.html#auth`
    - `https://aura-store-tan.vercel.app/account.html#auth`
- **Authentication → Providers:**
  - Enable **Email** with **Confirm email** ON (email verification required).
  - Enable **Google** with your Google Cloud OAuth Client ID & Secret.
- **Authentication → Attack Protection:**
  - Enable **Cloudflare Turnstile** (or hCaptcha) and set `TURNSTILE_SECRET_KEY` in Edge Function secrets.
  - Set minimum password length to `8+` and enable leaked-password protection.
  - Shorten JWT expiry to `3600s` (1 hour) with refresh-token rotation enabled.

---

## 3. Deploy Edge Functions & Set Secrets

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF

supabase secrets set \
  ALLOWED_ORIGINS="https://ayushsingh0-7.github.io,https://aura-store-tan.vercel.app" \
  RAZORPAY_KEY_ID="rzp_live_or_test_xxx" \
  RAZORPAY_KEY_SECRET="your-razorpay-secret" \
  RAZORPAY_WEBHOOK_SECRET="your-webhook-secret" \
  TURNSTILE_SECRET_KEY="optional-turnstile-secret"

supabase functions deploy create-order
supabase functions deploy verify-payment
supabase functions deploy razorpay-webhook --no-verify-jwt
supabase functions deploy admin-ops
```

Configure Razorpay webhook URL to:
`https://YOUR_PROJECT_REF.supabase.co/functions/v1/razorpay-webhook`

---

## 4. Connect Frontend (`js/supabase-config.js`)

Set ONLY your public values in `js/supabase-config.js`:
- `supabaseUrl`: `https://YOUR_PROJECT_REF.supabase.co`
- `supabasePublishableKey`: `sb_publishable_...` (NEVER `service_role`!)

---

## 5. Promote Your First Admin (SQL Editor)

Never expose role changes in frontend code. Run once in SQL Editor as database owner:
```sql
insert into public.user_roles (user_id, role)
select id, 'admin'::public.app_role from auth.users where email = 'YOUR_EMAIL@example.com'
on conflict do nothing;
```

---

## 6. Hosting Note (GitHub Pages HTTP Headers)

GitHub Pages does **not** allow custom HTTP response headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options`). HTTPS is enforced automatically by GitHub Pages, while Edge Functions return `X-Content-Type-Options: nosniff` and strict CORS allowlists. For full custom security headers, deploy the frontend via Vercel or Cloudflare Pages.
