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

## Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Auth & Data:** Firebase Auth & Firestore (`aura-store-web-07-e2cc1`), Supabase SQL/RLS templates
- **Hosting:** Vercel & GitHub Pages
