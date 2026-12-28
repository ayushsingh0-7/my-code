import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const DEFAULT_ORIGINS = [
  "https://ayushsingh0-7.github.io",
  "https://aura-store-tan.vercel.app"
];

export function getCorsHeaders(req: Request): Record<string, string> {
  const configured = (Deno.env.get("ALLOWED_ORIGINS") ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  const allowlist = configured.length ? configured : DEFAULT_ORIGINS;
  const origin = req.headers.get("origin") ?? "";
  const allowed = allowlist.includes(origin) ? origin : allowlist[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-idempotency-key",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff"
  };
}

export function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...getCorsHeaders(req), "Content-Type": "application/json" }
  });
}

export function getServiceClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function requireUser(req: Request, adminClient: ReturnType<typeof createClient>) {
  const header = req.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  const { data, error } = await adminClient.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

export async function getUserRoles(adminClient: ReturnType<typeof createClient>, userId: string): Promise<string[]> {
  const { data, error } = await adminClient
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  if (error || !data) return [];
  return data.map((r: { role: string }) => r.role);
}

export async function requireRole(
  req: Request,
  adminClient: ReturnType<typeof createClient>,
  allowed: string[]
) {
  const user = await requireUser(req, adminClient);
  if (!user) return { user: null, roles: [], ok: false, status: 401 };
  const roles = await getUserRoles(adminClient, user.id);
  const ok = roles.some((r) => allowed.includes(r));
  return { user, roles, ok, status: ok ? 200 : 403 };
}

export async function verifyHmacSha256Hex(secret: string, message: string, expectedHex: string): Promise<boolean> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  const actualHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  if (actualHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHex.length; i++) diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  return diff === 0;
}

export async function verifyTurnstileIfConfigured(token: string | undefined, remoteIp: string | null): Promise<boolean> {
  const secret = (Deno.env.get("TURNSTILE_SECRET_KEY") ?? "").trim();
  if (!secret) return true; // Optional until configured
  if (!token) return false;
  const form = new URLSearchParams({ secret, response: token });
  if (remoteIp) form.set("remoteip", remoteIp);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form
  });
  const data = await res.json();
  return Boolean(data?.success);
}
