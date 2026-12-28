# Aura Store

A modern, responsive e-commerce storefront featuring curated electronics, fashion, beauty, home appliances, and everyday essentials priced in Indian Rupees (`₹`).

## Live Links
- **Website (Vercel):** https://aura-store-tan.vercel.app
- **Mirror (GitHub Pages):** https://ayushsingh0-7.github.io/my-code/Aura-Store/

## Key Features
- **20 Categories & 74+ Products** with INR (`₹`) pricing, MRP discounts, and real per-color product variants.
- **Shopping Cart & Wishlist** with persistent browser storage, quantity controls, product comparison (up to 3 items), and coupons (`AURA10`, `FESTIVE500`, `WELCOME15`).
- **Search & Filters** with live suggestions, removable filter chips, price slider, category/brand/rating filters, and sorting.
- **Product Details & Delivery Check** with quick-view modal, specifications, stock status, and 6-digit Indian PIN code deliverability checker.
- **Direct UPI Checkout** supporting `[REMOVED-UPI]` deep links and optional UTR reference tracking.
- **Account & Auth Ready** with profile/address management, order history, offline customer care support (`+91 93053 51193`), and Supabase Auth / RLS / Edge Functions backend integration.

## Structure
```text
Aura-Store/
├── ./ (index.html)       # Home storefront
├── categories.html       # All 20 departments
├── product.html          # Product details & PIN check
├── search.html           # Search & smart filters
├── cart.html             # Cart, coupons & UPI checkout
├── account.html          # Account, orders & auth
├── assets/images/        # Studio & per-color product photos
├── css/styles.css        # Design system & animations
├── js/                   # Catalog, storefront logic & Supabase client
└── supabase/             # SQL migrations, RLS policies & Edge Functions
```

## Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend Architecture:** Supabase (PostgreSQL, Auth, RLS, Storage, Edge Functions)
- **Hosting:** Vercel & GitHub Pages
