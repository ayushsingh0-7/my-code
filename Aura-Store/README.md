# Aura Store

A modern, responsive e-commerce storefront featuring electronics, fashion, beauty, home appliances, and everyday essentials priced in Indian Rupees (`₹`).

## Live Links
- **Production (Vercel):** https://aura-store-tan.vercel.app
- **Static Mirror (GitHub Pages):** https://ayushsingh0-7.github.io/my-code/Aura-Store/

## Architecture
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`Aura-Store/`)
- **Auth & Database:** Supabase Auth (PKCE, Email Verification, Google OAuth, Password Recovery) + PostgreSQL with strict Row Level Security (RLS) across 21 normalized tables
- **RBAC:** Guest, Customer, Support, Manager, Admin (enforced via `public.user_roles`, `app_private` helpers, and Edge Functions)
- **Payments:** Razorpay server-side order creation, HMAC-SHA256 signature verification, and deduplicated webhooks via Supabase Edge Functions (zero manual UPI/UTR handling, zero card/CVV storage)
- **Staff Console:** `admin.html` (role-gated, server-enforced via `admin-ops` Edge Function)

## Structure
```text
Aura-Store/
├── ./ (index.html)       # Home storefront
├── categories.html       # 20 departments
├── product.html          # Product details & PIN check
├── search.html           # Search & smart filters
├── cart.html             # Cart, coupons & Razorpay checkout
├── account.html          # Account, addresses, orders & auth
├── admin.html            # Staff/Admin console (RBAC-protected)
├── js/                   # Catalog, app, monitoring, Supabase auth & admin
├── css/styles.css        # Design system & responsive layout
├── assets/images/        # Studio & per-color product photography
├── supabase/             # 4 migrations, RLS verification suite & 4 Edge Functions
├── .env.example          # Variable names only
├── robots.txt / sitemap.xml
└── SUPABASE_SETUP.md     # Deployment & dashboard checklist
```

## Setup
See [SUPABASE_SETUP.md](SUPABASE_SETUP.md) for migration, Auth provider, Edge Function deployment, and secret configuration steps.
