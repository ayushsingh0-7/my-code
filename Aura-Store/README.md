# Aura Store

A responsive e-commerce storefront for electronics, audio, fashion, beauty, home appliances, and everyday essentials priced in Indian Rupees (`₹`).

## Live Links
- **Production (Vercel):** https://aura-store-tan.vercel.app/
- **Mirror (GitHub Pages):** https://ayushsingh0-7.github.io/my-code/Aura-Store/

## Features
- **Catalogue & Categories:** 20 departments with 74 products in INR (`₹`), variant selectors (colour, storage, size), stock indicators, and PIN code delivery checks.
- **Search, Filters & Sorting:** Live suggestions, category/brand/price/rating filters, removable filter chips, and sorting (`Featured`, `Price`, `Discount`, `Rating`).
- **Cart, Wishlist & Compare:** Persistent browser cart and wishlist, quantity steppers, coupon engine (`AURA10`, `FESTIVE500`, `WELCOME15`), and side-by-side comparison (up to 3 items).
- **Light & Dark Mode:** Zero-flash theme switcher with system preference detection, `localStorage` persistence, and contrast-checked palettes across every page.
- **Authentication & Backend Config:** Firebase Auth (`aura-store-web-07-e2cc1`) with Email/Password & Google Sign-In, Firestore Security Rules, Cloud Functions v2 for double opt-in newsletter emails, plus Supabase PostgreSQL migrations, RLS policies, and Razorpay Edge Functions.

## Structure
```text
Aura-Store/
├── index.html            # Home storefront
├── categories.html       # Category browser
├── product.html          # Product detail & PIN checker
├── search.html           # Search & filters
├── cart.html             # Cart, coupons & checkout
├── account.html          # Account, addresses, orders & auth
├── admin.html            # Role-gated staff console
├── order-success.html    # Order confirmation view
├── css/styles.css        # Design system, Light & Dark modes
├── js/                   # Catalog, app, theme, Firebase, Supabase, admin
├── assets/images/        # Studio & per-colour product images
├── functions/            # Firebase Cloud Functions (newsletter & admin)
├── supabase/             # SQL migrations, RLS tests & Edge Functions
├── firestore.rules       # Least-privilege Firestore security rules
├── vercel.json           # Clean URLs, redirects & HTTP security headers
├── robots.txt / sitemap.xml
├── FIREBASE_SETUP.md     # Firebase deployment & secrets checklist
└── SUPABASE_SETUP.md     # Supabase deployment & secrets checklist
```

## Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Auth & Data:** Firebase Auth & Firestore (`aura-store-web-07-e2cc1`), Supabase SQL/RLS templates
- **Hosting:** Vercel & GitHub Pages
