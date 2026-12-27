/**
 * Aura Store — Unified Interactive Application Engine
 * Handles persistent Cart, Wishlist, Quick View, Search & Suggestions,
 * Filters/Sorting, Category Rendering, Dynamic PDP, and Account UI.
 * Preserves all existing Aura glassmorphism & CSS animations.
 */

(function () {
  "use strict";

  const PRODUCTS = window.AURA_PRODUCTS || [];
  const CATEGORIES = window.AURA_CATEGORIES || [];
  const fmt = window.formatINR || ((n) => "₹" + Number(n || 0).toLocaleString("en-IN"));

  const CART_KEY = "aura_cart_v2";
  const WISH_KEY = "aura_wish_v2";
  const COUPON_KEY = "aura_coupon_v2";

  const FALLBACK_IMG = "assets/images/fallback.svg";

  /* ------------------------------------------------------------------------
     1. STORAGE HELPERS
     ------------------------------------------------------------------------ */
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      /* ignore storage quota/private mode errors */
    }
  }

  function getCart() {
    const items = readJSON(CART_KEY, []);
    return Array.isArray(items)
      ? items.filter((i) => i && PRODUCTS.some((p) => p.id === i.id) && Number(i.qty) >= 1)
      : [];
  }

  function saveCart(items) {
    writeJSON(CART_KEY, items);
    syncBadges();
    renderDrawerCart();
    renderFullCart();
  }

  function getWishlist() {
    const ids = readJSON(WISH_KEY, []);
    return Array.isArray(ids) ? ids.filter((id) => PRODUCTS.some((p) => p.id === id)) : [];
  }

  function saveWishlist(ids) {
    writeJSON(WISH_KEY, Array.from(new Set(ids)));
    syncBadges();
    syncWishlistButtons();
    renderWishlistPage();
  }

  function getProduct(id) {
    return PRODUCTS.find((p) => p.id === id) || null;
  }

  function getCategory(id) {
    return CATEGORIES.find((c) => c.id === id) || null;
  }

  function discountPct(p) {
    if (!p || !p.mrp || p.mrp <= p.price) return 0;
    return Math.round(((p.mrp - p.price) / p.mrp) * 100);
  }

  /* ------------------------------------------------------------------------
     2. NOTIFICATIONS (TOAST)
     ------------------------------------------------------------------------ */
  let toastTimer;
  function showToast(msg) {
    let el = document.getElementById("aura-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "aura-toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.innerHTML = `<span style="color:#4ade80;font-weight:800;">&#10003;</span><span id="aura-toast-msg"></span>`;
      document.body.appendChild(el);
    }
    const text = document.getElementById("aura-toast-msg");
    if (text) text.textContent = msg;
    el.classList.add("is-open");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-open"), 2600);
  }

  /* ------------------------------------------------------------------------
     3. BADGE & BUTTON SYNC
     ------------------------------------------------------------------------ */
  function syncBadges() {
    const cartCount = getCart().reduce((sum, i) => sum + Number(i.qty || 1), 0);
    const wishCount = getWishlist().length;

    document.querySelectorAll("[data-cart-badge]").forEach((el) => {
      el.textContent = cartCount;
    });
    document.querySelectorAll("[data-wish-badge]").forEach((el) => {
      el.textContent = wishCount;
    });
  }

  function syncWishlistButtons() {
    const wish = getWishlist();
    document.querySelectorAll("[data-wish-btn]").forEach((btn) => {
      const id = btn.getAttribute("data-wish-btn");
      const active = wish.includes(id);
      btn.classList.toggle("is-active", active);
      btn.innerHTML = active ? "&#9829;" : "&#9825;";
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  /* ------------------------------------------------------------------------
     4. CART & WISHLIST MUTATIONS (NO NAVIGATION!)
     ------------------------------------------------------------------------ */
  function addToCart(productId, qty = 1, variant = "") {
    const p = getProduct(productId);
    if (!p) return;
    const safeQty = Math.max(1, Math.min(20, parseInt(qty, 10) || 1));
    const cart = getCart();
    const existing = cart.find((i) => i.id === productId);
    if (existing) {
      existing.qty = Math.min(20, existing.qty + safeQty);
      if (variant) existing.variant = variant;
    } else {
      cart.push({ id: productId, qty: safeQty, variant: variant || (p.variants && p.variants[0]) || "" });
    }
    saveCart(cart);
    showToast(`Added "${p.name}" to cart`);
  }

  function updateQty(productId, delta) {
    const cart = getCart();
    const item = cart.find((i) => i.id === productId);
    if (!item) return;
    const next = item.qty + delta;
    if (next < 1) return; // keep minimum 1; use Remove to delete
    item.qty = Math.min(20, next);
    saveCart(cart);
  }

  function removeFromCart(productId) {
    const p = getProduct(productId);
    const next = getCart().filter((i) => i.id !== productId);
    saveCart(next);
    showToast(p ? `Removed "${p.name}" from cart` : "Item removed from cart");
  }

  function toggleWishlist(productId) {
    const p = getProduct(productId);
    if (!p) return;
    const wish = getWishlist();
    const exists = wish.includes(productId);
    if (exists) {
      saveWishlist(wish.filter((id) => id !== productId));
      showToast(`Removed from wishlist`);
    } else {
      wish.push(productId);
      saveWishlist(wish);
      showToast(`Saved "${p.name}" to wishlist`);
    }
  }

  /* ------------------------------------------------------------------------
     5. REUSABLE PRODUCT CARD HTML
     ------------------------------------------------------------------------ */
  function productCardHTML(p) {
    const pct = discountPct(p);
    const wish = getWishlist().includes(p.id);
    const stars = "★".repeat(Math.round(p.rating || 4));
    return `
      <article class="product-card" data-product-id="${p.id}">
        <button type="button" class="wish-label ${wish ? "is-active" : ""}" data-wish-btn="${p.id}" aria-label="Toggle wishlist for ${p.name}" aria-pressed="${wish}">${wish ? "&#9829;" : "&#9825;"}</button>
        <a href="product.html?id=${encodeURIComponent(p.id)}" class="card-media">
          ${pct > 0 ? `<span class="card-badge">${pct}% OFF</span>` : ""}
          <img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
        </a>
        <div>
          <div class="card-meta-row">
            <span class="card-brand">${p.brand}</span>
            <span class="card-rating" title="Indicative demo rating"><span class="stars">${stars}</span> ${p.rating ? p.rating.toFixed(1) : "—"}</span>
          </div>
          <a href="product.html?id=${encodeURIComponent(p.id)}" class="card-title">${p.name}</a>
          <p class="card-desc">${p.desc}</p>
          <div class="price-row">
            <span class="price-now">${fmt(p.price)}</span>
            ${p.mrp > p.price ? `<span class="price-mrp">${fmt(p.mrp)}</span>` : ""}
          </div>
          <div class="stock-delivery">
            <span class="stock-ok">${p.stock || "In Stock"}</span>
            <span>${p.delivery || "Free Delivery"}</span>
          </div>
          <div class="card-hover-hint">${p.warranty || "Official warranty"}</div>
          <div class="card-actions">
            <button type="button" class="add-btn" data-add-cart="${p.id}">Add to Cart</button>
            <button type="button" class="btn btn-glass btn-sm" data-quick-view="${p.id}">Quick View</button>
          </div>
        </div>
      </article>
    `;
  }

  /* ------------------------------------------------------------------------
     6. SLIDE-OVER CART DRAWER (GLOBAL)
     ------------------------------------------------------------------------ */
  function ensureCartDrawer() {
    if (document.getElementById("aura-cart-drawer")) return;
    const wrap = document.createElement("div");
    wrap.id = "aura-cart-drawer";
    wrap.className = "drawer-overlay";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", "Shopping Cart Drawer");
    wrap.innerHTML = `
      <div class="modal-dismiss" data-close-overlay="aura-cart-drawer"></div>
      <aside class="drawer-panel">
        <div class="modal-head" style="padding:20px 22px;border-bottom:1px solid var(--hairline);margin:0;">
          <h2 style="font-size:1.1rem;font-weight:700;display:flex;align-items:center;gap:8px;">
            Your Cart <span class="count-pill" data-cart-badge>0</span>
          </h2>
          <button type="button" class="close-btn" data-close-overlay="aura-cart-drawer" aria-label="Close cart">&times;</button>
        </div>
        <div id="aura-drawer-body" style="flex:1;overflow-y:auto;padding:18px 22px;"></div>
        <div id="aura-drawer-foot" style="padding:18px 22px;border-top:1px solid var(--hairline);background:rgba(255,255,255,0.65);"></div>
      </aside>
    `;
    document.body.appendChild(wrap);
  }

  function renderDrawerCart() {
    ensureCartDrawer();
    const body = document.getElementById("aura-drawer-body");
    const foot = document.getElementById("aura-drawer-foot");
    if (!body || !foot) return;

    const cart = getCart();
    if (cart.length === 0) {
      body.innerHTML = `
        <div style="text-align:center;padding:48px 16px;">
          <div style="font-size:2.4rem;margin-bottom:10px;">🛍️</div>
          <h3 style="font-size:1.05rem;font-weight:700;margin-bottom:6px;">Your cart is empty</h3>
          <p style="font-size:0.84rem;color:var(--ink-secondary);margin-bottom:18px;">Explore 20 categories and add your favorite products.</p>
          <a href="categories.html" class="btn btn-primary btn-sm">Browse Categories</a>
        </div>
      `;
      foot.innerHTML = "";
      return;
    }

    let subtotal = 0;
    body.innerHTML = cart
      .map((item) => {
        const p = getProduct(item.id);
        if (!p) return "";
        const lineTotal = p.price * item.qty;
        subtotal += lineTotal;
        return `
          <div class="review-card" style="display:grid;grid-template-columns:64px 1fr;gap:12px;align-items:center;padding:12px;">
            <a href="product.html?id=${encodeURIComponent(p.id)}" style="background:#fff;border-radius:10px;padding:6px;aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;border:1px solid var(--hairline);">
              <img src="${p.image}" alt="${p.name}" style="width:100%;height:100%;object-fit:contain;" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
            </a>
            <div>
              <a href="product.html?id=${encodeURIComponent(p.id)}" style="font-size:0.84rem;font-weight:700;display:block;line-height:1.25;">${p.name}</a>
              <div style="font-size:0.78rem;color:var(--ink-secondary);margin:3px 0;">${fmt(p.price)} &times; ${item.qty} = <strong>${fmt(lineTotal)}</strong></div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;">
                <div class="qty-stepper">
                  <button type="button" data-qty-dec="${p.id}" aria-label="Decrease quantity">&minus;</button>
                  <span>${item.qty}</span>
                  <button type="button" data-qty-inc="${p.id}" aria-label="Increase quantity">+</button>
                </div>
                <button type="button" class="remove-btn" data-remove-cart="${p.id}">Remove</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    foot.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-size:0.95rem;font-weight:800;margin-bottom:12px;">
        <span>Subtotal</span>
        <span>${fmt(subtotal)}</span>
      </div>
      <a href="cart.html" class="btn btn-accent btn-full">Proceed to Checkout &rarr;</a>
    `;
  }

  function openCartDrawer() {
    ensureCartDrawer();
    renderDrawerCart();
    document.getElementById("aura-cart-drawer").classList.add("is-open");
  }

  /* ------------------------------------------------------------------------
     7. DYNAMIC QUICK-VIEW MODAL (ANY PRODUCT!)
     ------------------------------------------------------------------------ */
  function ensureQuickViewModal() {
    if (document.getElementById("aura-qv-modal")) return;
    const modal = document.createElement("div");
    modal.id = "aura-qv-modal";
    modal.className = "modal-overlay";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Product Quick View");
    modal.innerHTML = `
      <div class="modal-dismiss" data-close-overlay="aura-qv-modal"></div>
      <div class="modal-card" id="aura-qv-card"></div>
    `;
    document.body.appendChild(modal);
  }

  function openQuickView(productId) {
    const p = getProduct(productId);
    if (!p) return;
    ensureQuickViewModal();
    const gallery = p.gallery && p.gallery.length ? p.gallery : [p.image];
    const pct = discountPct(p);
    const specsEntries = Object.entries(p.specs || {});
    const card = document.getElementById("aura-qv-card");
    card.innerHTML = `
      <div class="modal-head">
        <span class="pill-tag">Quick View &bull; ${p.brand}</span>
        <button type="button" class="close-btn" data-close-overlay="aura-qv-modal" aria-label="Close Quick View">&times;</button>
      </div>
      <div class="qv-grid">
        <div>
          <div class="qv-stage">
            <img id="qv-main-img" src="${gallery[0]}" alt="${p.name}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
          </div>
          ${gallery.length > 1 ? `
            <div class="qv-thumbs">
              ${gallery.slice(0, 3).map((src, idx) => `
                <button type="button" class="qv-thumb" data-qv-thumb="${src}" style="cursor:pointer;${idx === 0 ? "border-color:var(--accent-blue);" : ""}">
                  <img src="${src}" alt="${p.name} view ${idx + 1}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
                </button>
              `).join("")}
            </div>` : ""}
        </div>
        <div>
          <h2 style="font-size:1.35rem;font-weight:800;letter-spacing:-0.02em;">${p.name}</h2>
          <div class="card-rating" style="margin:6px 0;">
            <span class="stars">${"★".repeat(Math.round(p.rating || 4))}</span> ${p.rating ? p.rating.toFixed(1) : "—"} (Indicative demo rating)
          </div>
          <div class="price-row" style="margin-bottom:8px;">
            <span class="price-now">${fmt(p.price)}</span>
            ${p.mrp > p.price ? `<span class="price-mrp">${fmt(p.mrp)}</span>` : ""}
            ${pct > 0 ? `<span class="pill-tag discount">${pct}% OFF</span>` : ""}
          </div>
          <p style="font-size:0.84rem;color:var(--ink-secondary);margin-bottom:10px;">${p.desc}</p>
          ${specsEntries.length ? `
            <table class="spec-table" style="font-size:0.78rem;margin:8px 0 12px;">
              ${specsEntries.slice(0, 4).map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("")}
            </table>` : ""}
          ${p.variants && p.variants.length ? `
            <div class="variant-pills">
              ${p.variants.map((v, i) => `<span class="variant-pill" style="${i === 0 ? "border-color:var(--accent-blue);color:var(--accent-blue);" : ""}">${v}</span>`).join("")}
            </div>` : ""}
          <div class="qty-row">
            <label for="qv-qty-select">Quantity</label>
            <select id="qv-qty-select" class="qty-select">
              <option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option>
            </select>
          </div>
          <div style="display:flex;gap:10px;">
            <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-qv-add="${p.id}">Add to Cart</button>
            <button type="button" class="btn btn-accent btn-sm" style="flex:1;" data-qv-buy="${p.id}">Buy Now</button>
          </div>
          <a href="product.html?id=${encodeURIComponent(p.id)}" style="display:block;text-align:center;font-size:0.8rem;color:var(--accent-blue);font-weight:600;margin-top:12px;">
            View Full Product Details &rarr;
          </a>
        </div>
      </div>
    `;
    document.getElementById("aura-qv-modal").classList.add("is-open");
  }

  /* ------------------------------------------------------------------------
     8. PAGE RENDERERS
     ------------------------------------------------------------------------ */
  function renderHomeGrids() {
    const bind = (id, list) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = list.map(productCardHTML).join("");
    };
    bind("home-trending-grid", PRODUCTS.filter((p) => p.featured === "trending").slice(0, 4));
    bind("home-deals-grid", PRODUCTS.filter((p) => p.featured === "deals").slice(0, 4));
    bind("home-recommended-grid", PRODUCTS.filter((p) => p.featured === "recommended").slice(0, 4));
  }

  function renderCategoriesPage() {
    const root = document.getElementById("categories-root");
    const pills = document.getElementById("categories-pills");
    if (!root) return;

    if (pills) {
      pills.innerHTML = CATEGORIES.map(
        (c) => `<a href="#${c.id}" class="pill-tag">${c.num}. ${c.name.split(" ")[0]}</a>`
      ).join("");
    }

    root.innerHTML = CATEGORIES.map((cat) => {
      const items = PRODUCTS.filter((p) => p.category === cat.id);
      return `
        <section class="section" id="${cat.id}" style="padding-top:20px;scroll-margin-top:130px;">
          <div class="section-head">
            <div>
              <div class="section-kicker">${cat.num} &bull; ${items.length} products</div>
              <h2>${cat.icon} ${cat.name}</h2>
              <p>${cat.desc}</p>
            </div>
            <a href="search.html?cat=${encodeURIComponent(cat.id)}" class="btn btn-glass btn-sm">Filter in Search &rarr;</a>
          </div>
          <div class="product-grid">${items.map(productCardHTML).join("")}</div>
        </section>
      `;
    }).join("");

    const params = new URLSearchParams(window.location.search);
    const catParam = params.get("cat");
    if (catParam) {
      const target = document.getElementById(catParam);
      if (target) setTimeout(() => target.scrollIntoView({ behavior: "smooth" }), 80);
    }
  }

  function renderProductDetailPage() {
    const root = document.getElementById("pdp-root");
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const id = params.get("id") || "iphone-17-pro";
    const p = getProduct(id);

    if (!p) {
      root.innerHTML = `
        <div class="glass-panel" style="text-align:center;padding:56px 24px;">
          <h2>Product not found</h2>
          <p style="color:var(--ink-secondary);margin:10px 0 18px;">This product link may be outdated or invalid.</p>
          <a href="categories.html" class="btn btn-primary">Browse All Categories</a>
        </div>`;
      return;
    }

    document.title = `${p.name} — Aura Store`;
    const cat = getCategory(p.category);
    const bc = document.getElementById("pdp-breadcrumb");
    if (bc) {
      bc.innerHTML = `<a href="index.html">Home</a> &rsaquo; <a href="categories.html#${p.category}">${cat ? cat.name : p.category}</a> &rsaquo; <span>${p.name}</span>`;
    }

    const gallery = p.gallery && p.gallery.length ? p.gallery : [p.image];
    const pct = discountPct(p);
    const wish = getWishlist().includes(p.id);
    const specRows = Object.entries(p.specs || {})
      .map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`)
      .join("");

    root.innerHTML = `
      <div>
        <div class="gallery-main" style="display:flex;align-items:center;justify-content:center;">
          <img id="pdp-main-img" src="${gallery[0]}" alt="${p.name}" style="max-width:100%;max-height:100%;object-fit:contain;" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
        </div>
        ${gallery.length > 1 ? `
          <div class="gallery-thumbs">
            ${gallery.map((src, i) => `
              <button type="button" class="thumb-label" data-pdp-thumb="${src}" style="${i === 0 ? "border-color:var(--accent-blue);" : ""}">
                <img src="${src}" alt="${p.name} view ${i + 1}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
              </button>
            `).join("")}
          </div>` : ""}
      </div>
      <div>
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
          <span class="pill-tag">${p.brand}</span>
          <span class="pill-tag success">${p.stock || "In Stock"}</span>
        </div>
        <h1 style="font-size:clamp(1.6rem,3vw,2.2rem);font-weight:800;letter-spacing:-0.03em;margin-bottom:10px;">${p.name}</h1>
        <div class="card-rating" style="font-size:0.9rem;margin-bottom:14px;">
          <span class="stars">${"★".repeat(Math.round(p.rating || 4))}</span> ${p.rating ? p.rating.toFixed(1) : "—"} (Indicative demo rating)
        </div>
        <div class="price-row" style="margin-bottom:12px;">
          <span class="price-now" style="font-size:2rem;">${fmt(p.price)}</span>
          ${p.mrp > p.price ? `<span class="price-mrp" style="font-size:1rem;">${fmt(p.mrp)}</span>` : ""}
          ${pct > 0 ? `<span class="pill-tag discount">${pct}% OFF &bull; Save ${fmt(p.mrp - p.price)}</span>` : ""}
        </div>
        <p style="font-size:0.92rem;color:var(--ink-secondary);margin-bottom:18px;">${p.desc}</p>
        ${p.colors && p.colors.length ? `
          <div style="margin-bottom:14px;">
            <strong style="font-size:0.8rem;display:block;margin-bottom:6px;">Available Finishes</strong>
            <div class="swatch-row">${p.colors.map((c) => `<span class="swatch" style="background:${c};"></span>`).join("")}</div>
          </div>` : ""}
        ${p.variants && p.variants.length ? `
          <div style="margin-bottom:16px;">
            <strong style="font-size:0.8rem;display:block;margin-bottom:6px;">Variants</strong>
            <div class="variant-pills">${p.variants.map((v, i) => `<span class="variant-pill" style="${i === 0 ? "border-color:var(--accent-blue);color:var(--accent-blue);" : ""}">${v}</span>`).join("")}</div>
          </div>` : ""}
        <div class="qty-row">
          <label for="pdp-qty">Quantity</label>
          <select id="pdp-qty" class="qty-select"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option></select>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:20px;">
          <button type="button" class="btn btn-primary" style="flex:1;min-width:150px;" data-pdp-add="${p.id}">Add to Cart</button>
          <button type="button" class="btn btn-accent" style="flex:1;min-width:150px;" data-pdp-buy="${p.id}">Buy Now &rarr;</button>
          <button type="button" class="wish-label ${wish ? "is-active" : ""}" style="position:static;width:44px;height:44px;" data-wish-btn="${p.id}" aria-label="Toggle wishlist">${wish ? "&#9829;" : "&#9825;"}</button>
        </div>
        <div class="glass-panel" style="padding:14px 18px;border-radius:var(--r-md);font-size:0.82rem;display:grid;gap:5px;margin-bottom:16px;">
          <div><strong>Delivery:</strong> ${p.delivery || "Free express delivery across India"}</div>
          <div><strong>Warranty:</strong> ${p.warranty || "Standard manufacturer warranty"}</div>
          <div><strong>Returns:</strong> 7-day replacement guarantee for defects.</div>
        </div>
        ${specRows ? `<table class="spec-table">${specRows}</table>` : ""}
      </div>
    `;

    const similar = PRODUCTS.filter((item) => item.category === p.category && item.id !== p.id).slice(0, 4);
    const simEl = document.getElementById("pdp-similar-grid");
    if (simEl) {
      simEl.innerHTML = (similar.length ? similar : PRODUCTS.slice(0, 4)).map(productCardHTML).join("");
    }
  }

  function renderSearchPage() {
    const grid = document.getElementById("search-results-grid");
    if (!grid) return;

    const params = new URLSearchParams(window.location.search);
    const qInput = document.getElementById("search-page-input");
    const catSel = document.getElementById("filter-cat");
    const brandSel = document.getElementById("filter-brand");
    const priceSel = document.getElementById("filter-price");
    const ratingSel = document.getElementById("filter-rating");
    const sortSel = document.getElementById("filter-sort");
    const countEl = document.getElementById("search-count");

    if (catSel && !catSel.dataset.populated) {
      catSel.innerHTML = `<option value="all">All 20 Categories</option>` + CATEGORIES.map((c) => `<option value="${c.id}">${c.num}. ${c.name}</option>`).join("");
      catSel.dataset.populated = "1";
    }
    if (brandSel && !brandSel.dataset.populated) {
      const brands = Array.from(new Set(PRODUCTS.map((p) => p.brand))).sort();
      brandSel.innerHTML = `<option value="all">All Brands</option>` + brands.map((b) => `<option value="${b}">${b}</option>`).join("");
      brandSel.dataset.populated = "1";
    }

    if (params.get("q") && qInput && !qInput.dataset.init) {
      qInput.value = params.get("q");
      qInput.dataset.init = "1";
    }
    if (params.get("cat") && catSel && !catSel.dataset.init) {
      catSel.value = params.get("cat");
      catSel.dataset.init = "1";
    }

    function applyFilters() {
      const q = (qInput?.value || "").trim().toLowerCase();
      const cat = catSel?.value || "all";
      const brand = brandSel?.value || "all";
      const price = priceSel?.value || "all";
      const minRating = parseFloat(ratingSel?.value || "0") || 0;
      const sort = sortSel?.value || "popular";

      let list = PRODUCTS.filter((p) => {
        if (cat !== "all" && p.category !== cat) return false;
        if (brand !== "all" && p.brand !== brand) return false;
        if (p.rating < minRating) return false;
        if (price === "0-2000" && p.price > 2000) return false;
        if (price === "2000-20000" && (p.price < 2000 || p.price > 20000)) return false;
        if (price === "20000-60000" && (p.price < 20000 || p.price > 60000)) return false;
        if (price === "60000+" && p.price < 60000) return false;
        if (q) {
          const hay = `${p.name} ${p.brand} ${p.category} ${p.desc}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      });

      if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
      else if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
      else if (sort === "rating") list.sort((a, b) => (b.rating || 0) - (a.rating || 0));

      if (countEl) countEl.textContent = `${list.length} product${list.length === 1 ? "" : "s"} found`;

      if (list.length === 0) {
        grid.innerHTML = `
          <div class="glass-panel" style="grid-column:1/-1;text-align:center;padding:52px 24px;">
            <div style="font-size:2rem;margin-bottom:8px;">🔍</div>
            <h3>No products matched your search or filters</h3>
            <p style="color:var(--ink-secondary);margin:8px 0 18px;">Try clearing filters or searching for Apple, Samsung, Cetaphil, Sony, or Nike.</p>
            <button type="button" class="btn btn-primary btn-sm" id="clear-filters-empty">Clear All Filters</button>
          </div>`;
        document.getElementById("clear-filters-empty")?.addEventListener("click", clearFilters);
      } else {
        grid.innerHTML = list.map(productCardHTML).join("");
      }
    }

    function clearFilters() {
      if (qInput) qInput.value = "";
      if (catSel) catSel.value = "all";
      if (brandSel) brandSel.value = "all";
      if (priceSel) priceSel.value = "all";
      if (ratingSel) ratingSel.value = "0";
      if (sortSel) sortSel.value = "popular";
      applyFilters();
    }

    [qInput, catSel, brandSel, priceSel, ratingSel, sortSel].forEach((el) => {
      if (el) {
        el.addEventListener("input", applyFilters);
        el.addEventListener("change", applyFilters);
      }
    });
    document.getElementById("clear-filters-btn")?.addEventListener("click", clearFilters);

    applyFilters();
  }

  function renderFullCart() {
    const itemsEl = document.getElementById("cart-items-root");
    const summaryEl = document.getElementById("cart-summary-root");
    if (!itemsEl || !summaryEl) return;

    const cart = getCart();
    if (cart.length === 0) {
      itemsEl.innerHTML = `
        <div style="text-align:center;padding:48px 16px;">
          <div style="font-size:2.4rem;margin-bottom:10px;">🛒</div>
          <h3 style="margin-bottom:6px;">Your shopping cart is empty</h3>
          <p style="color:var(--ink-secondary);font-size:0.88rem;margin-bottom:18px;">Browse our 20 categories to add real products.</p>
          <a href="categories.html" class="btn btn-primary">Explore Categories</a>
        </div>`;
      summaryEl.innerHTML = `
        <h2 style="font-size:1.12rem;font-weight:700;margin-bottom:12px;">Order Summary</h2>
        <p style="font-size:0.88rem;color:var(--ink-secondary);">Subtotal (0 items): <strong>₹0</strong></p>`;
      return;
    }

    let totalMrp = 0;
    let subtotal = 0;
    itemsEl.innerHTML = cart
      .map((item) => {
        const p = getProduct(item.id);
        if (!p) return "";
        totalMrp += (p.mrp || p.price) * item.qty;
        subtotal += p.price * item.qty;
        return `
          <div class="cart-item-row">
            <a href="product.html?id=${encodeURIComponent(p.id)}" class="cart-thumb">
              <img src="${p.image}" alt="${p.name}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
            </a>
            <div>
              <div class="card-brand">${p.brand}</div>
              <a href="product.html?id=${encodeURIComponent(p.id)}" class="card-title">${p.name}</a>
              <p class="stock-ok" style="font-size:0.76rem;">${p.stock || "In Stock"} &bull; ${p.delivery || "Free delivery"}</p>
              <div style="display:flex;align-items:center;gap:12px;margin-top:8px;flex-wrap:wrap;">
                <div class="qty-stepper">
                  <button type="button" data-qty-dec="${p.id}" aria-label="Decrease quantity">&minus;</button>
                  <span>${item.qty}</span>
                  <button type="button" data-qty-inc="${p.id}" aria-label="Increase quantity">+</button>
                </div>
                <button type="button" class="remove-btn" data-remove-cart="${p.id}">Remove</button>
              </div>
            </div>
            <div style="text-align:right;">
              <div class="price-now">${fmt(p.price * item.qty)}</div>
              ${p.mrp > p.price ? `<div class="price-mrp">${fmt(p.mrp * item.qty)}</div>` : ""}
            </div>
          </div>`;
      })
      .join("");

    const savings = Math.max(0, totalMrp - subtotal);
    const coupon = (readJSON(COUPON_KEY, "") || "").toUpperCase();
    const couponOff = coupon === "AURA10" ? Math.round(subtotal * 0.1) : 0;
    const grandTotal = Math.max(0, subtotal - couponOff);

    summaryEl.innerHTML = `
      <h2 style="font-size:1.12rem;font-weight:700;margin-bottom:14px;">Order Summary</h2>
      <form id="coupon-form" style="display:flex;gap:8px;margin-bottom:14px;">
        <input id="coupon-input" class="input" type="text" value="${coupon}" placeholder="Try AURA10 (10% demo off)" aria-label="Coupon code" />
        <button type="submit" class="btn btn-glass btn-sm">Apply</button>
      </form>
      <div style="display:grid;gap:9px;font-size:0.86rem;padding-bottom:14px;border-bottom:1px solid var(--hairline);">
        <div style="display:flex;justify-content:space-between;"><span>Total MRP</span><span>${fmt(totalMrp)}</span></div>
        <div style="display:flex;justify-content:space-between;color:var(--success);"><span>Discount on MRP</span><span>&minus;${fmt(savings)}</span></div>
        ${couponOff > 0 ? `<div style="display:flex;justify-content:space-between;color:var(--success);"><span>Coupon (${coupon})</span><span>&minus;${fmt(couponOff)}</span></div>` : ""}
        <div style="display:flex;justify-content:space-between;"><span>Delivery Charges</span><span class="stock-ok">FREE</span></div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:1.22rem;font-weight:800;padding:14px 0;">
        <span>Total Amount</span><span>${fmt(grandTotal)}</span>
      </div>
      <button type="button" id="place-order-btn" class="btn btn-accent btn-full">Confirm Demo Order &rarr;</button>
      <p style="font-size:0.74rem;color:var(--ink-muted);text-align:center;margin-top:10px;">
        Demo checkout only &bull; No real payment is charged.
      </p>
    `;

    document.getElementById("coupon-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const code = (document.getElementById("coupon-input").value || "").trim().toUpperCase();
      if (code === "AURA10") {
        writeJSON(COUPON_KEY, code);
        showToast("Demo coupon AURA10 applied (10% off)!");
      } else {
        writeJSON(COUPON_KEY, "");
        showToast("Invalid code. Try AURA10 for 10% demo off.");
      }
      renderFullCart();
    });

    document.getElementById("place-order-btn")?.addEventListener("click", () => {
      const orderId = "AUR-2026-" + Math.floor(1000 + Math.random() * 9000);
      writeJSON(CART_KEY, []);
      writeJSON(COUPON_KEY, "");
      syncBadges();
      renderDrawerCart();
      renderFullCart();
      const modal = document.getElementById("order-confirmed");
      const msgEl = document.getElementById("confirmed-order-summary");
      if (msgEl) {
        msgEl.innerHTML = `Demo Order <strong>#${orderId}</strong> totaling <strong>${fmt(grandTotal)}</strong> has been recorded in this preview session.`;
      }
      if (modal) modal.classList.add("is-open");
    });
  }

  function renderWishlistPage() {
    const el = document.getElementById("account-wishlist-root");
    if (!el) return;
    const ids = getWishlist();
    if (ids.length === 0) {
      el.innerHTML = `<p style="font-size:0.86rem;color:var(--ink-secondary);">No saved items yet. Tap the heart icon on any product to save it here.</p>`;
      return;
    }
    el.innerHTML = `<div class="field-row">${ids
      .map((id) => {
        const p = getProduct(id);
        if (!p) return "";
        return `
          <div class="review-card" style="display:flex;align-items:center;gap:12px;margin:0;justify-content:space-between;">
            <a href="product.html?id=${encodeURIComponent(p.id)}" style="display:flex;align-items:center;gap:10px;min-width:0;">
              <img src="${p.image}" alt="${p.name}" style="width:52px;height:40px;object-fit:contain;background:#fff;border-radius:8px;padding:4px;flex-shrink:0;" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
              <div style="min-width:0;">
                <strong style="font-size:0.82rem;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${p.name}</strong>
                <span style="font-size:0.76rem;color:var(--ink-secondary);">${fmt(p.price)}</span>
              </div>
            </a>
            <button type="button" class="remove-btn" data-wish-btn="${p.id}">Remove</button>
          </div>`;
      })
      .join("")}</div>`;
  }

  function initHeaderSearch() {
    document.querySelectorAll(".search-shell").forEach((shell) => {
      const input = shell.querySelector("input[type='search']");
      const suggest = shell.querySelector(".search-suggestions");
      if (!input || !suggest) return;

      input.addEventListener("input", () => {
        const q = input.value.trim().toLowerCase();
        const matches = q
          ? PRODUCTS.filter((p) => `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(q)).slice(0, 6)
          : PRODUCTS.slice(0, 5);

        suggest.innerHTML = `<div class="suggest-label">${q ? "Matching Products" : "Popular Searches"}</div>` +
          (matches.length
            ? matches.map((p) => `<a href="product.html?id=${encodeURIComponent(p.id)}" class="suggest-item">${p.name} <span>${fmt(p.price)}</span></a>`).join("")
            : `<div style="padding:8px 10px;font-size:0.82rem;color:var(--ink-muted);">No quick match for "${input.value}"</div>`);
      });
    });
  }

  function initAccountForms() {
    document.querySelectorAll("[data-toggle-pass]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const target = document.getElementById(cb.getAttribute("data-toggle-pass"));
        if (target) target.type = cb.checked ? "text" : "password";
      });
    });

    document.querySelectorAll("[data-demo-auth-form]").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const msgBox = form.querySelector(".auth-msg");
        if (msgBox) {
          msgBox.className = "auth-msg ok";
          msgBox.textContent = form.getAttribute("data-success-msg") || "Demo form validated successfully. Real authentication requires a backend.";
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     9. GLOBAL EVENT DELEGATION (PROPER PROPAGATION CONTROL)
     ------------------------------------------------------------------------ */
  document.addEventListener("click", (e) => {
    const addBtn = e.target.closest("[data-add-cart]");
    if (addBtn) {
      e.preventDefault();
      e.stopPropagation();
      addToCart(addBtn.getAttribute("data-add-cart"), 1);
      addBtn.classList.add("is-added");
      const old = addBtn.textContent;
      addBtn.textContent = "✓ Added";
      setTimeout(() => {
        addBtn.classList.remove("is-added");
        addBtn.textContent = old;
      }, 1200);
      return;
    }

    const qvBtn = e.target.closest("[data-quick-view]");
    if (qvBtn) {
      e.preventDefault();
      e.stopPropagation();
      openQuickView(qvBtn.getAttribute("data-quick-view"));
      return;
    }

    const wishBtn = e.target.closest("[data-wish-btn]");
    if (wishBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleWishlist(wishBtn.getAttribute("data-wish-btn"));
      return;
    }

    const qtyInc = e.target.closest("[data-qty-inc]");
    if (qtyInc) {
      e.preventDefault();
      e.stopPropagation();
      updateQty(qtyInc.getAttribute("data-qty-inc"), 1);
      return;
    }

    const qtyDec = e.target.closest("[data-qty-dec]");
    if (qtyDec) {
      e.preventDefault();
      e.stopPropagation();
      updateQty(qtyDec.getAttribute("data-qty-dec"), -1);
      return;
    }

    const remBtn = e.target.closest("[data-remove-cart]");
    if (remBtn) {
      e.preventDefault();
      e.stopPropagation();
      removeFromCart(remBtn.getAttribute("data-remove-cart"));
      return;
    }

    const qvThumb = e.target.closest("[data-qv-thumb]");
    if (qvThumb) {
      const mainImg = document.getElementById("qv-main-img");
      if (mainImg) mainImg.src = qvThumb.getAttribute("data-qv-thumb");
      document.querySelectorAll("[data-qv-thumb]").forEach((t) => (t.style.borderColor = "var(--hairline)"));
      qvThumb.style.borderColor = "var(--accent-blue)";
      return;
    }

    const pdpThumb = e.target.closest("[data-pdp-thumb]");
    if (pdpThumb) {
      const mainImg = document.getElementById("pdp-main-img");
      if (mainImg) mainImg.src = pdpThumb.getAttribute("data-pdp-thumb");
      document.querySelectorAll("[data-pdp-thumb]").forEach((t) => (t.style.borderColor = "var(--hairline)"));
      pdpThumb.style.borderColor = "var(--accent-blue)";
      return;
    }

    const qvAdd = e.target.closest("[data-qv-add]");
    if (qvAdd) {
      const qty = parseInt(document.getElementById("qv-qty-select")?.value || "1", 10) || 1;
      addToCart(qvAdd.getAttribute("data-qv-add"), qty);
      return;
    }

    const qvBuy = e.target.closest("[data-qv-buy]");
    if (qvBuy) {
      const qty = parseInt(document.getElementById("qv-qty-select")?.value || "1", 10) || 1;
      addToCart(qvBuy.getAttribute("data-qv-buy"), qty);
      window.location.href = "cart.html";
      return;
    }

    const pdpAdd = e.target.closest("[data-pdp-add]");
    if (pdpAdd) {
      const qty = parseInt(document.getElementById("pdp-qty")?.value || "1", 10) || 1;
      addToCart(pdpAdd.getAttribute("data-pdp-add"), qty);
      return;
    }

    const pdpBuy = e.target.closest("[data-pdp-buy]");
    if (pdpBuy) {
      const qty = parseInt(document.getElementById("pdp-qty")?.value || "1", 10) || 1;
      addToCart(pdpBuy.getAttribute("data-pdp-buy"), qty);
      window.location.href = "cart.html";
      return;
    }

    const openCartBtn = e.target.closest("[data-open-cart]");
    if (openCartBtn) {
      e.preventDefault();
      openCartDrawer();
      return;
    }

    const closeBtn = e.target.closest("[data-close-overlay]");
    if (closeBtn) {
      e.preventDefault();
      document.getElementById(closeBtn.getAttribute("data-close-overlay"))?.classList.remove("is-open");
      return;
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-overlay.is-open, .drawer-overlay.is-open").forEach((el) => {
        el.classList.remove("is-open");
      });
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    syncBadges();
    renderHomeGrids();
    renderCategoriesPage();
    renderProductDetailPage();
    renderSearchPage();
    renderFullCart();
    renderWishlistPage();
    syncWishlistButtons();
    initHeaderSearch();
    initAccountForms();
  });
})();
