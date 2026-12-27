/**
 * Aura Store — Unified Commerce Engine
 * Persistent Cart (variant-aware), Wishlist, Product Comparison,
 * Recently Viewed & Searched, Interactive Variant Selectors (Color/Storage/
 * Size/RAM/Warranty), Quick View, Dynamic PDP, Search & Filters,
 * 3D Tilt Effects, Back-to-Top, and Mobile Bottom Dock.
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
      /* ignore private-mode storage limits */
    }
  }

  function getProduct(id) {
    return PRODUCTS.find((p) => p.id === id) || null;
  }

  function getCategory(id) {
    return CATEGORIES.find((c) => c.id === id) || null;
  }

  function calcDiscountPct(price, mrp) {
    if (!mrp || mrp <= price) return 0;
    return Math.round(((mrp - price) / mrp) * 100);
  }

  function getCart() {
    const items = readJSON(CART_KEY, []);
    return Array.isArray(items)
      ? items.filter((i) => i && getProduct(i.id) && Number(i.qty) >= 1)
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

  function getRecent() {
    return readJSON(RECENT_KEY, []).filter((x) => getProduct(x));
  }

  function recordSearch(term) {
    const clean = (term || "").trim();
    if (!clean) return;
    const prev = readJSON(SEARCH_KEY, []).filter((t) => t.toLowerCase() !== clean.toLowerCase());
    prev.unshift(clean);
    writeJSON(SEARCH_KEY, prev.slice(0, 5));
  }

  function getRecentSearches() {
    const arr = readJSON(SEARCH_KEY, []);
    return Array.isArray(arr) ? arr : [];
  }

  /* ------------------------------------------------------------------------
     2. NOTIFICATIONS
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
      const id = btn.getAttribute("data-compare-btn");
      const active = list.includes(id);
      btn.classList.toggle("is-active", active);
      btn.setAttribute("title", active ? "Remove from compare" : "Compare product");
    });
    const fab = document.getElementById("aura-compare-fab");
    if (fab) {
      fab.classList.toggle("is-visible", list.length > 0);
      fab.innerHTML = `&#8646; Compare (${list.length}/3)`;
    }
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
    if (existing) {
      existing.qty = Math.min(20, existing.qty + safeQty);
    } else {
      cart.push({ key, id: productId, qty: safeQty, color, option, protection, price: unitPrice, mrp: unitMrp });
    }
    saveCart(cart);
    const summary = [color, option].filter(Boolean).join(" • ");
    showToast(`Added ${p.name}${summary ? ` (${summary})` : ""} to cart`);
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
    const next = getCart().filter((i) => i.key !== itemKey && i.id !== itemKey);
    saveCart(next);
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
     5. REUSABLE PRODUCT CARD
     ------------------------------------------------------------------------ */
  function productCardHTML(p) {
    const pct = calcDiscountPct(p.price, p.mrp);
    const wish = getWishlist().includes(p.id);
    const cmp = getCompare().includes(p.id);
    const dots = (p.colorOptions || []).slice(0, 4);
    const stars = "★".repeat(Math.round(p.rating || 4));
    return `
      <article class="product-card" data-product-id="${p.id}">
        <button type="button" class="wish-label ${wish ? "is-active" : ""}" data-wish-btn="${p.id}" aria-label="Toggle wishlist for ${p.name}" aria-pressed="${wish}">${wish ? "&#9829;" : "&#9825;"}</button>
        <button type="button" class="compare-chip ${cmp ? "is-active" : ""}" data-compare-btn="${p.id}" aria-label="Compare ${p.name}">&#8646;</button>
        <a href="product.html?id=${encodeURIComponent(p.id)}" class="card-media">
          ${pct > 0 ? `<span class="card-badge">${pct}% OFF</span>` : ""}
          <img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
        </a>
        <div>
          <div class="card-meta-row">
            <span class="card-brand">${p.brand}</span>
            <span class="card-rating"><span class="stars">${stars}</span> ${p.rating ? p.rating.toFixed(1) : "New"}</span>
          </div>
          <a href="product.html?id=${encodeURIComponent(p.id)}" class="card-title">${p.name}</a>
          ${dots.length ? `<div class="card-dots" aria-label="Available finishes">${dots.map((d) => `<span class="card-dot" style="background:${d.hex};" title="${d.name}"></span>`).join("")}</div>` : ""}
          <p class="card-desc">${p.desc}</p>
          <div class="price-row">
            <span class="price-now">${fmt(p.price)}</span>
            ${p.mrp > p.price ? `<span class="price-mrp">${fmt(p.mrp)}</span>` : ""}
          </div>
          <div class="stock-delivery">
            <span class="stock-ok">${p.stock || "In Stock"}</span>
            <span>${p.delivery || "Free Delivery"}</span>
          </div>
          <div class="card-hover-hint">${p.warranty || "Official manufacturer warranty"}</div>
          <div class="card-actions">
            <button type="button" class="add-btn" data-add-cart="${p.id}">Add to Cart</button>
            <button type="button" class="btn btn-glass btn-sm" data-quick-view="${p.id}">Quick View</button>
          </div>
        </div>
      </article>
    `;
  }

  /* ------------------------------------------------------------------------
     6. VARIANT CONFIGURATOR (SHARED BETWEEN QUICK VIEW & PDP)
     ------------------------------------------------------------------------ */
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
      const priceEl = container.querySelector("[data-var-price]");
      const mrpEl = container.querySelector("[data-var-mrp]");
      const discEl = container.querySelector("[data-var-disc]");
      const colNameEl = container.querySelector("[data-var-color-name]");
      const optNameEl = container.querySelector("[data-var-opt-name]");
      const skuEl = container.querySelector("[data-var-sku]");
      const imgEl = document.getElementById(opts.mainImgId);

      if (priceEl) priceEl.textContent = fmt(sel.price);
      if (mrpEl) {
        mrpEl.textContent = sel.mrp > sel.price ? fmt(sel.mrp) : "";
        mrpEl.style.display = sel.mrp > sel.price ? "inline" : "none";
      }
      if (discEl) {
        discEl.textContent = pct > 0 ? `${pct}% OFF • Save ${fmt(sel.mrp - sel.price)}` : "";
        discEl.style.display = pct > 0 ? "inline-flex" : "none";
      }
      if (colNameEl) colNameEl.textContent = sel.color;
      if (optNameEl) optNameEl.textContent = sel.option;
      if (skuEl) skuEl.textContent = sel.sku;

      if (imgEl && sel.colorObj) {
        if (sel.colorObj.image) imgEl.src = sel.colorObj.image;
        imgEl.style.filter = sel.colorObj.filter || "none";
      }

      container.querySelectorAll("[data-select-color]").forEach((btn) => {
        btn.classList.toggle("is-selected", Number(btn.dataset.selectColor) === state.colorIdx);
      });
      container.querySelectorAll("[data-select-opt]").forEach((btn) => {
        btn.classList.toggle("is-selected", Number(btn.dataset.selectOpt) === state.optIdx);
      });
      container.querySelectorAll("[data-select-prot]").forEach((btn) => {
        btn.classList.toggle("is-selected", Number(btn.dataset.selectProt) === state.protIdx);
      });
    }

    container.addEventListener("click", (e) => {
      const cBtn = e.target.closest("[data-select-color]");
      if (cBtn && !cBtn.disabled) {
        state.colorIdx = Number(cBtn.dataset.selectColor);
        updateDisplay();
        return;
      }
      const oBtn = e.target.closest("[data-select-opt]");
      if (oBtn && !oBtn.disabled) {
        state.optIdx = Number(oBtn.dataset.selectOpt);
        updateDisplay();
        return;
      }
      const pBtn = e.target.closest("[data-select-prot]");
      if (pBtn) {
        state.protIdx = Number(pBtn.dataset.selectProt);
        updateDisplay();
      }
    });

    updateDisplay();
    return getSelection;
  }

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
                title="${c.name}${c.available === false ? " (Currently unavailable)" : ""}"
                aria-label="${c.name}"
                ${c.available === false ? "disabled" : ""}></button>
            `).join("")}
          </div>
        </div>` : ""}

      ${options.length ? `
        <div style="margin-bottom:14px;">
          <div class="variant-group-label">${p.optionLabel || "Variant"}: <span data-var-opt-name>${options[0].label}</span></div>
          <div class="variant-pills" style="margin:0;">
            ${options.map((o, i) => `
              <button type="button" class="variant-btn ${i === 0 ? "is-selected" : ""}"
                data-select-opt="${i}"
                ${o.available === false ? "disabled" : ""}>${o.label}</button>
            `).join("")}
          </div>
        </div>` : ""}

      ${protections.length ? `
        <div style="margin-bottom:14px;">
          <div class="variant-group-label">Coverage Plan</div>
          <div class="variant-pills" style="margin:0;">
            ${protections.map((pr, i) => `
              <button type="button" class="variant-btn ${i === 0 ? "is-selected" : ""}"
                data-select-prot="${i}">${pr.label}</button>
            `).join("")}
          </div>
        </div>` : ""}
    `;
  }

  /* ------------------------------------------------------------------------
     7. CART DRAWER, QUICK VIEW & COMPARE MODAL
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
          <p style="font-size:0.84rem;color:var(--ink-secondary);margin-bottom:18px;">Explore 20 departments and pick your preferred finishes and configurations.</p>
          <a href="categories.html" class="btn btn-primary btn-sm">Browse Categories</a>
        </div>`;
      foot.innerHTML = "";
      return;
    }

    let subtotal = 0;
    body.innerHTML = cart
      .map((item) => {
        const p = getProduct(item.id);
        if (!p) return "";
        const unit = Number(item.price || p.price);
        const line = unit * item.qty;
        subtotal += line;
        const meta = [item.color, item.option].filter(Boolean).join(" • ");
        return `
          <div class="review-card" style="display:grid;grid-template-columns:64px 1fr;gap:12px;align-items:center;padding:12px;">
            <a href="product.html?id=${encodeURIComponent(p.id)}" style="background:#fff;border-radius:10px;padding:6px;aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;border:1px solid var(--hairline);">
              <img src="${p.image}" alt="${p.name}" style="width:100%;height:100%;object-fit:contain;" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
            </a>
            <div>
              <a href="product.html?id=${encodeURIComponent(p.id)}" style="font-size:0.84rem;font-weight:700;display:block;line-height:1.25;">${p.name}</a>
              ${meta ? `<div style="font-size:0.72rem;color:var(--ink-muted);margin-top:2px;">${meta}</div>` : ""}
              <div style="font-size:0.78rem;color:var(--ink-secondary);margin:3px 0;">${fmt(unit)} &times; ${item.qty} = <strong>${fmt(line)}</strong></div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;">
                <div class="qty-stepper">
                  <button type="button" data-qty-dec="${item.key}" aria-label="Decrease quantity">&minus;</button>
                  <span>${item.qty}</span>
                  <button type="button" data-qty-inc="${item.key}" aria-label="Increase quantity">+</button>
                </div>
                <button type="button" class="remove-btn" data-remove-cart="${item.key}">Remove</button>
              </div>
            </div>
          </div>`;
      })
      .join("");

    foot.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-size:0.95rem;font-weight:800;margin-bottom:12px;">
        <span>Subtotal</span><span>${fmt(subtotal)}</span>
      </div>
      <a href="cart.html" class="btn btn-accent btn-full">Proceed to Checkout &rarr;</a>`;
  }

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
      <div class="modal-card" id="aura-qv-card"></div>`;
    document.body.appendChild(modal);
  }

  let activeQVSelection = null;
  function openQuickView(productId) {
    const p = getProduct(productId);
    if (!p) return;
    recordRecent(productId);
    ensureQuickViewModal();
    const gallery = p.gallery && p.gallery.length ? p.gallery : [p.image];
    const pct = calcDiscountPct(p.price, p.mrp);
    const card = document.getElementById("aura-qv-card");
    card.innerHTML = `
      <div class="modal-head">
        <span class="pill-tag">${p.brand} &bull; <span data-var-sku>${p.sku}</span></span>
        <button type="button" class="close-btn" data-close-overlay="aura-qv-modal" aria-label="Close">&times;</button>
      </div>
      <div class="qv-grid" id="qv-variant-scope">
        <div>
          <div class="qv-stage">
            <img id="qv-main-img" src="${gallery[0]}" alt="${p.name}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
          </div>
          ${gallery.length > 1 ? `
            <div class="qv-thumbs">
              ${gallery.slice(0, 3).map((src, i) => `
                <button type="button" class="qv-thumb" data-qv-thumb="${src}" style="cursor:pointer;${i === 0 ? "border-color:var(--accent-blue);" : ""}">
                  <img src="${src}" alt="${p.name} view ${i + 1}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
                </button>`).join("")}
            </div>` : ""}
        </div>
        <div>
          <h2 style="font-size:1.35rem;font-weight:800;letter-spacing:-0.02em;">${p.name}</h2>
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
            <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-qv-add="${p.id}">Add to Cart</button>
            <button type="button" class="btn btn-accent btn-sm" style="flex:1;" data-qv-buy="${p.id}">Buy Now</button>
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
    modal.setAttribute("aria-label", "Compare Products");
    modal.innerHTML = `
      <div class="modal-dismiss" data-close-overlay="aura-compare-modal"></div>
      <div class="modal-card" style="max-width:860px;" id="aura-compare-card"></div>`;
    document.body.appendChild(modal);
  }

  function openCompareModal() {
    ensureCompareModal();
    const list = getCompare().map(getProduct).filter(Boolean);
    const card = document.getElementById("aura-compare-card");
    if (!list.length) {
      card.innerHTML = `<div class="modal-head"><h2>Compare Products</h2><button type="button" class="close-btn" data-close-overlay="aura-compare-modal">&times;</button></div><p style="color:var(--ink-secondary);">Select up to 3 products using the ⇄ icon on any product card.</p>`;
    } else {
      card.innerHTML = `
        <div class="modal-head">
          <h2>Compare Products (${list.length}/3)</h2>
          <div style="display:flex;gap:8px;align-items:center;">
            <button type="button" class="btn btn-glass btn-sm" id="clear-compare-btn">Clear All</button>
            <button type="button" class="close-btn" data-close-overlay="aura-compare-modal">&times;</button>
          </div>
        </div>
        <div style="overflow-x:auto;">
          <table class="compare-table">
            <thead>
              <tr>
                <th>Specification</th>
                ${list.map((p) => `<th><img src="${p.image}" alt="${p.name}" style="width:90px;height:68px;object-fit:contain;background:#fff;border-radius:10px;padding:6px;margin-bottom:8px;" /><div>${p.name}</div></th>`).join("")}
              </tr>
            </thead>
            <tbody>
              <tr><td><strong>Brand</strong></td>${list.map((p) => `<td>${p.brand}</td>`).join("")}</tr>
              <tr><td><strong>Price</strong></td>${list.map((p) => `<td><strong>${fmt(p.price)}</strong></td>`).join("")}</tr>
              <tr><td><strong>Availability</strong></td>${list.map((p) => `<td class="stock-ok">${p.stock}</td>`).join("")}</tr>
              <tr><td><strong>Warranty</strong></td>${list.map((p) => `<td>${p.warranty}</td>`).join("")}</tr>
              <tr><td><strong>Dimensions</strong></td>${list.map((p) => `<td>${p.dimensions}</td>`).join("")}</tr>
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
    if (recent.length === 0) {
      el.innerHTML = "";
      return;
    }
    el.innerHTML = `
      <div class="section-head" style="margin-bottom:16px;">
        <div><div class="section-kicker">Your History</div><h2>Recently Viewed</h2></div>
      </div>
      <div class="recent-grid">
        ${recent.map((p) => `
          <a href="product.html?id=${encodeURIComponent(p.id)}" class="recent-card">
            <img src="${p.image}" alt="${p.name}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
            <div><strong style="font-size:0.84rem;display:block;">${p.name}</strong><span style="font-size:0.78rem;color:var(--ink-secondary);">${fmt(p.price)}</span></div>
          </a>`).join("")}
      </div>`;
  }

  function renderHomeGrids() {
    const bind = (id, list) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = list.map(productCardHTML).join("");
    };
    bind("home-trending-grid", PRODUCTS.filter((p) => p.featured === "trending").slice(0, 4));
    bind("home-deals-grid", PRODUCTS.filter((p) => p.featured === "deals").slice(0, 4));
    bind("home-recommended-grid", PRODUCTS.filter((p) => p.featured === "recommended").slice(0, 4));
    renderRecentSection("home-recent-root");
  }

  function renderCategoriesPage() {
    const root = document.getElementById("categories-root");
    const pills = document.getElementById("categories-pills");
    if (!root) return;

    if (pills) {
      pills.innerHTML = CATEGORIES.map((c) => `<a href="#${c.id}" class="pill-tag">${c.num}. ${c.name.split(" ")[0]}</a>`).join("");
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
        </section>`;
    }).join("");
  }

  let activePDPSelection = null;
  function renderProductDetailPage() {
    const root = document.getElementById("pdp-root");
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const id = params.get("id") || "iphone-17-pro";
    const p = getProduct(id);

    if (!p) {
      root.innerHTML = `<div class="glass-panel" style="text-align:center;padding:56px 24px;"><h2>Product not found</h2><p style="color:var(--ink-secondary);margin:10px 0 18px;">This item link may have moved or is no longer available.</p><a href="categories.html" class="btn btn-primary">Browse All Categories</a></div>`;
      return;
    }

    recordRecent(p.id);
    document.title = `${p.name} — Aura Store`;
    const cat = getCategory(p.category);
    const bc = document.getElementById("pdp-breadcrumb");
    if (bc) {
      bc.innerHTML = `<a href="index.html">Home</a> &rsaquo; <a href="categories.html#${p.category}">${cat ? cat.name : p.category}</a> &rsaquo; <span>${p.name}</span>`;
    }

    const gallery = p.gallery && p.gallery.length ? p.gallery : [p.image];
    const pct = calcDiscountPct(p.price, p.mrp);
    const wish = getWishlist().includes(p.id);
    const specRows = Object.entries(p.specs || {}).map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("");

    root.innerHTML = `
      <div>
        <div class="gallery-main" style="display:flex;align-items:center;justify-content:center;">
          <img id="pdp-main-img" src="${gallery[0]}" alt="${p.name}" style="max-width:100%;max-height:100%;object-fit:contain;" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
        </div>
        ${gallery.length > 1 ? `
          <div class="gallery-thumbs">
            ${gallery.map((src, i) => `
              <button type="button" class="thumb-label" data-pdp-thumb="${src}" style="${i === 0 ? "border-color:var(--accent-blue);" : ""}">
                <img src="${src}" alt="${p.name} angle ${i + 1}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
              </button>`).join("")}
          </div>` : ""}
      </div>

      <div class="pdp-sticky-panel" id="pdp-variant-scope">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <span class="pill-tag">${p.brand}</span>
          <span class="pill-tag success">${p.stock || "In Stock"}</span>
          <span style="font-size:0.74rem;color:var(--ink-muted);">SKU: <span data-var-sku>${p.sku}</span></span>
        </div>
        <h1 style="font-size:clamp(1.55rem,2.8vw,2.15rem);font-weight:800;letter-spacing:-0.03em;margin-bottom:10px;">${p.name}</h1>
        <div class="price-row" style="margin-bottom:10px;">
          <span class="price-now" style="font-size:2rem;" data-var-price>${fmt(p.price)}</span>
          <span class="price-mrp" style="font-size:1rem;" data-var-mrp>${p.mrp > p.price ? fmt(p.mrp) : ""}</span>
          <span class="pill-tag discount" data-var-disc style="${pct > 0 ? "" : "display:none;"}">${pct}% OFF</span>
        </div>
        <p style="font-size:0.9rem;color:var(--ink-secondary);margin-bottom:16px;">${p.desc}</p>

        ${variantControlsHTML(p)}

        ${p.extraLabel ? `<p style="font-size:0.78rem;color:var(--ink-secondary);margin-bottom:12px;"><strong>${p.extraLabel}:</strong> ${(p.extraOptions || []).join(" / ")}</p>` : ""}

        <div class="qty-row">
          <label for="pdp-qty">Quantity</label>
          <select id="pdp-qty" class="qty-select"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option></select>
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:18px;">
          <button type="button" class="btn btn-primary" style="flex:1;min-width:140px;" data-pdp-add="${p.id}">Add to Cart</button>
          <button type="button" class="btn btn-accent" style="flex:1;min-width:140px;" data-pdp-buy="${p.id}">Buy Now &rarr;</button>
          <button type="button" class="wish-label ${wish ? "is-active" : ""}" style="position:static;width:44px;height:44px;" data-wish-btn="${p.id}" aria-label="Toggle wishlist">${wish ? "&#9829;" : "&#9825;"}</button>
          <button type="button" class="btn btn-glass btn-sm" data-compare-btn="${p.id}">&#8646; Compare</button>
        </div>

        <details class="pdp-accordion" open>
          <summary>Technical Specifications</summary>
          <div class="pdp-accordion-body">
            ${specRows ? `<table class="spec-table" style="margin-top:0;">${specRows}</table>` : `<p>Standard retail specification.</p>`}
          </div>
        </details>

        <details class="pdp-accordion">
          <summary>Dimensions, In the Box &amp; Compatibility</summary>
          <div class="pdp-accordion-body">
            <p style="margin-bottom:6px;"><strong>Dimensions:</strong> ${p.dimensions}</p>
            <p style="margin-bottom:6px;"><strong>In the box:</strong> ${(p.boxContents || []).join(", ")}</p>
            <p><strong>Compatibility:</strong> ${p.compatibility}</p>
          </div>
        </details>

        <details class="pdp-accordion">
          <summary>Delivery, Warranty &amp; Returns</summary>
          <div class="pdp-accordion-body">
            <p style="margin-bottom:6px;"><strong>Delivery:</strong> ${p.delivery || "Free express delivery across India"}</p>
            <p style="margin-bottom:6px;"><strong>Warranty:</strong> ${p.warranty || "Official brand warranty"}</p>
            <p><strong>Returns:</strong> 7-day replacement window for manufacturing defects or transit damage.</p>
          </div>
        </details>

        <details class="pdp-accordion">
          <summary>Product Questions &amp; Answers</summary>
          <div class="pdp-accordion-body">
            ${(p.faqs || []).map((f) => `<p style="margin-bottom:8px;"><strong>Q: ${f.q}</strong><br />A: ${f.a}</p>`).join("")}
          </div>
        </details>
      </div>`;

    activePDPSelection = mountVariantConfigurator(document.getElementById("pdp-variant-scope"), p, { mainImgId: "pdp-main-img" });

    const similar = PRODUCTS.filter((item) => item.category === p.category && item.id !== p.id).slice(0, 4);
    const simEl = document.getElementById("pdp-similar-grid");
    if (simEl) simEl.innerHTML = (similar.length ? similar : PRODUCTS.slice(0, 4)).map(productCardHTML).join("");
    renderRecentSection("pdp-recent-root");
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
      recordSearch(params.get("q"));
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
        if ((p.rating || 0) < minRating) return false;
        if (price === "0-2000" && p.price > 2000) return false;
        if (price === "2000-20000" && (p.price < 2000 || p.price > 20000)) return false;
        if (price === "20000-60000" && (p.price < 20000 || p.price > 60000)) return false;
        if (price === "60000+" && p.price < 60000) return false;
        if (q) return `${p.name} ${p.brand} ${p.category} ${p.desc}`.toLowerCase().includes(q);
        return true;
      });

      if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
      else if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
      else if (sort === "rating") list.sort((a, b) => (b.rating || 0) - (a.rating || 0));

      if (countEl) countEl.textContent = `${list.length} product${list.length === 1 ? "" : "s"} found`;

      if (list.length === 0) {
        grid.innerHTML = `<div class="glass-panel" style="grid-column:1/-1;text-align:center;padding:52px 24px;"><div style="font-size:2rem;margin-bottom:8px;">🔍</div><h3>No matching products</h3><p style="color:var(--ink-secondary);margin:8px 0 18px;">Try another keyword or clear your active filters.</p><button type="button" class="btn btn-primary btn-sm" id="clear-filters-empty">Clear All Filters</button></div>`;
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
      itemsEl.innerHTML = `<div style="text-align:center;padding:48px 16px;"><div style="font-size:2.4rem;margin-bottom:10px;">🛒</div><h3 style="margin-bottom:6px;">Your cart is empty</h3><p style="color:var(--ink-secondary);font-size:0.88rem;margin-bottom:18px;">Explore our 20 categories and choose your preferred variants.</p><a href="categories.html" class="btn btn-primary">Explore Categories</a></div>`;
      summaryEl.innerHTML = `<h2 style="font-size:1.12rem;font-weight:700;margin-bottom:12px;">Order Summary</h2><p style="font-size:0.88rem;color:var(--ink-secondary);">Subtotal (0 items): <strong>₹0</strong></p>`;
      return;
    }

    let totalMrp = 0;
    let subtotal = 0;
    itemsEl.innerHTML = cart
      .map((item) => {
        const p = getProduct(item.id);
        if (!p) return "";
        const unit = Number(item.price || p.price);
        const unitMrp = Number(item.mrp || p.mrp || unit);
        totalMrp += unitMrp * item.qty;
        subtotal += unit * item.qty;
        const meta = [item.color, item.option, item.protection].filter(Boolean).join(" • ");
        return `
          <div class="cart-item-row">
            <a href="product.html?id=${encodeURIComponent(p.id)}" class="cart-thumb">
              <img src="${p.image}" alt="${p.name}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';" />
            </a>
            <div>
              <div class="card-brand">${p.brand}</div>
              <a href="product.html?id=${encodeURIComponent(p.id)}" class="card-title">${p.name}</a>
              ${meta ? `<div style="font-size:0.76rem;color:var(--ink-muted);margin:2px 0;">${meta}</div>` : ""}
              <p class="stock-ok" style="font-size:0.76rem;">${p.stock || "In Stock"} &bull; ${p.delivery || "Free delivery"}</p>
              <div style="display:flex;align-items:center;gap:12px;margin-top:8px;flex-wrap:wrap;">
                <div class="qty-stepper">
                  <button type="button" data-qty-dec="${item.key}" aria-label="Decrease quantity">&minus;</button>
                  <span>${item.qty}</span>
                  <button type="button" data-qty-inc="${item.key}" aria-label="Increase quantity">+</button>
                </div>
                <button type="button" class="remove-btn" data-remove-cart="${item.key}">Remove</button>
              </div>
            </div>
            <div style="text-align:right;">
              <div class="price-now">${fmt(unit * item.qty)}</div>
              ${unitMrp > unit ? `<div class="price-mrp">${fmt(unitMrp * item.qty)}</div>` : ""}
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
        <input id="coupon-input" class="input" type="text" value="${coupon}" placeholder="Promo code (e.g. AURA10)" aria-label="Promo code" />
        <button type="submit" class="btn btn-glass btn-sm">Apply</button>
      </form>
      <div style="display:grid;gap:9px;font-size:0.86rem;padding-bottom:14px;border-bottom:1px solid var(--hairline);">
        <div style="display:flex;justify-content:space-between;"><span>Total MRP</span><span>${fmt(totalMrp)}</span></div>
        <div style="display:flex;justify-content:space-between;color:var(--success);"><span>Discount on MRP</span><span>&minus;${fmt(savings)}</span></div>
        ${couponOff > 0 ? `<div style="display:flex;justify-content:space-between;color:var(--success);"><span>Promo (${coupon})</span><span>&minus;${fmt(couponOff)}</span></div>` : ""}
        <div style="display:flex;justify-content:space-between;"><span>Delivery Charges</span><span class="stock-ok">FREE</span></div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:1.22rem;font-weight:800;padding:14px 0;">
        <span>Total Amount</span><span>${fmt(grandTotal)}</span>
      </div>
      <button type="button" id="place-order-btn" class="btn btn-accent btn-full">Review &amp; Confirm Order &rarr;</button>
      <p style="font-size:0.74rem;color:var(--ink-muted);text-align:center;margin-top:10px;">Preview checkout &mdash; no payment is charged.</p>`;

    document.getElementById("coupon-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const code = (document.getElementById("coupon-input").value || "").trim().toUpperCase();
      if (code === "AURA10") {
        writeJSON(COUPON_KEY, code);
        showToast("Promo code AURA10 applied (10% off).");
      } else {
        writeJSON(COUPON_KEY, "");
        showToast("Promo code not recognized.");
      }
      renderFullCart();
    });

    document.getElementById("place-order-btn")?.addEventListener("click", () => {
      const ref = "AUR-2026-" + Math.floor(1000 + Math.random() * 9000);
      writeJSON(CART_KEY, []);
      writeJSON(COUPON_KEY, "");
      syncBadges();
      renderDrawerCart();
      renderFullCart();
      const modal = document.getElementById("order-confirmed");
      const msgEl = document.getElementById("confirmed-order-summary");
      if (msgEl) msgEl.innerHTML = `Reference <strong>#${ref}</strong> &bull; Total <strong>${fmt(grandTotal)}</strong>. This checkout preview does not charge any payment method.`;
      if (modal) modal.classList.add("is-open");
    });
  }

  function renderWishlistPage() {
    const el = document.getElementById("account-wishlist-root");
    if (!el) return;
    const ids = getWishlist();
    if (!ids.length) {
      el.innerHTML = `<p style="font-size:0.86rem;color:var(--ink-secondary);">No saved items yet. Tap the heart icon on any product to bookmark it here.</p>`;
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
              <div style="min-width:0;"><strong style="font-size:0.82rem;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${p.name}</strong><span style="font-size:0.76rem;color:var(--ink-secondary);">${fmt(p.price)}</span></div>
            </a>
            <button type="button" class="remove-btn" data-wish-btn="${p.id}">Remove</button>
          </div>`;
      })
      .join("")}</div>`;
  }

  /* ------------------------------------------------------------------------
     9. GLOBAL FLOATING UI (COMPARE FAB, BACK-TO-TOP, MOBILE DOCK, 3D TILT)
     ------------------------------------------------------------------------ */
  function mountGlobalFloatingUI() {
    if (!document.getElementById("aura-compare-fab")) {
      const fab = document.createElement("button");
      fab.id = "aura-compare-fab";
      fab.type = "button";
      fab.className = "compare-fab";
      fab.addEventListener("click", openCompareModal);
      document.body.appendChild(fab);
    }

    if (!document.getElementById("aura-back-top")) {
      const btn = document.createElement("button");
      btn.id = "aura-back-top";
      btn.type = "button";
      btn.className = "back-top-btn";
      btn.setAttribute("aria-label", "Back to top");
      btn.innerHTML = "&uarr;";
      btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
      document.body.appendChild(btn);

      window.addEventListener("scroll", () => {
        btn.classList.toggle("is-visible", window.scrollY > 360);
      }, { passive: true });
    }

    if (!document.querySelector(".mobile-dock")) {
      const dock = document.createElement("nav");
      dock.className = "mobile-dock";
      dock.setAttribute("aria-label", "Mobile quick navigation");
      dock.innerHTML = `
        <a href="index.html"><span>&#8962;</span><span>Home</span></a>
        <a href="categories.html"><span>&#9776;</span><span>Browse</span></a>
        <a href="search.html"><span>&#128269;</span><span>Search</span></a>
        <a href="account.html#wishlist"><span>&#9825;</span><span>Saved</span></a>
        <button type="button" data-open-cart><span>&#128722;</span><span>Cart</span></button>
      `;
      document.body.appendChild(dock);
    }
  }

  function init3DTilt() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.addEventListener("mousemove", (e) => {
      const card = e.target.closest(".product-card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty("--ry", `${(x * 7).toFixed(2)}deg`);
      card.style.setProperty("--rx", `${(-y * 7).toFixed(2)}deg`);
    });
    document.addEventListener("mouseout", (e) => {
      const card = e.target.closest(".product-card");
      if (card && !card.contains(e.relatedTarget)) {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      }
    });
  }

  function initHeaderSearch() {
    document.querySelectorAll(".search-shell").forEach((shell) => {
      const input = shell.querySelector("input[type='search']");
      const suggest = shell.querySelector(".search-suggestions");
      const form = shell.querySelector("form");
      if (!input || !suggest) return;

      form?.addEventListener("submit", () => recordSearch(input.value));

      const renderSuggestions = () => {
        const q = input.value.trim().toLowerCase();
        const recent = !q ? getRecentSearches() : [];
        const matches = q
          ? PRODUCTS.filter((p) => `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(q)).slice(0, 6)
          : PRODUCTS.slice(0, 4);

        let html = "";
        if (recent.length) {
          html += `<div class="suggest-label">Recent Searches</div>` + recent.map((t) => `<a href="search.html?q=${encodeURIComponent(t)}" class="suggest-item">${t} <span>Search</span></a>`).join("");
        }
        html += `<div class="suggest-label">${q ? "Matching Products" : "Popular Products"}</div>` +
          (matches.length
            ? matches.map((p) => `<a href="product.html?id=${encodeURIComponent(p.id)}" class="suggest-item">${p.name} <span>${fmt(p.price)}</span></a>`).join("")
            : `<div style="padding:8px 10px;font-size:0.82rem;color:var(--ink-muted);">No matches for "${input.value}"</div>`);
        suggest.innerHTML = html;
      };

      input.addEventListener("focus", renderSuggestions);
      input.addEventListener("input", renderSuggestions);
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
          msgBox.textContent = form.getAttribute("data-success-msg") || "Request validated.";
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     10. GLOBAL EVENT DELEGATION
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

    const cmpBtn = e.target.closest("[data-compare-btn]");
    if (cmpBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleCompare(cmpBtn.getAttribute("data-compare-btn"));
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
      const sel = activeQVSelection ? activeQVSelection() : {};
      addToCart(qvAdd.getAttribute("data-qv-add"), qty, sel);
      return;
    }

    const qvBuy = e.target.closest("[data-qv-buy]");
    if (qvBuy) {
      const qty = parseInt(document.getElementById("qv-qty-select")?.value || "1", 10) || 1;
      const sel = activeQVSelection ? activeQVSelection() : {};
      addToCart(qvBuy.getAttribute("data-qv-buy"), qty, sel);
      window.location.href = "cart.html";
      return;
    }

    const pdpAdd = e.target.closest("[data-pdp-add]");
    if (pdpAdd) {
      const qty = parseInt(document.getElementById("pdp-qty")?.value || "1", 10) || 1;
      const sel = activePDPSelection ? activePDPSelection() : {};
      addToCart(pdpAdd.getAttribute("data-pdp-add"), qty, sel);
      return;
    }

    const pdpBuy = e.target.closest("[data-pdp-buy]");
    if (pdpBuy) {
      const qty = parseInt(document.getElementById("pdp-qty")?.value || "1", 10) || 1;
      const sel = activePDPSelection ? activePDPSelection() : {};
      addToCart(pdpBuy.getAttribute("data-pdp-buy"), qty, sel);
      window.location.href = "cart.html";
      return;
    }

    const openCartBtn = e.target.closest("[data-open-cart]");
    if (openCartBtn) {
      e.preventDefault();
      ensureCartDrawer();
      renderDrawerCart();
      document.getElementById("aura-cart-drawer").classList.add("is-open");
      return;
    }

    const closeBtn = e.target.closest("[data-close-overlay]");
    if (closeBtn) {
      e.preventDefault();
      document.getElementById(closeBtn.getAttribute("data-close-overlay"))?.classList.remove("is-open");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-overlay.is-open, .drawer-overlay.is-open").forEach((el) => el.classList.remove("is-open"));
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    mountGlobalFloatingUI();
    syncBadges();
    renderHomeGrids();
    renderCategoriesPage();
    renderProductDetailPage();
    renderSearchPage();
    renderFullCart();
    renderWishlistPage();
    syncWishlistButtons();
    syncCompareUI();
    initHeaderSearch();
    initAccountForms();
    init3DTilt();
  });
})();
