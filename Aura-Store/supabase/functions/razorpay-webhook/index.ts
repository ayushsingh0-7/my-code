// Aura Store Edge Function: razorpay-webhook
// Verifies raw request body HMAC-SHA256 X-Razorpay-Signature against RAZORPAY_WEBHOOK_SECRET.
// Handles duplicate webhook deliveries idempotently.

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
    const payEntity = event?.payload?.payment?.entity;
    const providerOrderId = payEntity?.order_id;
    if (!providerOrderId) return new Response("ok", { status: 200 });

    const { data: payment } = await admin
      .from("payments")
      .select("id, order_id, status")
      .eq("provider_order_id", providerOrderId)
      .maybeSingle();
    if (!payment) return new Response("ok", { status: 200 });

    if (event.event === "payment.captured" && payment.status !== "captured") {
      await admin
        .from("payments")
        .update({ status: "captured", provider_payment_id: payEntity.id, signature_verified: true })
        .eq("id", payment.id);
      await admin.from("orders").update({ status: "paid" }).eq("id", payment.order_id);
    } else if (event.event === "payment.failed" && payment.status === "created") {
      await admin.from("payments").update({ status: "failed" }).eq("id", payment.id);
    }

    return new Response("ok", { status: 200 });
  } catch (err) {
    console.error("razorpay-webhook error:", err);
    return new Response("Webhook processing error", { status: 500 });
  }
});
