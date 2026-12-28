// Aura Store Edge Function: create-order
// * Verifies authenticated Supabase user JWT + optional Turnstile token
// * Re-fetches authoritative variant prices & validates coupon server-side
// * Reserves inventory atomically (app_private.reserve_inventory FOR UPDATE)
// * Enforces idempotency_key & creates Razorpay order (ZERO manual UTR / raw UPI)

import { getCorsHeaders, getServiceClient, json, requireUser, verifyTurnstileIfConfigured } from "../_shared/security.ts";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: getCorsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "Method not allowed" }, 405);

  const reserved: { variant_id: string; qty: number }[] = [];
  let admin: ReturnType<typeof getServiceClient> | null = null;

  try {
    admin = getServiceClient();
    const user = await requireUser(req, admin);
    if (!user) return json(req, { error: "Authentication required" }, 401);

    const rzId = Deno.env.get("RAZORPAY_KEY_ID");
    const rzSecret = Deno.env.get("RAZORPAY_KEY_SECRET");
    if (!rzId || !rzSecret) {
      return json(req, { error: "Payment gateway is not configured on the server yet." }, 503);
    }

    const body = await req.json();
    const turnstileOk = await verifyTurnstileIfConfigured(body?.turnstileToken, req.headers.get("cf-connecting-ip"));
    if (!turnstileOk) return json(req, { error: "CAPTCHA verification failed" }, 403);

    const idempotencyKey = String(req.headers.get("x-idempotency-key") ?? body?.idempotencyKey ?? "").trim();
    if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 128) {
      return json(req, { error: "Valid idempotency key required (8-128 chars)" }, 400);
    }

    const { data: existingOrder } = await admin
      .from("orders")
      .select("id, order_number, total_paise, status, currency")
      .eq("idempotency_key", idempotencyKey)
      .eq("user_id", user.id)
      .maybeSingle();
    if (existingOrder) return json(req, { order: existingOrder, idempotentReplay: true }, 200);

    const items = Array.isArray(body?.items) ? body.items : [];
    if (!items.length || items.length > 25) return json(req, { error: "Provide 1-25 cart items" }, 400);

    const address = body?.address;
    if (!address?.recipient_name || !address?.line1 || !/^[1-9][0-9]{5}$/.test(String(address?.pin_code ?? ""))) {
      return json(req, { error: "Valid shipping address with 6-digit Indian PIN required" }, 400);
    }

    const variantIds = items.map((i: { variant_id?: string }) => String(i.variant_id ?? "")).filter(Boolean);
    const { data: variants, error: varErr } = await admin
      .from("product_variants")
      .select("id, sku, label, price_paise, is_active, products(name, is_active)")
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
      } | undefined;
      if (!v || !v.is_active || !v.products?.is_active) return json(req, { error: "Product unavailable" }, 400);

      // Atomic FOR UPDATE inventory reservation
      const { data: ok } = await admin.schema("app_private").rpc("reserve_inventory", { p_variant_id: v.id, p_qty: qty });
      if (!ok) return json(req, { error: `Insufficient stock for SKU ${v.sku}` }, 409);
      reserved.push({ variant_id: v.id, qty });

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

    let discountPaise = 0;
    let appliedCoupon: string | null = null;
    const rawCoupon = String(body?.couponCode ?? "").trim().toUpperCase();
    if (rawCoupon) {
      const { data: coupon } = await admin.from("coupons").select("*").eq("code", rawCoupon).eq("is_active", true).maybeSingle();
      if (!coupon) throw new Error("COUPON_INVALID");
      if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) throw new Error("COUPON_EXPIRED");
      if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) throw new Error("COUPON_EXHAUSTED");
      if (subtotalPaise < Number(coupon.min_order_paise)) throw new Error("COUPON_MIN");
      discountPaise = coupon.discount_type === "percent"
        ? Math.floor((subtotalPaise * Number(coupon.discount_value)) / 100)
        : Number(coupon.discount_value);
      if (coupon.max_discount_paise) discountPaise = Math.min(discountPaise, Number(coupon.max_discount_paise));
      discountPaise = Math.min(discountPaise, subtotalPaise);
      appliedCoupon = coupon.code;
    }

    const totalPaise = subtotalPaise - discountPaise;
    const randHex = Array.from(crypto.getRandomValues(new Uint8Array(3))).map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    const orderNumber = `AUR-${new Date().getFullYear()}-${randHex}`;

    const rzRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Basic " + btoa(`${rzId}:${rzSecret}`)
      },
      body: JSON.stringify({ amount: totalPaise, currency: "INR", receipt: orderNumber })
    });
    if (!rzRes.ok) throw new Error("RAZORPAY_ERROR");
    const rzData = await rzRes.json();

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
        status: "payment_initiated",
        currency: "INR",
        subtotal_paise: subtotalPaise,
        discount_paise: discountPaise,
        shipping_paise: 0,
        total_paise: totalPaise,
        coupon_code: appliedCoupon,
        idempotency_key: idempotencyKey
      })
      .select()
      .single();
    if (ordErr || !order) throw new Error("ORDER_INSERT_ERROR");

    await admin.from("order_items").insert(orderItems.map((oi) => ({ ...oi, order_id: order.id })));
    await admin.from("payments").insert({
      order_id: order.id,
      user_id: user.id,
      provider: "razorpay",
      provider_order_id: rzData.id,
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
      razorpay: { order_id: rzData.id, key_id: rzId }
    }, 201);
  } catch (err) {
    if (admin && reserved.length) {
      for (const r of reserved) {
        await admin.schema("app_private").rpc("release_inventory", { p_variant_id: r.variant_id, p_qty: r.qty });
      }
    }
    const msg = err instanceof Error ? err.message : "";
    if (msg.startsWith("COUPON_")) return json(req, { error: "Coupon validation failed" }, 400);
    if (msg === "RAZORPAY_ERROR") return json(req, { error: "Payment provider unavailable" }, 502);
    console.error("create-order error:", err);
    return json(req, { error: "Internal server error" }, 500);
  }
});
