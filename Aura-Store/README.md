# Aura Store — Lilac Glassmorphic E-Commerce Platform

Live URL: https://ayushsingh0-7.github.io/my-code/Aura-Store/

## Latest Upgrades
- **Cohesive Purple & Lilac SaaS Glass Theme**: Soft lavender mesh background, royal violet/orchid gradients, deep plum-indigo contrast banners, ambient lilac orbs, and smooth 3D perspective card tilt with zero distracting hover glare sweeps.
- **Real Downloaded Per-Colour Product Photos (`assets/images/variants/`)**: Genuine separate photos downloaded locally for each colour — zero fake CSS hue/tint filters:
  - **Apple iPhone 17 Pro / 17:** Cosmic Orange (`iphone-orange.jpg`), Black Titanium (`iphone-black.jpg`), White Titanium (`iphone-white.jpg`), Desert Titanium (`iphone-desert.png`).
  - **Samsung Galaxy S25 Ultra:** Titanium Silverblue (`s25-silverblue.jpg`), Titanium Gray (`s25-gray.jpg`), Titanium Black (`s25-black.jpg`).
  - **Apple MacBook Air 13" M4:** Midnight (`macbook-midnight.jpg`), Starlight (`macbook-starlight.jpg`), Silver (`macbook-silver.jpg`).
  - **Google Pixel 9 Pro:** Porcelain (`pixel-9-pro.jpg`), Hazel (`pixel-back.jpg`).
- **Out-of-Stock, Low Stock & PIN-Code Deliverability Checker**: Selected products display `Out of Stock` (disabled button) or `Only 2 left`, and `product.html` includes a live 6-digit Indian PIN deliverability checker (metro vs. restricted/undeliverable PINs).
- **Flipkart-Inspired SaaS Homepage**: Quick-category icon strip below the navbar, **Flash Sales** banner with live countdown timer and `% claimed` progress bars, **3-column SaaS Bento Deal Showcase**, Trending, Best Sellers, New Arrivals, Deals, Picked for You, Featured Brands, and Recently Viewed.
- **All 20 Categories (74 Products in INR `₹`)**: Interactive category switcher, Apply Coupon widget (`AURA10`, `FESTIVE500`, `WELCOME15`), smart search & filters with removable chips, and Flipkart-style Account Dashboard.

## Architecture Note
`Aura-Store` uses HTML5, CSS3, and the existing vanilla JavaScript engine (`js/catalog.js`, `js/app.js`) that powers persistent `localStorage` cart, wishlist, variant switching, PIN checking, search filtering, and coupons.
