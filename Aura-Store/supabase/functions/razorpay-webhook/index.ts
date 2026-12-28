// Aura Store Edge Function: razorpay-webhook
// Verifies raw body HMAC-SHA256 X-Razorpay-Signature against RAZORPAY_WEBHOOK_SECRET.
// Deduplicates events via public.webhook_events and releases reserved inventory on failure.

import { getServiceClient, verifyHmacSha256Hex } from "../_shared/security.ts";

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const webhookSecret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET");
  if (!webhookSecret) return new Response("Webhook secret not configured", { status: 503 });

  const signature = req.headers.get("x-razorpay-signature") ?? "";
  const rawBody = await req.text();
  const valid = await verifyHmacSha256Hex(webhookSecret, rawBody, signature);
  if (!valid) return new Response("Invalid webhook signature", { status: 401 });

  try {
    const event = JSON.parse(rawBody);
    const admin = getServiceClient();
    const eventId = req.headers.get("x-razorpay-event-id") ?? `${event?.event}:${event?.payload?.payment?.entity?.id ?? "na"}`;

    // Idempotent webhook event deduplication
    const { error: dupErr } = await admin
      .from("webhook_events")
      .insert({ event_id: eventId, provider: "razorpay", event_type: String(event?.event ?? "unknown") });
    if (dupErr && dupErr.code === "23505") {
      return new Response("duplicate ignored", { status: 200 });
    }

    const payEntity = event?.payload?.payment?.entity;
    const providerOrderId = payEntity?.order_id;
    if (!providerOrderId) return new Response("ok", { status: 200 });

    const { data: payment } = await admin
      .from("payments")
      .select("id, order_id, user_id, status, amount_paise")
      .eq("provider_order_id", providerOrderId)
      .maybeSingle();
    if (!payment) return new Response("ok", { status: 200 });

    if (event.event === "payment.captured" && payment.status !== "captured") {
      if (Number(payEntity.amount) !== Number(payment.amount_paise) || payEntity.currency !== "INR") {
        return new Response("Amount/currency mismatch", { status: 400 });
      }
      await admin
        .from("payments")
        .update({ status: "captured", provider_payment_id: payEntity.id, signature_verified: true })
        .eq("id", payment.id);
      await admin.from("orders").update({ status: "paid" }).eq("id", payment.order_id);
      await admin.from("notifications").insert({
        user_id: payment.user_id,
        order_id: payment.order_id,
        title: "Payment Confirmed",
        message: "Your payment has been verified and your order is now being processed."
      });
    } else if (event.event === "payment.failed" && payment.status === "created") {
      await admin.from("payments").update({ status: "failed" }).eq("id", payment.id);
      await admin.from("orders").update({ status: "cancelled" }).eq("id", payment.order_id);
      const { data: items } = await admin.from("order_items").select("variant_id, quantity").eq("order_id", payment.order_id);
      for (const item of items ?? []) {
        if (item.variant_id) {
          await admin.schema("app_private").rpc("release_inventory", { p_variant_id: item.variant_id, p_qty: item.quantity });
        }
      }
    }

    return new Response("ok", { status: 200 });
  } catch (err) {
    console.error("razorpay-webhook error:", err);
    return new Response("Webhook processing error", { status: 500 });
  }
});
