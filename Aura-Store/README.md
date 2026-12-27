# Aura Store — Complete Modern E-Commerce Platform

A responsive, glassmorphic e-commerce storefront with **20 complete product categories**, **66 products priced in Indian Rupees (`₹`)**, persistent **`localStorage` shopping cart & wishlist**, **working Quick View modals**, **dynamic product detail pages**, and **live search & multi-filter discovery**.

## Source & Backup
- **Live project:** `C:\Users\curio\.gemini\antigravity\scratch\veloce-store`
- **Original backup:** `C:\Users\curio\.gemini\antigravity\scratch\veloce-store-backup`

## Key Fixes & Features
- **Single Source of Truth (`js/catalog.js`)**: All 20 categories and 66 products share unique IDs, consistent INR prices, specs, variants, delivery info, and image fallbacks (`assets/images/fallback.svg`).
- **Event Delegation & Propagation Control (`js/app.js`)**: Clicking **Add to Cart**, **Wishlist**, **Quick View**, **+ / -**, or **Remove** never accidentally triggers product card navigation or page jumps.
- **Persistent Cart (`localStorage`)**: Add multiple products, increase/decrease quantity, remove individual items in place without navigating back, apply demo coupon `AURA10`, and persist cart state across page navigation and refreshes.
- **Persistent Wishlist (`localStorage`)**: Live header counter across all pages and saved items panel in `account.html#wishlist`.
- **Search & Smart Filters (`search.html`)**: Live header suggestions, full-text search, Category/Brand/Price/Rating filters, Sorting, empty-search handling, and Clear All.
- **All 20 Categories Completed (`categories.html`)**: Including Fashion & Clothing, Footwear, Bags & Accessories, Beauty & Skincare (Cetaphil, CeraVe, Minimalist, The Ordinary, Neutrogena, Dot & Key, Nivea, Plum), Home Appliances, Furniture & Decor, Kitchen Appliances, Sports & Fitness, Books & Stationery, Toys & Gaming, Automotive Accessories, and Personal Care.
- **Deployment Ready**: Includes `netlify.toml`, `vercel.json`, `.nojekyll`, and `.gitignore`.

## Deploy for Free (HTTPS)

### Option 1: Netlify Drop (Fastest — Zero CLI Needed)
1. Go to https://app.netlify.com/drop
2. Drag and drop the `veloce-store` folder (`C:\Users\curio\.gemini\antigravity\scratch\veloce-store`).
3. Netlify immediately gives you a live free `https://*.netlify.app` URL.

### Option 2: GitHub Pages
1. Create a new empty repository on GitHub.
2. Inside `veloce-store`, run:
   ```powershell
   git init
   git add .
   git commit -m "Deploy Aura Store"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
3. In the GitHub repo, open **Settings → Pages → Source: Deploy from a branch (`main` / `/root`)**.
4. Your site goes live at `https://<your-username>.github.io/<repo-name>/`.

### Option 3: Vercel Hobby / Cloudflare Pages
Import the GitHub repository into https://vercel.com or https://pages.cloudflare.com with Framework Preset = **Other** and Output Directory = `.`.

## Honest Limitations
- Authentication (`account.html`), password reset, coupon `AURA10`, checkout confirmation, and demo review layouts are client-side demonstrations without a connected backend database or payment gateway.
- Non-photo categories (09–14, 16–20) use clean minimalist generated SVG artwork rather than unrelated photos; hardware categories use local studio renders (`assets/images/*.jpg`) plus verified Wikimedia Commons links (`PlayStation 5`, `DualSense Edge`, `Samsung TV`, `Lenovo IdeaPad`).
