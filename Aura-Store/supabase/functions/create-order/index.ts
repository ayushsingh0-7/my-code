// Aura Store Edge Function: create-order
// * Verifies authenticated Supabase user JWT
// * Optional Cloudflare Turnstile verification
// * Ignores client prices/totals — queries authoritative price_paise from product_variants
// * Validates inventory availability & coupon rules server-side
// * Enforces idempotency_key to prevent duplicate orders
// * Creates Razorpay order using server-only RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET

import { getCorsHeaders, getServiceClient, json, requireUser, verifyTurnstileIfConfigured } from "../_shared/security.ts";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: getCorsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "Method not allowed" }, 405);

  try {
    const admin = getServiceClient();
    const user = await requireUser(req, admin);
    if (!user) return json(req, { error: "Authentication required" }, 401);

    const body = await req.json();
    const turnstileOk = await verifyTurnstileIfConfigured(body?.turnstileToken, req.headers.get("cf-connecting-ip"));
    if (!turnstileOk) return json(req, { error: "CAPTCHA verification failed" }, 403);

    const idempotencyKey = String(req.headers.get("x-idempotency-key") ?? body?.idempotencyKey ?? "").trim();
    if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 128) {
      return json(req, { error: "Valid idempotency key required (8-128 chars)" }, 400);
    }

    // Idempotent replay check
    const { data: existingOrder } = await admin
      .from("orders")
      .select("id, order_number, total_paise, status, currency")
      .eq("idempotency_key", idempotencyKey)
      .eq("user_id", user.id)
      .maybeSingle();
    if (existingOrder) {
      return json(req, { order: existingOrder, idempotentReplay: true }, 200);
    }

    const items = Array.isArray(body?.items) ? body.items : [];
    if (!items.length || items.length > 25) return json(req, { error: "Provide 1-25 cart items" }, 400);

    const address = body?.address;
    if (!address?.recipient_name || !address?.line1 || !/^[1-9][0-9]{5}$/.test(String(address?.pin_code ?? ""))) {
      return json(req, { error: "Valid shipping address with 6-digit Indian PIN required" }, 400);
    }

    // Authoritative lookup of variant prices and inventory
    const variantIds = items.map((i: { variant_id?: string }) => String(i.variant_id ?? "")).filter(Boolean);
    const { data: variants, error: varErr } = await admin
      .from("product_variants")
      .select("id, sku, label, price_paise, is_active, products(name, is_active), inventory(stock_qty, reserved_qty)")
      .in("id", variantIds);
    if (varErr || !variants?.length) return json(req, { error: "Invalid product variants" }, 400);

    let subtotalPaise = 0;
    const orderItems: Record<string, unknown>[] = [];
    for (const reqItem of items) {
      const qty = Math.floor(Number(reqItem.quantity));
      if (!Number.isFinite(qty) || qty < 1 || qty > 20) return json(req, { error: "Quantity must be 1-20" }, 400);
      const v = variants.find((row: { id: string }) => row.id === reqItem.variant_id) as {
        id: string; sku: string; label: string; price_paise: number; is_active: boolean;
        products: { name: string; is_active: boolean };
        inventory: { stock_qty: number; reserved_qty: number } | null;
      } | undefined;
      if (!v || !v.is_active || !v.products?.is_active) return json(req, { error: "Product unavailable" }, 400);
      const avail = (v.inventory?.stock_qty ?? 0) - (v.inventory?.reserved_qty ?? 0);
      if (avail < qty) return json(req, { error: `Insufficient stock for SKU ${v.sku}` }, 409);

      const lineTotal = Number(v.price_paise) * qty;
      subtotalPaise += lineTotal;
      orderItems.push({
        variant_id: v.id,
        product_name_snapshot: v.products.name,
        variant_label_snapshot: v.label,
        sku_snapshot: v.sku,
        unit_price_paise: Number(v.price_paise),
        quantity: qty,
        line_total_paise: lineTotal
      });
    }

    // Server-side coupon validation
    let discountPaise = 0;
    let appliedCoupon: string | null = null;
    const rawCoupon = String(body?.couponCode ?? "").trim().toUpperCase();
    if (rawCoupon) {
      const { data: coupon } = await admin.from("coupons").select("*").eq("code", rawCoupon).eq("is_active", true).maybeSingle();
      if (!coupon) return json(req, { error: "Invalid or inactive coupon code" }, 400);
      if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) return json(req, { error: "Coupon expired" }, 400);
      if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) return json(req, { error: "Coupon usage limit reached" }, 400);
      if (subtotalPaise < Number(coupon.min_order_paise)) return json(req, { error: "Order does not meet coupon minimum" }, 400);
      discountPaise = coupon.discount_type === "percent"
        ? Math.floor((subtotalPaise * Number(coupon.discount_value)) / 100)
        : Number(coupon.discount_value);
      if (coupon.max_discount_paise) discountPaise = Math.min(discountPaise, Number(coupon.max_discount_paise));
      discountPaise = Math.min(discountPaise, subtotalPaise);
      appliedCoupon = coupon.code;
    }

    const shippingPaise = 0;
    const totalPaise = subtotalPaise - discountPaise + shippingPaise;
    const randHex = Array.from(crypto.getRandomValues(new Uint8Array(3))).map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    const orderNumber = `AUR-${new Date().getFullYear()}-${randHex}`;

    const { data: order, error: ordErr } = await admin
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: user.id,
        address_snapshot: {
          recipient_name: String(address.recipient_name).slice(0, 120),
          phone: String(address.phone ?? "").slice(0, 18),
          line1: String(address.line1).slice(0, 240),
          city: String(address.city ?? "").slice(0, 80),
          state: String(address.state ?? "").slice(0, 80),
          pin_code: String(address.pin_code)
        },
        status: "pending_payment",
        currency: "INR",
        subtotal_paise: subtotalPaise,
        discount_paise: discountPaise,
        shipping_paise: shippingPaise,
        total_paise: totalPaise,
        coupon_code: appliedCoupon,
        idempotency_key: idempotencyKey
      })
      .select()
      .single();
    if (ordErr || !order) return json(req, { error: "Could not create order" }, 500);

    await admin.from("order_items").insert(orderItems.map((oi) => ({ ...oi, order_id: order.id })));

    // Create Razorpay Order server-side if credentials are configured
    const rzId = Deno.env.get("RAZORPAY_KEY_ID");
    const rzSecret = Deno.env.get("RAZORPAY_KEY_SECRET");
    let razorpayOrderId: string | null = null;
    if (rzId && rzSecret) {
      const rzRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Basic " + btoa(`${rzId}:${rzSecret}`)
        },
        body: JSON.stringify({
          amount: totalPaise,
          currency: "INR",
          receipt: orderNumber
        })
      });
      if (!rzRes.ok) return json(req, { error: "Payment provider unavailable" }, 502);
      const rzData = await rzRes.json();
      razorpayOrderId = rzData.id;
    }

    await admin.from("payments").insert({
      order_id: order.id,
      user_id: user.id,
      provider: razorpayOrderId ? "razorpay" : "upi_manual",
      provider_order_id: razorpayOrderId,
      amount_paise: totalPaise,
      currency: "INR",
      status: "created"
    });

    return json(req, {
      order: {
        id: order.id,
        order_number: order.order_number,
        subtotal_paise: order.subtotal_paise,
        discount_paise: order.discount_paise,
        total_paise: order.total_paise,
        currency: order.currency,
        status: order.status
      },
      razorpay: razorpayOrderId ? { order_id: razorpayOrderId, key_id: rzId } : null
    }, 201);
  } catch (err) {
    console.error("create-order error:", err);
    return json(req, { error: "Internal server error" }, 500);
  }
});
