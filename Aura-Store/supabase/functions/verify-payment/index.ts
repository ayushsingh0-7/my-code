// Aura Store Edge Function: verify-payment
// Verifies Razorpay HMAC-SHA256 payment signature server-side with constant-time compare.
// Never trusts a frontend "payment succeeded" flag alone.

import { getCorsHeaders, getServiceClient, json, requireUser, verifyHmacSha256Hex } from "../_shared/security.ts";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: getCorsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "Method not allowed" }, 405);

  try {
    const admin = getServiceClient();
    const user = await requireUser(req, admin);
    if (!user) return json(req, { error: "Authentication required" }, 401);

    const rzSecret = Deno.env.get("RAZORPAY_KEY_SECRET");
    if (!rzSecret) return json(req, { error: "Razorpay secret not configured on server" }, 503);

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return json(req, { error: "Missing payment verification fields" }, 400);
    }

    const { data: payment } = await admin
      .from("payments")
      .select("id, order_id, user_id, status, provider_order_id")
      .eq("provider_order_id", String(razorpay_order_id))
      .maybeSingle();
    if (!payment || payment.user_id !== user.id) return json(req, { error: "Payment record not found" }, 404);
    if (payment.status === "captured") return json(req, { ok: true, idempotent: true, status: "paid" }, 200);

    const valid = await verifyHmacSha256Hex(rzSecret, `${razorpay_order_id}|${razorpay_payment_id}`, String(razorpay_signature));
    if (!valid) {
      await admin.from("payments").update({ status: "failed" }).eq("id", payment.id);
      return json(req, { error: "Invalid payment signature" }, 400);
    }

    await admin
      .from("payments")
      .update({ status: "captured", provider_payment_id: String(razorpay_payment_id), signature_verified: true })
      .eq("id", payment.id);
    await admin.from("orders").update({ status: "paid" }).eq("id", payment.order_id);

    return json(req, { ok: true, status: "paid", order_id: payment.order_id }, 200);
  } catch (err) {
    console.error("verify-payment error:", err);
    return json(req, { error: "Verification error" }, 500);
  }
});
