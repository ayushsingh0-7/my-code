/**
 * Aura Store — Unified Commerce Engine v4
 * - Persistent Cart (variant-aware) + Multi-Coupon Engine (AURA10, FESTIVE500, WELCOME15)
 * - Persistent Wishlist, Compare (up to 3), Recently Viewed & Recently Searched
 * - Click + Hover Interactive "All Categories" Mega-Menu
 * - Focused Single-Category Switcher on categories.html (URL synced)
 * - Live Search Query Banner, Highlighted Matches, Removable Filter Chips, Price Slider
 * - Account Dashboard with Saved Profile, Addresses & Order History
 * - Restrained 3D Card Tilt (respects prefers-reduced-motion) & Mobile Bottom Dock
 */

(function () {
  "use strict";

  const PRODUCTS = window.AURA_PRODUCTS || [];
  const CATEGORIES = window.AURA_CATEGORIES || [];
  const fmt = window.formatINR || ((n) => "₹" + Number(n || 0).toLocaleString("en-IN"));

  const CART_KEY = "aura_cart_v3";
  const WISH_KEY = "aura_wish_v2";
  const COMPARE_KEY = "aura_compare_v1";
  const RECENT_KEY = "aura_recent_v1";
  const SEARCH_KEY = "aura_searches_v1";
  const COUPON_KEY = "aura_coupon_v2";
  const PROFILE_KEY = "aura_profile_v1";
  const ADDR_KEY = "aura_addresses_v1";
  const ORDERS_KEY = "aura_orders_v1";
  const FALLBACK_IMG = "assets/images/fallback.svg";

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }


  const COUPONS = {
    AURA10: { label: "10% off entire cart", min: 0, calc: (sub) => Math.round(sub * 0.1) },
    FESTIVE500: { label: "Flat ₹500 off above ₹5,000", min: 5000, calc: () => 500 },
    WELCOME15: { label: "15% off above ₹25,000", min: 25000, calc: (sub) => Math.round(sub * 0.15) }
  };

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
      /* ignore private mode errors */
    }
  }

  const getProduct = (id) => PRODUCTS.find((p) => p.id === id) || null;
  const getCategory = (id) => CATEGORIES.find((c) => c.id === id) || null;
  const calcDiscountPct = (price, mrp) => (!mrp || mrp <= price ? 0 : Math.round(((mrp - price) / mrp) * 100));

  function getCart() {
    const items = readJSON(CART_KEY, []);
    return Array.isArray(items) ? items.filter((i) => i && getProduct(i.id) && Number(i.qty) >= 1) : [];
  }

  function saveCart(items) {
    writeJSON(CART_KEY, items);
    syncBadges();
    renderDrawerCart();
    renderFullCart();
  }

  function getWishlist() {
    const ids = readJSON(WISH_KEY, []);
    return Array.isArray(ids) ? ids.filter((id) => getProduct(id)) : [];
  }

  function saveWishlist(ids) {
    writeJSON(WISH_KEY, Array.from(new Set(ids)));
    syncBadges();
    syncWishlistButtons();
    renderWishlistPage();
  }

  function getCompare() {
    const ids = readJSON(COMPARE_KEY, []);
    return Array.isArray(ids) ? ids.filter((id) => getProduct(id)).slice(0, 3) : [];
  }

  function saveCompare(ids) {
    writeJSON(COMPARE_KEY, Array.from(new Set(ids)).slice(0, 3));
    syncCompareUI();
  }

  function recordRecent(id) {
    if (!getProduct(id)) return;
    const prev = readJSON(RECENT_KEY, []).filter((x) => x !== id && getProduct(x));
    prev.unshift(id);
    writeJSON(RECENT_KEY, prev.slice(0, 6));
  }

  const getRecent = () => readJSON(RECENT_KEY, []).filter((x) => getProduct(x));

  function recordSearch(term) {
    const clean = (term || "").trim();
    if (!clean) return;
    const prev = readJSON(SEARCH_KEY, []).filter((t) => t.toLowerCase() !== clean.toLowerCase());
    prev.unshift(clean);
    writeJSON(SEARCH_KEY, prev.slice(0, 5));
  }

  const getRecentSearches = () => {
    const arr = readJSON(SEARCH_KEY, []);
    return Array.isArray(arr) ? arr : [];
  };

  function evalCoupon(subtotal) {
    const code = (readJSON(COUPON_KEY, "") || "").toUpperCase();
    const def = COUPONS[code];
    if (!def) return { code: "", off: 0, msg: "" };
    if (subtotal < def.min) return { code, off: 0, msg: `Add ${fmt(def.min - subtotal)} more to unlock ${code}` };
    return { code, off: def.calc(subtotal), msg: `${code} applied — you save ${fmt(def.calc(subtotal))}` };
  }

  function applyCouponCode(rawCode, subtotal) {
    const code = (rawCode || "").trim().toUpperCase();
    if (!code) {
      showToast("Please enter a coupon code.");
      return;
    }
    const def = COUPONS[code];
    if (!def) {
      showToast("Invalid code. Try AURA10, FESTIVE500 or WELCOME15.");
      return;
    }
    if (subtotal < def.min) {
      showToast(`${code} requires a minimum cart value of ${fmt(def.min)}.`);
      return;
    }
    writeJSON(COUPON_KEY, code);
    showToast(`Coupon ${code} applied!`);
    renderDrawerCart();
    renderFullCart();
  }

  function removeCoupon() {
    writeJSON(COUPON_KEY, "");
    showToast("Coupon removed.");
    renderDrawerCart();
    renderFullCart();
  }

  function couponWidgetHTML(subtotal) {
    const c = evalCoupon(subtotal);
    return `
      <div class="coupon-box">
        <div class="coupon-box-head">
          <span>&#127991; Apply Coupon</span>
          ${c.code ? `<button type="button" data-remove-coupon style="background:none;border:none;color:var(--danger);font-size:0.74rem;font-weight:700;cursor:pointer;">Remove</button>` : ""}
        </div>
        <form data-coupon-form style="display:flex;gap:8px;">
          <input class="input" name="code" type="text" value="${c.code}" placeholder="Enter coupon code" aria-label="Coupon code" style="padding:8px 11px;font-size:0.82rem;" />
          <button type="submit" class="btn btn-primary btn-sm">Apply</button>
        </form>
        <div class="coupon-chip-row">
          ${Object.keys(COUPONS).map((k) => `<button type="button" class="coupon-chip" data-quick-coupon="${k}">${k}</button>`).join("")}
        </div>
        ${c.code ? `<div class="coupon-applied-bar"><span>&#10003; ${c.msg}</span></div>` : ""}
      </div>`;
  }

  /* ------------------------------------------------------------------------
     2. NOTIFICATIONS & BADGES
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
    document.getElementById("aura-toast-msg").textContent = msg;
    el.classList.add("is-open");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-open"), 2600);
  }

  function syncBadges() {
    const cartCount = getCart().reduce((sum, i) => sum + Number(i.qty || 1), 0);
    const wishCount = getWishlist().length;
    document.querySelectorAll("[data-cart-badge]").forEach((el) => (el.textContent = cartCount));
    document.querySelectorAll("[data-wish-badge]").forEach((el) => (el.textContent = wishCount));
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

  function syncCompareUI() {
    const list = getCompare();
    document.querySelectorAll("[data-compare-btn]").forEach((btn) => {
      btn.classList.toggle("is-active", list.includes(btn.getAttribute("data-compare-btn")));
    });
    const fab = document.getElementById("aura-compare-fab");
    if (fab) {
      fab.classList.toggle("is-visible", list.length > 0);
      fab.innerHTML = `&#8646; Compare (${list.length}/3)`;
    }
  }

  /* ------------------------------------------------------------------------
     3. GLOBAL INTERACTIVE "ALL CATEGORIES" MEGA-MENU
     ------------------------------------------------------------------------ */
  function initMegaMenu() {
    document.querySelectorAll("#global-mega-menu, .mega-menu").forEach((menu) => {
      if (!menu.innerHTML.trim()) {
        const groups = [
          { title: "Tech & Mobile", ids: ["smartphones", "laptops", "tablets", "wearables", "audio"] },
          { title: "Entertainment", ids: ["cameras", "gaming", "tvs", "toys", "books"] },
          { title: "Style & Wellness", ids: ["fashion", "footwear", "bags", "beauty", "personal-care"] },
          { title: "Home & Living", ids: ["appliances", "furniture", "kitchen", "sports", "auto"] }
        ];
        menu.innerHTML = groups
          .map((g) => `<div class="mega-col"><h4>${g.title}</h4>${g.ids.map((id) => {
            const c = getCategory(id);
            return c ? `<a href="categories.html?cat=${c.id}">${c.icon} ${c.name}</a>` : "";
          }).join("")}</div>`)
          .join("");
      }
    });

    document.querySelectorAll("[data-mega-toggle]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const wrap = btn.closest(".mega-wrap");
        if (!wrap) return;
        const willOpen = !wrap.classList.contains("is-open");
        document.querySelectorAll(".mega-wrap.is-open").forEach((w) => w.classList.remove("is-open"));
        wrap.classList.toggle("is-open", willOpen);
        btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      });
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".mega-wrap")) {
        document.querySelectorAll(".mega-wrap.is-open").forEach((w) => {
          w.classList.remove("is-open");
          w.querySelector("[data-mega-toggle]")?.setAttribute("aria-expanded", "false");
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. CART, WISHLIST & COMPARE MUTATIONS
     ------------------------------------------------------------------------ */
  function addToCart(productId, qty = 1, meta = {}) {
    const p = getProduct(productId);
    if (!p) return;
    const safeQty = Math.max(1, Math.min(20, parseInt(qty, 10) || 1));
    const unitPrice = Number(meta.price || p.price);
    const unitMrp = Number(meta.mrp || p.mrp || unitPrice);
    const color = meta.color || (p.colorOptions && p.colorOptions[0] && p.colorOptions[0].name) || "";
    const option = meta.option || (p.options && p.options[0] && p.options[0].label) || "";
    const protection = meta.protection || "";
    const key = `${productId}__${color}__${option}__${protection}`;

    const cart = getCart();
    const existing = cart.find((i) => i.key === key);
    if (existing) existing.qty = Math.min(20, existing.qty + safeQty);
    else cart.push({ key, id: productId, qty: safeQty, color, option, protection, price: unitPrice, mrp: unitMrp });
    saveCart(cart);
    showToast(`Added ${p.name}${color ? ` (${color})` : ""} to cart`);
  }

  function updateQty(itemKey, delta) {
    const cart = getCart();
    const item = cart.find((i) => i.key === itemKey || i.id === itemKey);
    if (!item) return;
    const next = item.qty + delta;
    if (next < 1) return;
    item.qty = Math.min(20, next);
    saveCart(cart);
  }

  function removeFromCart(itemKey) {
    saveCart(getCart().filter((i) => i.key !== itemKey && i.id !== itemKey));
    showToast("Item removed from cart");
  }

  function toggleWishlist(productId) {
    const p = getProduct(productId);
    if (!p) return;
    const wish = getWishlist();
    if (wish.includes(productId)) {
      saveWishlist(wish.filter((id) => id !== productId));
      showToast("Removed from wishlist");
    } else {
      wish.push(productId);
      saveWishlist(wish);
      showToast(`Saved ${p.name} to wishlist`);
    }
  }

  function toggleCompare(productId) {
    const p = getProduct(productId);
    if (!p) return;
    const list = getCompare();
    if (list.includes(productId)) {
      saveCompare(list.filter((id) => id !== productId));
      showToast("Removed from comparison");
    } else if (list.length >= 3) {
      showToast("You can compare up to 3 products at a time.");
    } else {
      list.push(productId);
      saveCompare(list);
      showToast(`Added ${p.name} to compare`);
    }
  }

  /* ------------------------------------------------------------------------
     5. PRODUCT CARD RENDERER (WITH OPTIONAL SEARCH HIGHLIGHT)
     ------------------------------------------------------------------------ */
  function highlightText(text, query) {
    if (!query) return text;
    const esc = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return text.replace(new RegExp(`(${esc})`, "ig"), `<mark class="search-hl">$1</mark>`);
  }

  function productCardHTML(p, query = "") {
    const pct = calcDiscountPct(p.price, p.mrp);
    const wish = getWishlist().includes(p.id);
    const cmp = getCompare().includes(p.id);
    const dots = (p.colorOptions || []).slice(0, 4);
    const stars = "★".repeat(Math.round(p.rating || 4));
    const isOut = p.stock === "Out of Stock";
    const isLow = (p.stock || "").toLowerCase().includes("only");
    const stockCls = isOut ? "stock-out" : (isLow ? "stock-low" : "stock-ok");
    return `
      <article class="product-card ${isOut ? "is-out-of-stock" : ""}" data-product-id="${p.id}">
        <button type="button" class="wish-label ${wish ? "is-active" : ""}" data-wish-btn="${p.id}" aria-label="Toggle wishlist for ${p.name}" aria-pressed="${wish}">${wish ? "&#9829;" : "&#9825;"}</button>
        <button type="button" class="compare-chip ${cmp ? "is-active" : ""}" data-compare-btn="${p.id}" aria-label="Compare ${p.name}">&#8646;</button>
        <a href="product.html?id=${encodeURIComponent(p.id)}" class="card-media">
          ${isOut ? `<span class="card-badge dark">Out of Stock</span>` : (pct > 0 ? `<span class="card-badge">${pct}% OFF</span>` : "")}
          <img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
        </a>
        <div>
          <div class="card-meta-row">
            <span class="card-brand">${highlightText(p.brand, query)}</span>
            <span class="card-rating"><span class="stars">${stars}</span> ${p.rating ? p.rating.toFixed(1) : "New"}</span>
          </div>
          <a href="product.html?id=${encodeURIComponent(p.id)}" class="card-title">${highlightText(p.name, query)}</a>
          ${dots.length ? `<div class="card-dots" aria-label="Available colours">${dots.map((d) => `<span class="card-dot" style="background:${d.hex};" title="${d.name}"></span>`).join("")}</div>` : ""}
          <p class="card-desc">${p.desc}</p>
          <div class="price-row">
            <span class="price-now">${fmt(p.price)}</span>
            ${p.mrp > p.price ? `<span class="price-mrp">${fmt(p.mrp)}</span>` : ""}
          </div>
          <div class="stock-delivery">
            <span class="${stockCls}">${p.stock || "In Stock"}</span>
            <span>${isOut ? "Restocking soon" : (p.delivery || "Free Delivery")}</span>
          </div>
          ${p.flashSale ? `<div class="flash-progress">${p.flashClaimed || 70}% claimed<div class="flash-track"><div class="flash-fill" style="width:${p.flashClaimed || 70}%;"></div></div></div>` : ""}
          <div class="card-hover-hint">${p.warranty || "Official manufacturer warranty"}</div>
          <div class="card-actions" style="${p.flashSale ? "margin-top:10px;" : ""}">
            ${isOut
              ? `<button type="button" class="add-btn" disabled>Sold Out</button>`
              : `<button type="button" class="add-btn" data-add-cart="${p.id}">Add to Cart</button>`}
            <button type="button" class="btn btn-glass btn-sm" data-quick-view="${p.id}">Quick View</button>
          </div>
        </div>
      </article>`;
  }

  /* ------------------------------------------------------------------------
     6. VARIANT CONFIGURATOR (DISTINCT FINISH BACKDROP + FILTER + IMAGE)
     ------------------------------------------------------------------------ */
  function variantControlsHTML(p) {
    const colors = p.colorOptions && p.colorOptions.length ? p.colorOptions : [];
    const options = p.options && p.options.length ? p.options : [];
    const protections = p.protectionOptions && p.protectionOptions.length > 1 ? p.protectionOptions : [];
    return `
      ${colors.length ? `
        <div style="margin-bottom:14px;">
          <div class="variant-group-label">Finish / Colour: <span data-var-color-name>${colors[0].name}</span></div>
          <div class="swatch-row" style="margin:0;flex-wrap:wrap;">
            ${colors.map((c, i) => `
              <button type="button" class="swatch-btn ${i === 0 ? "is-selected" : ""}"
                style="background:${c.hex};"
                data-select-color="${i}"
                title="${c.name}${c.available === false ? " (Unavailable)" : ""}"
                aria-label="${c.name}"
                ${c.available === false ? "disabled" : ""}></button>`).join("")}
          </div>
        </div>` : ""}
      ${options.length ? `
        <div style="margin-bottom:14px;">
          <div class="variant-group-label">${p.optionLabel || "Variant"}: <span data-var-opt-name>${options[0].label}</span></div>
          <div class="variant-pills" style="margin:0;">
            ${options.map((o, i) => `
              <button type="button" class="variant-btn ${i === 0 ? "is-selected" : ""}"
                data-select-opt="${i}"
                ${o.available === false ? "disabled" : ""}>${o.label}</button>`).join("")}
          </div>
        </div>` : ""}
      ${protections.length ? `
        <div style="margin-bottom:14px;">
          <div class="variant-group-label">Coverage Plan</div>
          <div class="variant-pills" style="margin:0;">
            ${protections.map((pr, i) => `<button type="button" class="variant-btn ${i === 0 ? "is-selected" : ""}" data-select-prot="${i}">${pr.label}</button>`).join("")}
          </div>
        </div>` : ""}`;
  }

  function mountVariantConfigurator(container, p, opts) {
    const colors = p.colorOptions && p.colorOptions.length ? p.colorOptions : [];
    const options = p.options && p.options.length ? p.options : [{ label: "Standard", delta: 0, mrpDelta: 0, available: true }];
    const protections = p.protectionOptions && p.protectionOptions.length ? p.protectionOptions : [{ label: p.warranty || "Standard Warranty", delta: 0 }];
    const state = {
      colorIdx: Math.max(0, colors.findIndex((c) => c.available !== false)),
      optIdx: Math.max(0, options.findIndex((o) => o.available !== false)),
      protIdx: 0
    };

    const getSelection = () => {
      const col = colors[state.colorIdx] || null;
      const opt = options[state.optIdx] || options[0];
      const prot = protections[state.protIdx] || protections[0];
      const price = Math.max(0, p.price + (opt.delta || 0) + (prot.delta || 0));
      const mrp = Math.max(price, (p.mrp || p.price) + (opt.mrpDelta || opt.delta || 0) + (prot.delta || 0));
      return {
        color: col ? col.name : "",
        colorObj: col,
        option: opt.label,
        protection: prot.delta > 0 ? prot.label : "",
        price,
        mrp,
        sku: `${p.sku || p.id.toUpperCase()}-${state.colorIdx + 1}${state.optIdx + 1}`
      };
    };

    function updateDisplay() {
      const sel = getSelection();
      const pct = calcDiscountPct(sel.price, sel.mrp);
      const imgEl = document.getElementById(opts.mainImgId);
      const stageEl = imgEl ? imgEl.parentElement : null;

      const setText = (q, val) => { const n = container.querySelector(q); if (n) n.textContent = val; };
      setText("[data-var-price]", fmt(sel.price));
      setText("[data-var-color-name]", sel.color);
      setText("[data-var-opt-name]", sel.option);
      setText("[data-var-sku]", sel.sku);

      const mrpEl = container.querySelector("[data-var-mrp]");
      if (mrpEl) { mrpEl.textContent = sel.mrp > sel.price ? fmt(sel.mrp) : ""; mrpEl.style.display = sel.mrp > sel.price ? "inline" : "none"; }
      const discEl = container.querySelector("[data-var-disc]");
      if (discEl) { discEl.textContent = pct > 0 ? `${pct}% OFF • Save ${fmt(sel.mrp - sel.price)}` : ""; discEl.style.display = pct > 0 ? "inline-flex" : "none"; }

      if (imgEl && sel.colorObj) {
        if (sel.colorObj.image) imgEl.src = sel.colorObj.image;
        imgEl.style.filter = "none";
        if (stageEl) stageEl.style.background = "#ffffff";
      }

      container.querySelectorAll("[data-select-color]").forEach((b) => b.classList.toggle("is-selected", Number(b.dataset.selectColor) === state.colorIdx));
      container.querySelectorAll("[data-select-opt]").forEach((b) => b.classList.toggle("is-selected", Number(b.dataset.selectOpt) === state.optIdx));
      container.querySelectorAll("[data-select-prot]").forEach((b) => b.classList.toggle("is-selected", Number(b.dataset.selectProt) === state.protIdx));
    }

    container.addEventListener("click", (e) => {
      const cBtn = e.target.closest("[data-select-color]");
      if (cBtn && !cBtn.disabled) { state.colorIdx = Number(cBtn.dataset.selectColor); updateDisplay(); return; }
      const oBtn = e.target.closest("[data-select-opt]");
      if (oBtn && !oBtn.disabled) { state.optIdx = Number(oBtn.dataset.selectOpt); updateDisplay(); return; }
      const pBtn = e.target.closest("[data-select-prot]");
      if (pBtn) { state.protIdx = Number(pBtn.dataset.selectProt); updateDisplay(); }
    });

    updateDisplay();
    return getSelection;
  }

  /* ------------------------------------------------------------------------
     7. CART DRAWER (WITH COUPON!), QUICK VIEW & COMPARE MODAL
     ------------------------------------------------------------------------ */
  function ensureCartDrawer() {
    if (document.getElementById("aura-cart-drawer")) return;
    const wrap = document.createElement("div");
    wrap.id = "aura-cart-drawer";
    wrap.className = "drawer-overlay";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", "Shopping Cart");
    wrap.innerHTML = `
      <div class="modal-dismiss" data-close-overlay="aura-cart-drawer"></div>
      <aside class="drawer-panel">
        <div class="modal-head" style="padding:18px 22px;border-bottom:1px solid var(--hairline);margin:0;">
          <h2 style="font-size:1.1rem;font-weight:700;display:flex;align-items:center;gap:8px;">Your Cart <span class="count-pill" data-cart-badge>0</span></h2>
          <button type="button" class="close-btn" data-close-overlay="aura-cart-drawer" aria-label="Close cart">&times;</button>
        </div>
        <div id="aura-drawer-body" style="flex:1;overflow-y:auto;padding:16px 22px;"></div>
        <div id="aura-drawer-foot" style="padding:16px 22px;border-top:1px solid var(--hairline);background:rgba(255,255,255,0.72);"></div>
      </aside>`;
    document.body.appendChild(wrap);
  }

  function renderDrawerCart() {
    ensureCartDrawer();
    const body = document.getElementById("aura-drawer-body");
    const foot = document.getElementById("aura-drawer-foot");
    if (!body || !foot) return;

    const cart = getCart();
    if (!cart.length) {
      body.innerHTML = `<div style="text-align:center;padding:48px 16px;"><div style="font-size:2.4rem;margin-bottom:10px;">🛍️</div><h3 style="font-size:1.05rem;font-weight:700;margin-bottom:6px;">Your cart is empty</h3><p style="font-size:0.84rem;color:var(--ink-secondary);margin-bottom:18px;">Explore 20 departments and pick your preferred finishes and configurations.</p><a href="categories.html" class="btn btn-primary btn-sm">Browse Categories</a></div>`;
      foot.innerHTML = "";
      return;
    }

    let subtotal = 0;
    body.innerHTML = cart.map((item) => {
      const p = getProduct(item.id);
      if (!p) return "";
      const unit = Number(item.price || p.price);
      subtotal += unit * item.qty;
      const meta = [item.color, item.option].filter(Boolean).join(" • ");
      return `
        <div class="review-card" style="display:grid;grid-template-columns:64px 1fr;gap:12px;align-items:center;padding:12px;">
          <a href="product.html?id=${encodeURIComponent(p.id)}" style="background:#fff;border-radius:10px;padding:6px;aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;border:1px solid var(--hairline);">
            <img src="${p.image}" alt="${p.name}" style="width:100%;height:100%;object-fit:contain;" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
          </a>
          <div>
            <a href="product.html?id=${encodeURIComponent(p.id)}" style="font-size:0.84rem;font-weight:700;display:block;line-height:1.25;">${p.name}</a>
            ${meta ? `<div style="font-size:0.72rem;color:var(--ink-muted);margin-top:2px;">${meta}</div>` : ""}
            <div style="font-size:0.78rem;color:var(--ink-secondary);margin:3px 0;">${fmt(unit)} &times; ${item.qty} = <strong>${fmt(unit * item.qty)}</strong></div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;">
              <div class="qty-stepper"><button type="button" data-qty-dec="${item.key}">&minus;</button><span>${item.qty}</span><button type="button" data-qty-inc="${item.key}">+</button></div>
              <button type="button" class="remove-btn" data-remove-cart="${item.key}">Remove</button>
            </div>
          </div>
        </div>`;
    }).join("") + couponWidgetHTML(subtotal);

    const cp = evalCoupon(subtotal);
    const total = Math.max(0, subtotal - cp.off);
    foot.innerHTML = `
      ${cp.off > 0 ? `<div style="display:flex;justify-content:space-between;font-size:0.82rem;color:var(--success);margin-bottom:4px;"><span>Coupon (${cp.code})</span><span>&minus;${fmt(cp.off)}</span></div>` : ""}
      <div style="display:flex;justify-content:space-between;font-size:0.98rem;font-weight:800;margin-bottom:10px;"><span>Total</span><span>${fmt(total)}</span></div>
      <a href="cart.html" class="btn btn-accent btn-full">Proceed to Checkout &rarr;</a>`;
  }

  function ensureQuickViewModal() {
    if (document.getElementById("aura-qv-modal")) return;
    const modal = document.createElement("div");
    modal.id = "aura-qv-modal";
    modal.className = "modal-overlay";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = `<div class="modal-dismiss" data-close-overlay="aura-qv-modal"></div><div class="modal-card" id="aura-qv-card"></div>`;
    document.body.appendChild(modal);
  }

  let activeQVSelection = null;
  function openQuickView(productId) {
    const p = getProduct(productId);
    if (!p) return;
    recordRecent(productId);
    ensureQuickViewModal();
    const pct = calcDiscountPct(p.price, p.mrp);
    document.getElementById("aura-qv-card").innerHTML = `
      <div class="modal-head">
        <span class="pill-tag">${p.brand} &bull; <span data-var-sku>${p.sku}</span></span>
        <button type="button" class="close-btn" data-close-overlay="aura-qv-modal" aria-label="Close">&times;</button>
      </div>
      <div class="qv-grid" id="qv-variant-scope">
        <div class="qv-stage">
          <img id="qv-main-img" src="${p.image}" alt="${p.name}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
        </div>
        <div>
          <h2 style="font-size:1.35rem;font-weight:800;">${p.name}</h2>
          <div class="price-row" style="margin:8px 0;">
            <span class="price-now" data-var-price>${fmt(p.price)}</span>
            <span class="price-mrp" data-var-mrp>${p.mrp > p.price ? fmt(p.mrp) : ""}</span>
            <span class="pill-tag discount" data-var-disc style="${pct > 0 ? "" : "display:none;"}">${pct}% OFF</span>
          </div>
          <p style="font-size:0.84rem;color:var(--ink-secondary);margin-bottom:12px;">${p.desc}</p>
          ${variantControlsHTML(p)}
          <div class="qty-row">
            <label for="qv-qty-select">Quantity</label>
            <select id="qv-qty-select" class="qty-select"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option></select>
          </div>
          <div style="display:flex;gap:10px;">
            ${p.stock === "Out of Stock"
              ? `<button type="button" class="btn btn-primary btn-sm" style="flex:1;" disabled>Currently Out of Stock</button>`
              : `<button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-qv-add="${p.id}">Add to Cart</button>
                 <button type="button" class="btn btn-accent btn-sm" style="flex:1;" data-qv-buy="${p.id}">Buy Now</button>`}
          </div>
          <a href="product.html?id=${encodeURIComponent(p.id)}" style="display:block;text-align:center;font-size:0.8rem;color:var(--accent-blue);font-weight:600;margin-top:12px;">View Full Product Details &rarr;</a>
        </div>
      </div>`;
    activeQVSelection = mountVariantConfigurator(document.getElementById("qv-variant-scope"), p, { mainImgId: "qv-main-img" });
    document.getElementById("aura-qv-modal").classList.add("is-open");
  }

  function ensureCompareModal() {
    if (document.getElementById("aura-compare-modal")) return;
    const modal = document.createElement("div");
    modal.id = "aura-compare-modal";
    modal.className = "modal-overlay";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = `<div class="modal-dismiss" data-close-overlay="aura-compare-modal"></div><div class="modal-card" style="max-width:860px;" id="aura-compare-card"></div>`;
    document.body.appendChild(modal);
  }

  function openCompareModal() {
    ensureCompareModal();
    const list = getCompare().map(getProduct).filter(Boolean);
    const card = document.getElementById("aura-compare-card");
    if (!list.length) {
      card.innerHTML = `<div class="modal-head"><h2>Compare Products</h2><button type="button" class="close-btn" data-close-overlay="aura-compare-modal">&times;</button></div><p>Select up to 3 products using the ⇄ icon on any product card.</p>`;
    } else {
      card.innerHTML = `
        <div class="modal-head"><h2>Compare Products (${list.length}/3)</h2><div style="display:flex;gap:8px;"><button type="button" class="btn btn-glass btn-sm" id="clear-compare-btn">Clear</button><button type="button" class="close-btn" data-close-overlay="aura-compare-modal">&times;</button></div></div>
        <div style="overflow-x:auto;">
          <table class="compare-table">
            <thead><tr><th>Spec</th>${list.map((p) => `<th><img src="${p.image}" alt="${p.name}" style="width:90px;height:68px;object-fit:contain;background:#fff;border-radius:10px;padding:6px;margin-bottom:8px;" /><div>${p.name}</div></th>`).join("")}</tr></thead>
            <tbody>
              <tr><td><strong>Brand</strong></td>${list.map((p) => `<td>${p.brand}</td>`).join("")}</tr>
              <tr><td><strong>Price</strong></td>${list.map((p) => `<td><strong>${fmt(p.price)}</strong></td>`).join("")}</tr>
              <tr><td><strong>Warranty</strong></td>${list.map((p) => `<td>${p.warranty}</td>`).join("")}</tr>
              <tr><td><strong>Action</strong></td>${list.map((p) => `<td><button type="button" class="btn btn-primary btn-sm" data-add-cart="${p.id}">Add to Cart</button></td>`).join("")}</tr>
            </tbody>
          </table>
        </div>`;
      document.getElementById("clear-compare-btn")?.addEventListener("click", () => {
        saveCompare([]);
        document.getElementById("aura-compare-modal").classList.remove("is-open");
      });
    }
    document.getElementById("aura-compare-modal").classList.add("is-open");
  }

  /* ------------------------------------------------------------------------
     8. PAGE RENDERERS
     ------------------------------------------------------------------------ */
  function renderRecentSection(targetId) {
    const el = document.getElementById(targetId);
    if (!el) return;
    const recent = getRecent().map(getProduct).filter(Boolean).slice(0, 4);
    if (!recent.length) { el.innerHTML = ""; return; }
    el.innerHTML = `<div class="section-head" style="margin-bottom:16px;"><div><div class="section-kicker">Your History</div><h2>Recently Viewed</h2></div></div>
      <div class="recent-grid">${recent.map((p) => `<a href="product.html?id=${encodeURIComponent(p.id)}" class="recent-card"><img src="${p.image}" alt="${p.name}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" /><div><strong style="font-size:0.84rem;display:block;">${p.name}</strong><span style="font-size:0.78rem;color:var(--ink-secondary);">${fmt(p.price)}</span></div></a>`).join("")}</div>`;
  }

  function renderHomeGrids() {
    const bind = (id, list) => { const el = document.getElementById(id); if (el) el.innerHTML = list.map((p) => productCardHTML(p)).join(""); };
    bind("home-flash-grid", PRODUCTS.filter((p) => p.flashSale).slice(0, 4));
    bind("home-trending-grid", PRODUCTS.filter((p) => p.featured === "trending").slice(0, 4));
    bind("home-deals-grid", PRODUCTS.filter((p) => p.featured === "deals").slice(0, 4));
    bind("home-recommended-grid", PRODUCTS.filter((p) => p.featured === "recommended").slice(0, 4));
    bind("home-bestsellers-grid", PRODUCTS.filter((p) => p.featured === "bestseller").slice(0, 4));
    bind("home-new-arrivals-grid", PRODUCTS.filter((p) => p.featured === "new").slice(0, 4));

    const renderBento = (id, catIds) => {
      const box = document.getElementById(id);
      if (!box) return;
      const items = PRODUCTS.filter((p) => catIds.includes(p.category)).slice(0, 4);
      box.innerHTML = items.map((p) => `
        <a href="product.html?id=${encodeURIComponent(p.id)}" class="fk-mini">
          <img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
          <strong>${p.brand}</strong>
          <span>${calcDiscountPct(p.price, p.mrp) > 0 ? `Up to ${calcDiscountPct(p.price, p.mrp)}% off` : fmt(p.price)}</span>
        </a>`).join("");
    };
    renderBento("fk-bento-electronics", ["smartphones", "laptops", "cameras", "gaming"]);
    renderBento("fk-bento-beauty", ["beauty", "personal-care"]);
    renderBento("fk-bento-home", ["appliances", "furniture", "kitchen", "sports"]);

    renderRecentSection("home-recent-root");
    initFlashTimer();
  }

  function initFlashTimer() {
    const el = document.getElementById("flash-countdown");
    if (!el) return;
    let secs = 4 * 3600 + 22 * 60 + 18;
    const tick = () => {
      const h = String(Math.floor(secs / 3600)).padStart(2, "0");
      const m = String(Math.floor((secs % 3600) / 60)).padStart(2, "0");
      const s = String(secs % 60).padStart(2, "0");
      el.textContent = `${h}h : ${m}m : ${s}s`;
      secs = secs > 0 ? secs - 1 : 4 * 3600;
    };
    tick();
    setInterval(tick, 1000);
  }

  function checkPinDeliverability(pin, productId) {
    const clean = (pin || "").trim();
    if (!/^[1-9][0-9]{5}$/.test(clean)) return { ok: false, msg: "Please enter a valid 6-digit Indian PIN code." };
    const restrictedPrefixes = ["79", "19", "403", "744", "17", "18"];
    const sum = (clean + productId).split("").reduce((a, ch) => a + ch.charCodeAt(0), 0);
    if (restrictedPrefixes.some((pf) => clean.startsWith(pf)) || sum % 5 === 0) {
      return { ok: false, msg: `Currently not deliverable to PIN ${clean}. Try another address or nearby hub.` };
    }
    const metro = ["11", "40", "56", "50", "60", "70", "30", "38", "41", "12", "20"].some((pf) => clean.startsWith(pf));
    return { ok: true, msg: metro ? `Express delivery available to ${clean} — Arrives in 1–2 days.` : `Standard delivery available to ${clean} — Arrives in 3–5 days.` };
  }

  function renderCategoriesPage() {
    const root = document.getElementById("categories-root");
    const pills = document.getElementById("categories-pills");
    const hero = document.getElementById("categories-hero");
    const countEl = document.getElementById("cat-view-count");
    const sortSel = document.getElementById("cat-sort-select");
    if (!root || !pills) return;

    const params = new URLSearchParams(window.location.search);
    const hashCat = (window.location.hash || "").replace("#", "");
    let activeCat = params.get("cat") || (CATEGORIES.some((c) => c.id === hashCat) ? hashCat : "smartphones");

    function renderActiveCategory(catId, updateUrl = false) {
      activeCat = catId;
      if (updateUrl && window.history && window.history.replaceState) {
        const url = catId === "all" ? "categories.html?cat=all" : `categories.html?cat=${encodeURIComponent(catId)}`;
        window.history.replaceState(null, "", url);
      }

      pills.innerHTML = `<button type="button" class="cat-switch-btn ${catId === "all" ? "is-active" : ""}" data-switch-cat="all">✨ All (${PRODUCTS.length})</button>` +
        CATEGORIES.map((c) => `<button type="button" class="cat-switch-btn ${catId === c.id ? "is-active" : ""}" data-switch-cat="${c.id}">${c.icon} ${c.name.split(" ")[0]}</button>`).join("");

      const sort = sortSel?.value || "popular";
      let items = catId === "all" ? PRODUCTS.slice() : PRODUCTS.filter((p) => p.category === catId);
      if (sort === "price-asc") items.sort((a, b) => a.price - b.price);
      else if (sort === "price-desc") items.sort((a, b) => b.price - a.price);
      else if (sort === "rating") items.sort((a, b) => (b.rating || 0) - (a.rating || 0));

      const catObj = getCategory(catId);
      if (hero) {
        hero.innerHTML = catId === "all"
          ? `<div class="cat-hero-banner"><div><div class="section-kicker">Complete Catalogue</div><h1 style="font-size:1.75rem;font-weight:800;">All 20 Departments</h1><p style="color:var(--ink-secondary);font-size:0.9rem;">Browse ${PRODUCTS.length} products across tech, fashion, beauty, appliances, sports and home.</p></div><a href="search.html" class="btn btn-primary btn-sm">Open Smart Filters &rarr;</a></div>`
          : `<div class="cat-hero-banner"><div><div class="section-kicker">Department ${catObj.num} of 20</div><h1 style="font-size:1.75rem;font-weight:800;">${catObj.icon} ${catObj.name}</h1><p style="color:var(--ink-secondary);font-size:0.9rem;">${catObj.desc}</p></div><a href="search.html?cat=${encodeURIComponent(catObj.id)}" class="btn btn-glass btn-sm">Filter ${catObj.name.split(" ")[0]} &rarr;</a></div>`;
      }
      if (countEl) countEl.textContent = `Showing ${items.length} product${items.length === 1 ? "" : "s"}`;
      root.innerHTML = items.map((p) => productCardHTML(p)).join("");
      syncCompareUI();
    }

    pills.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-switch-cat]");
      if (btn) renderActiveCategory(btn.getAttribute("data-switch-cat"), true);
    });
    sortSel?.addEventListener("change", () => renderActiveCategory(activeCat, false));

    renderActiveCategory(activeCat, false);
  }

  let activePDPSelection = null;
  function renderProductDetailPage() {
    const root = document.getElementById("pdp-root");
    if (!root) return;
    const params = new URLSearchParams(window.location.search);
    const p = getProduct(params.get("id") || "iphone-17-pro");
    if (!p) {
      root.innerHTML = `<div class="glass-panel" style="text-align:center;padding:56px 24px;"><h2>Product not found</h2><a href="categories.html" class="btn btn-primary" style="margin-top:12px;">Browse All Categories</a></div>`;
      return;
    }

    recordRecent(p.id);
    document.title = `${p.name} — Aura Store`;
    const cat = getCategory(p.category);
    const bc = document.getElementById("pdp-breadcrumb");
    if (bc) bc.innerHTML = `<a href="index.html">Home</a> &rsaquo; <a href="categories.html?cat=${p.category}">${cat ? cat.name : p.category}</a> &rsaquo; <span>${p.name}</span>`;

    const pct = calcDiscountPct(p.price, p.mrp);
    const wish = getWishlist().includes(p.id);
    const specRows = Object.entries(p.specs || {}).map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("");

    root.innerHTML = `
      <div>
        <div class="gallery-main" style="display:flex;align-items:center;justify-content:center;">
          <img id="pdp-main-img" src="${p.image}" alt="${p.name}" style="max-width:100%;max-height:100%;object-fit:contain;" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
        </div>
      </div>
      <div class="pdp-sticky-panel" id="pdp-variant-scope">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <span class="pill-tag">${p.brand}</span>
          <span class="pill-tag success">${p.stock || "In Stock"}</span>
          <span style="font-size:0.74rem;color:var(--ink-muted);">SKU: <span data-var-sku>${p.sku}</span></span>
        </div>
        <h1 style="font-size:clamp(1.55rem,2.8vw,2.15rem);font-weight:800;margin-bottom:10px;">${p.name}</h1>
        <div class="price-row" style="margin-bottom:10px;">
          <span class="price-now" style="font-size:2rem;" data-var-price>${fmt(p.price)}</span>
          <span class="price-mrp" style="font-size:1rem;" data-var-mrp>${p.mrp > p.price ? fmt(p.mrp) : ""}</span>
          <span class="pill-tag discount" data-var-disc style="${pct > 0 ? "" : "display:none;"}">${pct}% OFF</span>
        </div>
        <p style="font-size:0.9rem;color:var(--ink-secondary);margin-bottom:16px;">${p.desc}</p>
        ${variantControlsHTML(p)}
        <div class="qty-row">
          <label for="pdp-qty">Quantity</label>
          <select id="pdp-qty" class="qty-select"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option></select>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          ${p.stock === "Out of Stock"
            ? `<button type="button" class="btn btn-primary" style="flex:1;min-width:140px;" disabled>Currently Out of Stock</button>`
            : `<button type="button" class="btn btn-primary" style="flex:1;min-width:140px;" data-pdp-add="${p.id}">Add to Cart</button>
               <button type="button" class="btn btn-accent" style="flex:1;min-width:140px;" data-pdp-buy="${p.id}">Buy Now &rarr;</button>`}
          <button type="button" class="wish-label ${wish ? "is-active" : ""}" style="position:static;width:44px;height:44px;" data-wish-btn="${p.id}">${wish ? "&#9829;" : "&#9825;"}</button>
          <button type="button" class="btn btn-glass btn-sm" data-compare-btn="${p.id}">&#8646; Compare</button>
        </div>

        <div class="pin-checker">
          <div style="font-size:0.8rem;font-weight:700;margin-bottom:6px;">&#128205; Check Delivery Availability</div>
          <form id="pdp-pin-form" style="display:flex;gap:8px;">
            <input id="pdp-pin-input" class="input" type="text" maxlength="6" placeholder="Enter 6-digit PIN (e.g. 560038)" style="padding:8px 12px;font-size:0.82rem;" />
            <button type="submit" class="btn btn-primary btn-sm">Check</button>
          </form>
          <div id="pdp-pin-result" class="pin-status"></div>
        </div>
        <details class="pdp-accordion" open><summary>Technical Specifications</summary><div class="pdp-accordion-body">${specRows ? `<table class="spec-table" style="margin-top:0;">${specRows}</table>` : `<p>Standard retail specification.</p>`}</div></details>
        <details class="pdp-accordion"><summary>Dimensions, In the Box &amp; Compatibility</summary><div class="pdp-accordion-body"><p><strong>Dimensions:</strong> ${p.dimensions}</p><p><strong>In the box:</strong> ${(p.boxContents || []).join(", ")}</p><p><strong>Compatibility:</strong> ${p.compatibility}</p></div></details>
        <details class="pdp-accordion"><summary>Delivery, Warranty &amp; Returns</summary><div class="pdp-accordion-body"><p><strong>Delivery:</strong> ${p.delivery}</p><p><strong>Warranty:</strong> ${p.warranty}</p><p><strong>Returns:</strong> 7-day replacement window for defects.</p></div></details>
        <details class="pdp-accordion"><summary>Product Q&amp;A</summary><div class="pdp-accordion-body">${(p.faqs || []).map((f) => `<p style="margin-bottom:8px;"><strong>Q: ${f.q}</strong><br />A: ${f.a}</p>`).join("")}</div></details>
      </div>`;

    activePDPSelection = mountVariantConfigurator(document.getElementById("pdp-variant-scope"), p, { mainImgId: "pdp-main-img" });
    document.getElementById("pdp-pin-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = document.getElementById("pdp-pin-input")?.value || "";
      const res = checkPinDeliverability(val, p.id);
      const out = document.getElementById("pdp-pin-result");
      if (out) { out.className = `pin-status ${res.ok ? "ok" : "bad"}`; out.textContent = res.msg; }
    });
    const similar = PRODUCTS.filter((i) => i.category === p.category && i.id !== p.id).slice(0, 4);
    const simEl = document.getElementById("pdp-similar-grid");
    if (simEl) simEl.innerHTML = (similar.length ? similar : PRODUCTS.slice(0, 4)).map((x) => productCardHTML(x)).join("");
    renderRecentSection("pdp-recent-root");
  }

  function renderSearchPage() {
    const grid = document.getElementById("search-results-grid");
    if (!grid) return;

    const params = new URLSearchParams(window.location.search);
    const qInput = document.getElementById("search-page-input");
    const heading = document.getElementById("search-heading");
    const countEl = document.getElementById("search-count");
    const chipsEl = document.getElementById("active-filter-chips");
    const catSel = document.getElementById("filter-cat");
    const brandsWrap = document.getElementById("filter-brands-list");
    const slider = document.getElementById("filter-max-price");
    const sliderVal = document.getElementById("price-slider-val");
    const ratingSel = document.getElementById("filter-rating");
    const stockCb = document.getElementById("filter-instock");
    const sortSel = document.getElementById("filter-sort");

    if (catSel && !catSel.dataset.populated) {
      catSel.innerHTML = `<option value="all">All 20 Categories</option>` + CATEGORIES.map((c) => `<option value="${c.id}">${c.num}. ${c.name}</option>`).join("");
      catSel.dataset.populated = "1";
    }
    if (brandsWrap && !brandsWrap.dataset.populated) {
      const brands = Array.from(new Set(PRODUCTS.map((p) => p.brand))).sort();
      brandsWrap.innerHTML = brands.map((b) => `<label style="display:flex;align-items:center;gap:8px;font-size:0.8rem;cursor:pointer;"><input type="checkbox" name="sf-brand" value="${b}" /> ${b}</label>`).join("");
      brandsWrap.dataset.populated = "1";
    }

    let minDisc = 0;
    const state = {
      q: params.get("q") || "",
      cat: params.get("cat") || "all"
    };
    if (qInput && state.q) { qInput.value = state.q; recordSearch(state.q); }
    if (catSel && state.cat) catSel.value = state.cat;

    function getCheckedBrands() {
      return Array.from(document.querySelectorAll('input[name="sf-brand"]:checked')).map((el) => el.value);
    }

    function applyFilters() {
      const qRaw = (qInput?.value || "").trim();
      const q = qRaw.toLowerCase();
      const cat = catSel?.value || "all";
      const brands = getCheckedBrands();
      const maxPrice = Number(slider?.value || 250000);
      const minRating = parseFloat(ratingSel?.value || "0") || 0;
      const inStockOnly = Boolean(stockCb?.checked);
      const sort = sortSel?.value || "popular";

      if (sliderVal) sliderVal.textContent = maxPrice >= 250000 ? "Any Price" : `Up to ${fmt(maxPrice)}`;
      if (heading) heading.innerHTML = qRaw ? `Showing results for “<span class="search-hl">${esc(qRaw)}</span>”` : (cat !== "all" && getCategory(cat) ? `${getCategory(cat).icon} ${getCategory(cat).name}` : "Showing all products");

      const chips = [];
      if (qRaw) chips.push({ label: `Search: "${esc(qRaw)}"`, action: () => { qInput.value = ""; applyFilters(); } });
      if (cat !== "all" && getCategory(cat)) chips.push({ label: `Category: ${getCategory(cat).name}`, action: () => { catSel.value = "all"; applyFilters(); } });
      brands.forEach((b) => chips.push({ label: `Brand: ${b}`, action: () => { const el = document.querySelector(`input[name="sf-brand"][value="${b}"]`); if (el) el.checked = false; applyFilters(); } }));
      if (maxPrice < 250000) chips.push({ label: `Under ${fmt(maxPrice)}`, action: () => { slider.value = 250000; applyFilters(); } });
      if (minDisc > 0) chips.push({ label: `${minDisc}%+ OFF`, action: () => { minDisc = 0; applyFilters(); } });
      if (minRating > 0) chips.push({ label: `${minRating}★+`, action: () => { ratingSel.value = "0"; applyFilters(); } });

      if (chipsEl) {
        chipsEl.innerHTML = chips.map((c, idx) => `<button type="button" class="active-chip" data-chip-idx="${idx}">${c.label} &times;</button>`).join("");
        chipsEl.querySelectorAll("[data-chip-idx]").forEach((btn) => btn.addEventListener("click", () => chips[Number(btn.dataset.chipIdx)].action()));
      }

      let list = PRODUCTS.filter((p) => {
        if (cat !== "all" && p.category !== cat) return false;
        if (brands.length && !brands.includes(p.brand)) return false;
        if (p.price > maxPrice) return false;
        if (calcDiscountPct(p.price, p.mrp) < minDisc) return false;
        if ((p.rating || 0) < minRating) return false;
        if (inStockOnly && p.stock && p.stock !== "In Stock") return false;
        if (q) return `${p.name} ${p.brand} ${p.category} ${p.desc}`.toLowerCase().includes(q);
        return true;
      });

      if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
      else if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
      else if (sort === "discount") list.sort((a, b) => calcDiscountPct(b.price, b.mrp) - calcDiscountPct(a.price, a.mrp));
      else if (sort === "rating") list.sort((a, b) => (b.rating || 0) - (a.rating || 0));

      if (countEl) countEl.textContent = `${list.length} product${list.length === 1 ? "" : "s"} match your selection`;
      grid.innerHTML = list.length
        ? list.map((p) => productCardHTML(p, qRaw)).join("")
        : `<div class="glass-panel" style="grid-column:1/-1;text-align:center;padding:52px 24px;"><div style="font-size:2rem;margin-bottom:8px;">🔍</div><h3>No products found${qRaw ? ` for "${esc(qRaw)}"` : ""}</h3><p style="color:var(--ink-secondary);margin:8px 0 18px;">Try broadening your price slider, removing a brand filter, or clearing all filters.</p><button type="button" class="btn btn-primary btn-sm" id="clear-filters-empty">Clear All Filters</button></div>`;
      document.getElementById("clear-filters-empty")?.addEventListener("click", clearFilters);
      syncCompareUI();
    }

    function clearFilters() {
      if (qInput) qInput.value = "";
      if (catSel) catSel.value = "all";
      if (slider) slider.value = 250000;
      if (ratingSel) ratingSel.value = "0";
      if (stockCb) stockCb.checked = true;
      if (sortSel) sortSel.value = "popular";
      minDisc = 0;
      document.querySelectorAll('input[name="sf-brand"]').forEach((el) => (el.checked = false));
      document.querySelectorAll("[data-quick-price]").forEach((p) => p.classList.toggle("is-active", p.dataset.quickPrice === "250000"));
      document.querySelectorAll("[data-min-disc]").forEach((p) => p.classList.toggle("is-active", p.dataset.minDisc === "0"));
      applyFilters();
    }

    [qInput, catSel, slider, ratingSel, stockCb, sortSel].forEach((el) => {
      if (el) { el.addEventListener("input", applyFilters); el.addEventListener("change", applyFilters); }
    });
    brandsWrap?.addEventListener("change", applyFilters);
    document.querySelectorAll("[data-quick-price]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (slider) slider.value = btn.dataset.quickPrice;
        document.querySelectorAll("[data-quick-price]").forEach((x) => x.classList.toggle("is-active", x === btn));
        applyFilters();
      });
    });
    document.querySelectorAll("[data-min-disc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        minDisc = Number(btn.dataset.minDisc || 0);
        document.querySelectorAll("[data-min-disc]").forEach((x) => x.classList.toggle("is-active", x === btn));
        applyFilters();
      });
    });
    document.getElementById("clear-filters-btn")?.addEventListener("click", clearFilters);
    applyFilters();
  }

  function renderFullCart() {
    const itemsEl = document.getElementById("cart-items-root");
    const summaryEl = document.getElementById("cart-summary-root");
    if (!itemsEl || !summaryEl) return;

    const cart = getCart();
    if (!cart.length) {
      itemsEl.innerHTML = `<div style="text-align:center;padding:48px 16px;"><div style="font-size:2.4rem;margin-bottom:10px;">🛒</div><h3 style="margin-bottom:6px;">Your cart is empty</h3><p style="color:var(--ink-secondary);font-size:0.88rem;margin-bottom:18px;">Explore our 20 categories and choose your preferred variants.</p><a href="categories.html" class="btn btn-primary">Explore Categories</a></div>`;
      summaryEl.innerHTML = `<h2 style="font-size:1.12rem;font-weight:700;margin-bottom:12px;">Order Summary</h2><p style="font-size:0.88rem;color:var(--ink-secondary);">Subtotal (0 items): <strong>₹0</strong></p>`;
      return;
    }

    let totalMrp = 0;
    let subtotal = 0;
    itemsEl.innerHTML = cart.map((item) => {
      const p = getProduct(item.id);
      if (!p) return "";
      const unit = Number(item.price || p.price);
      const unitMrp = Number(item.mrp || p.mrp || unit);
      totalMrp += unitMrp * item.qty;
      subtotal += unit * item.qty;
      const meta = [item.color, item.option, item.protection].filter(Boolean).join(" • ");
      return `
        <div class="cart-item-row">
          <a href="product.html?id=${encodeURIComponent(p.id)}" class="cart-thumb"><img src="${p.image}" alt="${p.name}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" /></a>
          <div>
            <div class="card-brand">${p.brand}</div>
            <a href="product.html?id=${encodeURIComponent(p.id)}" class="card-title">${p.name}</a>
            ${meta ? `<div style="font-size:0.76rem;color:var(--ink-muted);margin:2px 0;">${meta}</div>` : ""}
            <p class="stock-ok" style="font-size:0.76rem;">${p.stock || "In Stock"} &bull; ${p.delivery || "Free delivery"}</p>
            <div style="display:flex;align-items:center;gap:12px;margin-top:8px;flex-wrap:wrap;">
              <div class="qty-stepper"><button type="button" data-qty-dec="${item.key}">&minus;</button><span>${item.qty}</span><button type="button" data-qty-inc="${item.key}">+</button></div>
              <button type="button" class="remove-btn" data-remove-cart="${item.key}">Remove</button>
            </div>
          </div>
          <div style="text-align:right;"><div class="price-now">${fmt(unit * item.qty)}</div>${unitMrp > unit ? `<div class="price-mrp">${fmt(unitMrp * item.qty)}</div>` : ""}</div>
        </div>`;
    }).join("");

    const savings = Math.max(0, totalMrp - subtotal);
    const cp = evalCoupon(subtotal);
    const grandTotal = Math.max(0, subtotal - cp.off);

    // Sync real NPCI UPI deep-link for [REMOVED-UPI]
    const upiVpa = "[REMOVED-UPI]";
    const upiDraftRef = `AUR-${String(grandTotal)}-${new Date().getFullYear()}`;
    const upiUrl = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent("Aura Store")}&tr=${encodeURIComponent(upiDraftRef)}&am=${encodeURIComponent(grandTotal.toFixed(2))}&cu=INR&tn=${encodeURIComponent("Aura Store Order " + upiDraftRef)}`;
    const upiLinkEl = document.getElementById("upi-pay-link");
    const upiAmtEl = document.getElementById("upi-amount-label");
    if (upiLinkEl) upiLinkEl.href = upiUrl;
    if (upiAmtEl) upiAmtEl.textContent = `Payable: ${fmt(grandTotal)}`;
    const copyUpiBtn = document.getElementById("copy-upi-btn");
    if (copyUpiBtn && !copyUpiBtn.dataset.bound) {
      copyUpiBtn.dataset.bound = "1";
      copyUpiBtn.addEventListener("click", () => {
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(upiVpa).catch(() => {});
        showToast(`Copied UPI ID: ${upiVpa}`);
      });
    }

    summaryEl.innerHTML = `
      <h2 style="font-size:1.12rem;font-weight:700;margin-bottom:14px;">Order Summary</h2>
      ${couponWidgetHTML(subtotal)}
      <div style="display:grid;gap:9px;font-size:0.86rem;padding-bottom:14px;border-bottom:1px solid var(--hairline);">
        <div style="display:flex;justify-content:space-between;"><span>Total MRP</span><span>${fmt(totalMrp)}</span></div>
        <div style="display:flex;justify-content:space-between;color:var(--success);"><span>Discount on MRP</span><span>&minus;${fmt(savings)}</span></div>
        ${cp.off > 0 ? `<div style="display:flex;justify-content:space-between;color:var(--success);"><span>Coupon (${cp.code})</span><span>&minus;${fmt(cp.off)}</span></div>` : ""}
        <div style="display:flex;justify-content:space-between;"><span>Delivery Charges</span><span class="stock-ok">FREE</span></div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:1.22rem;font-weight:800;padding:14px 0;"><span>Total Amount</span><span>${fmt(grandTotal)}</span></div>
      <button type="button" id="place-order-btn" class="btn btn-accent btn-full">Review &amp; Record Order &rarr;</button>
      <p style="font-size:0.74rem;color:var(--ink-muted);text-align:center;margin-top:10px;">UPI deep-link ready for <strong>${upiVpa}</strong> &bull; Verification pending until confirmed.</p>`;

    document.getElementById("place-order-btn")?.addEventListener("click", () => {
      const ref = "AUR-2026-" + Math.floor(1000 + Math.random() * 9000);
      const utr = (document.getElementById("upi-utr-input")?.value || "").trim();
      const orders = readJSON(ORDERS_KEY, []);
      orders.unshift({
        ref,
        date: new Date().toLocaleDateString("en-IN"),
        total: grandTotal,
        count: cart.reduce((s, i) => s + i.qty, 0),
        paymentStatus: utr ? "UTR Submitted (Pending Verification)" : "Awaiting Payment Verification",
        utr: utr || undefined
      });
      writeJSON(ORDERS_KEY, orders.slice(0, 10));
      writeJSON(CART_KEY, []);
      writeJSON(COUPON_KEY, "");
      syncBadges();
      renderDrawerCart();
      renderFullCart();
      const modal = document.getElementById("order-confirmed");
      const msgEl = document.getElementById("confirmed-order-summary");
      if (msgEl) {
        msgEl.innerHTML = `Reference <strong>#${ref}</strong> &bull; Total <strong>${fmt(grandTotal)}</strong>.${utr ? `<br />UTR recorded: <strong>${esc(utr)}</strong> (pending manual verification).` : `<br />Saved to My Orders. Pay via UPI <strong>${upiVpa}</strong> if not yet completed.`}`;
      }
      if (modal) modal.classList.add("is-open");
    });
  }

  function renderWishlistPage() {
    const el = document.getElementById("account-wishlist-root");
    if (!el) return;
    const ids = getWishlist();
    if (!ids.length) { el.innerHTML = `<p style="font-size:0.86rem;color:var(--ink-secondary);">No saved items yet. Tap the heart icon on any product to bookmark it here.</p>`; return; }
    el.innerHTML = `<div class="field-row">${ids.map((id) => {
      const p = getProduct(id);
      if (!p) return "";
      return `<div class="review-card" style="display:flex;align-items:center;gap:12px;margin:0;justify-content:space-between;"><a href="product.html?id=${encodeURIComponent(p.id)}" style="display:flex;align-items:center;gap:10px;min-width:0;"><img src="${p.image}" alt="${p.name}" style="width:52px;height:40px;object-fit:contain;background:#fff;border-radius:8px;padding:4px;flex-shrink:0;" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" /><div style="min-width:0;"><strong style="font-size:0.82rem;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${p.name}</strong><span style="font-size:0.76rem;color:var(--ink-secondary);">${fmt(p.price)}</span></div></a><button type="button" class="remove-btn" data-wish-btn="${p.id}">Remove</button></div>`;
    }).join("")}</div>`;
  }

  function initAccountDashboard() {
    const navBtns = document.querySelectorAll("[data-acc-tab]");
    if (!navBtns.length) return;

    function activateTab(name) {
      document.querySelectorAll(".account-nav-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.accTab === name));
      document.querySelectorAll(".account-pane").forEach((p) => p.classList.toggle("is-active", p.dataset.accPane === name));
      if (name === "recent") renderRecentSection("account-recent-root");
    }

    navBtns.forEach((b) => b.addEventListener("click", (e) => {
      const target = b.dataset.accTab;
      if (target) { e.preventDefault(); activateTab(target); }
    }));

    const hash = (window.location.hash || "").replace("#", "");
    if (hash && document.querySelector(`[data-acc-pane="${hash}"]`)) activateTab(hash);

    // Profile load/save
    const prof = readJSON(PROFILE_KEY, { first: "Aura", last: "Member", email: "", phone: "" });
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ""; };
    setVal("prof-first", prof.first === "Aura" ? "" : prof.first);
    setVal("prof-last", prof.last === "Member" ? "" : prof.last);
    setVal("prof-email", prof.email);
    setVal("prof-phone", prof.phone);
    const greet = document.getElementById("acc-greeting-name");
    const av = document.getElementById("acc-avatar");
    if (greet) greet.textContent = `${prof.first} ${prof.last}`.trim();
    if (av) av.textContent = (prof.first || "A").slice(0, 1).toUpperCase();

    document.getElementById("profile-save-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const next = {
        first: document.getElementById("prof-first").value.trim() || "Aura",
        last: document.getElementById("prof-last").value.trim(),
        email: document.getElementById("prof-email").value.trim(),
        phone: document.getElementById("prof-phone").value.trim()
      };
      writeJSON(PROFILE_KEY, next);
      if (greet) greet.textContent = `${next.first} ${next.last}`.trim();
      if (av) av.textContent = next.first.slice(0, 1).toUpperCase();
      const msg = e.target.querySelector(".auth-msg");
      if (msg) { msg.className = "auth-msg ok"; msg.textContent = "Profile updated and saved in this browser."; }
    });

    // Saved Addresses
    const renderAddresses = () => {
      const listEl = document.getElementById("saved-addresses-list");
      if (!listEl) return;
      const addrs = readJSON(ADDR_KEY, [{ label: "Home", pin: "560038", line: "221B Indiranagar, Bengaluru, Karnataka" }]);
      listEl.innerHTML = addrs.map((a, i) => `
        <div class="review-card" style="display:flex;justify-content:space-between;align-items:start;gap:12px;margin:0;">
          <div><span class="pill-tag" style="margin-bottom:6px;">${esc(a.label)}</span><p style="font-size:0.84rem;color:var(--ink-secondary);">${esc(a.line)} &bull; <strong>${esc(a.pin)}</strong></p></div>
          <button type="button" class="remove-btn" data-del-addr="${i}">Delete</button>
        </div>`).join("");
    };
    renderAddresses();

    document.getElementById("add-address-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const addrs = readJSON(ADDR_KEY, [{ label: "Home", pin: "560038", line: "221B Indiranagar, Bengaluru, Karnataka" }]);
      addrs.push({
        label: document.getElementById("ad-label").value.trim(),
        pin: document.getElementById("ad-pin").value.trim(),
        line: document.getElementById("ad-line").value.trim()
      });
      writeJSON(ADDR_KEY, addrs);
      e.target.reset();
      renderAddresses();
      showToast("Address saved!");
    });

    document.addEventListener("click", (e) => {
      const del = e.target.closest("[data-del-addr]");
      if (del) {
        const addrs = readJSON(ADDR_KEY, []);
        addrs.splice(Number(del.dataset.delAddr), 1);
        writeJSON(ADDR_KEY, addrs);
        renderAddresses();
        showToast("Address removed.");
      }
    });

    // Order History
    const ordEl = document.getElementById("orders-history-root");
    if (ordEl) {
      const orders = readJSON(ORDERS_KEY, []);
      ordEl.innerHTML = orders.length
        ? orders.map((o) => `<div class="review-card" style="display:flex;justify-content:space-between;align-items:center;gap:12px;"><div><strong>#${o.ref}</strong><div style="font-size:0.8rem;color:var(--ink-secondary);">${o.date} &bull; ${o.count} item${o.count > 1 ? "s" : ""}${o.paymentStatus ? ` &bull; ${o.paymentStatus}` : ""}${o.utr ? ` (UTR: ${esc(o.utr)})` : ""}</div></div><strong>${fmt(o.total)}</strong></div>`).join("")
        : `<p style="font-size:0.86rem;color:var(--ink-secondary);">No orders placed yet in this browser.</p>`;
    }
  }

  /* ------------------------------------------------------------------------
     9. GLOBAL FLOATING UI, 3D TILT, SEARCH SUGGESTIONS & DELEGATION
     ------------------------------------------------------------------------ */
  function mountGlobalFloatingUI() {
    if (!document.getElementById("aura-compare-fab")) {
      const fab = document.createElement("button");
      fab.id = "aura-compare-fab"; fab.type = "button"; fab.className = "compare-fab";
      fab.addEventListener("click", openCompareModal);
      document.body.appendChild(fab);
    }
    if (!document.getElementById("aura-back-top")) {
      const btn = document.createElement("button");
      btn.id = "aura-back-top"; btn.type = "button"; btn.className = "back-top-btn";
      btn.setAttribute("aria-label", "Back to top"); btn.innerHTML = "&uarr;";
      btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
      document.body.appendChild(btn);
      window.addEventListener("scroll", () => btn.classList.toggle("is-visible", window.scrollY > 360), { passive: true });
    }
    if (!document.querySelector(".mobile-dock")) {
      const dock = document.createElement("nav");
      dock.className = "mobile-dock"; dock.setAttribute("aria-label", "Mobile navigation");
      dock.innerHTML = `<a href="index.html"><span>&#8962;</span><span>Home</span></a><a href="categories.html"><span>&#9776;</span><span>Browse</span></a><a href="search.html"><span>&#128269;</span><span>Search</span></a><a href="account.html#wishlist"><span>&#9825;</span><span>Saved</span></a><button type="button" data-open-cart><span>&#128722;</span><span>Cart</span></button>`;
      document.body.appendChild(dock);
    }
  }

  function init3DTilt() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.addEventListener("mousemove", (e) => {
      const card = e.target.closest(".product-card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--ry", `${(((e.clientX - r.left) / r.width - 0.5) * 6).toFixed(2)}deg`);
      card.style.setProperty("--rx", `${((-(e.clientY - r.top) / r.height + 0.5) * 6).toFixed(2)}deg`);
    });
    document.addEventListener("mouseout", (e) => {
      const card = e.target.closest(".product-card");
      if (card && !card.contains(e.relatedTarget)) { card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg"); }
    });
  }

  function initHeaderSearch() {
    document.querySelectorAll(".search-shell").forEach((shell) => {
      const input = shell.querySelector("input[type='search']");
      const suggest = shell.querySelector(".search-suggestions");
      const form = shell.querySelector("form");
      if (!input || !suggest) return;
      form?.addEventListener("submit", () => recordSearch(input.value));
      const render = () => {
        const q = input.value.trim().toLowerCase();
        const recent = !q ? getRecentSearches() : [];
        const matches = q ? PRODUCTS.filter((p) => `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(q)).slice(0, 6) : PRODUCTS.slice(0, 4);
        let html = "";
        if (recent.length) html += `<div class="suggest-label">Recent Searches</div>` + recent.map((t) => `<a href="search.html?q=${encodeURIComponent(t)}" class="suggest-item">${t} <span>Search</span></a>`).join("");
        html += `<div class="suggest-label">${q ? `Matches for "${input.value.trim()}"` : "Popular Products"}</div>` +
          (matches.length ? matches.map((p) => `<a href="product.html?id=${encodeURIComponent(p.id)}" class="suggest-item">${highlightText(p.name, q)} <span>${fmt(p.price)}</span></a>`).join("") : `<div style="padding:8px 10px;font-size:0.82rem;color:var(--ink-muted);">No matches for "${esc(input.value)}"</div>`);
        suggest.innerHTML = html;
      };
      input.addEventListener("focus", render);
      input.addEventListener("input", render);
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
        if (msgBox) { msgBox.className = "auth-msg ok"; msgBox.textContent = form.getAttribute("data-success-msg") || "Saved."; }
      });
    });
  }

  document.addEventListener("submit", (e) => {
    const cf = e.target.closest("[data-coupon-form]");
    if (cf) {
      e.preventDefault();
      const sub = getCart().reduce((s, i) => s + Number(i.price || getProduct(i.id)?.price || 0) * i.qty, 0);
      applyCouponCode(cf.querySelector('input[name="code"]')?.value || "", sub);
    }
  });

  document.addEventListener("click", (e) => {
    const qcp = e.target.closest("[data-quick-coupon]");
    if (qcp) {
      const sub = getCart().reduce((s, i) => s + Number(i.price || getProduct(i.id)?.price || 0) * i.qty, 0);
      applyCouponCode(qcp.dataset.quickCoupon, sub);
      return;
    }
    if (e.target.closest("[data-remove-coupon]")) { removeCoupon(); return; }

    const addBtn = e.target.closest("[data-add-cart]");
    if (addBtn) {
      e.preventDefault(); e.stopPropagation();
      addToCart(addBtn.getAttribute("data-add-cart"), 1);
      addBtn.classList.add("is-added"); const old = addBtn.textContent; addBtn.textContent = "✓ Added";
      setTimeout(() => { addBtn.classList.remove("is-added"); addBtn.textContent = old; }, 1100);
      return;
    }
    const qvBtn = e.target.closest("[data-quick-view]");
    if (qvBtn) { e.preventDefault(); e.stopPropagation(); openQuickView(qvBtn.getAttribute("data-quick-view")); return; }
    const wishBtn = e.target.closest("[data-wish-btn]");
    if (wishBtn) { e.preventDefault(); e.stopPropagation(); toggleWishlist(wishBtn.getAttribute("data-wish-btn")); return; }
    const cmpBtn = e.target.closest("[data-compare-btn]");
    if (cmpBtn) { e.preventDefault(); e.stopPropagation(); toggleCompare(cmpBtn.getAttribute("data-compare-btn")); return; }
    const qtyInc = e.target.closest("[data-qty-inc]");
    if (qtyInc) { e.preventDefault(); e.stopPropagation(); updateQty(qtyInc.getAttribute("data-qty-inc"), 1); return; }
    const qtyDec = e.target.closest("[data-qty-dec]");
    if (qtyDec) { e.preventDefault(); e.stopPropagation(); updateQty(qtyDec.getAttribute("data-qty-dec"), -1); return; }
    const remBtn = e.target.closest("[data-remove-cart]");
    if (remBtn) { e.preventDefault(); e.stopPropagation(); removeFromCart(remBtn.getAttribute("data-remove-cart")); return; }

    const qvAdd = e.target.closest("[data-qv-add]");
    if (qvAdd) { addToCart(qvAdd.dataset.qvAdd, Number(document.getElementById("qv-qty-select")?.value || 1), activeQVSelection ? activeQVSelection() : {}); return; }
    const qvBuy = e.target.closest("[data-qv-buy]");
    if (qvBuy) { addToCart(qvBuy.dataset.qvBuy, Number(document.getElementById("qv-qty-select")?.value || 1), activeQVSelection ? activeQVSelection() : {}); window.location.href = "cart.html"; return; }
    const pdpAdd = e.target.closest("[data-pdp-add]");
    if (pdpAdd) { addToCart(pdpAdd.dataset.pdpAdd, Number(document.getElementById("pdp-qty")?.value || 1), activePDPSelection ? activePDPSelection() : {}); return; }
    const pdpBuy = e.target.closest("[data-pdp-buy]");
    if (pdpBuy) { addToCart(pdpBuy.dataset.pdpBuy, Number(document.getElementById("pdp-qty")?.value || 1), activePDPSelection ? activePDPSelection() : {}); window.location.href = "cart.html"; return; }

    if (e.target.closest("[data-open-cart]")) { e.preventDefault(); ensureCartDrawer(); renderDrawerCart(); document.getElementById("aura-cart-drawer").classList.add("is-open"); return; }
    const closeBtn = e.target.closest("[data-close-overlay]");
    if (closeBtn) { e.preventDefault(); document.getElementById(closeBtn.dataset.closeOverlay)?.classList.remove("is-open"); }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-overlay.is-open, .drawer-overlay.is-open, .mega-wrap.is-open").forEach((el) => el.classList.remove("is-open"));
    }
  });


  /* ------------------------------------------------------------------------
     10. SMOOTH LOADING BAR & OFFLINE SUPPORT OVERLAY
     ------------------------------------------------------------------------ */
  function initLoadBar() {
    if (document.getElementById("aura-load-bar")) return;
    const bar = document.createElement("div");
    bar.id = "aura-load-bar";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    const done = () => {
      bar.classList.add("is-done");
      setTimeout(() => bar.remove(), 420);
    };
    if (document.readyState === "complete") setTimeout(done, 180);
    else window.addEventListener("load", () => setTimeout(done, 180), { once: true });
  }

  function initOfflineSupport() {
    if (document.getElementById("aura-offline-overlay")) return;
    const overlay = document.createElement("div");
    overlay.id = "aura-offline-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "No Internet Connection");
    overlay.innerHTML = `
      <div class="offline-card">
        <div class="offline-badge">&#9888; No Internet Connection</div>
        <h2 style="font-size:1.35rem;font-weight:800;margin-bottom:8px;">You appear to be offline</h2>
        <p style="font-size:0.86rem;color:var(--ink-secondary);line-height:1.5;">
          Please check your Wi-Fi or mobile data. If you need help with an order or delivery, contact Aura Store Customer Care directly.
        </p>
        <div class="offline-info-box">
          <div class="offline-info-row">
            <span>Customer Service Number</span>
            <a href="tel:+919305351193">+91 93053 51193</a>
          </div>
          <div class="offline-info-row">
            <span>Registered Office &amp; Store Address</span>
            <strong>Aura Store Retail Pvt. Ltd., 48 Residency Road, Shanthala Nagar, Ashok Nagar, Bengaluru, Karnataka &mdash; 560025</strong>
          </div>
          <div class="offline-info-row">
            <span>Support Hours</span>
            <strong>Mon&ndash;Sat, 9:00 AM &ndash; 8:00 PM IST</strong>
          </div>
        </div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" id="offline-retry-btn">Retry Connection</button>
          <button type="button" class="btn btn-glass btn-sm" id="offline-dismiss-btn">Continue Offline</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    const sync = () => overlay.classList.toggle("is-open", !navigator.onLine);
    window.addEventListener("offline", sync);
    window.addEventListener("online", () => {
      overlay.classList.remove("is-open");
      if (typeof showToast === "function") showToast("Back online!");
    });
    document.getElementById("offline-retry-btn")?.addEventListener("click", () => {
      if (navigator.onLine) {
        overlay.classList.remove("is-open");
        window.location.reload();
      } else if (typeof showToast === "function") {
        showToast("Still offline — call +91 93053 51193 for assistance.");
      }
    });
    document.getElementById("offline-dismiss-btn")?.addEventListener("click", () => {
      overlay.classList.remove("is-open");
    });
    if (!navigator.onLine) sync();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initLoadBar();
    initOfflineSupport();
    initMegaMenu();
    mountGlobalFloatingUI();
    syncBadges();
    renderHomeGrids();
    renderCategoriesPage();
    renderProductDetailPage();
    renderSearchPage();
    renderFullCart();
    renderWishlistPage();
    initAccountDashboard();
    syncWishlistButtons();
    syncCompareUI();
    initHeaderSearch();
    initAccountForms();
    init3DTilt();
  });
})();
