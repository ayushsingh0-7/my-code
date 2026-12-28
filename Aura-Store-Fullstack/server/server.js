require("dotenv").config();

const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");
const QRCode = require("qrcode");

const app = express();
const PORT = Number(process.env.PORT || 4000);
const IS_VERCEL = Boolean(process.env.VERCEL);
const IS_PROD = process.env.NODE_ENV === "production" || IS_VERCEL;
const CONFIGURED_BASE_URL = (process.env.PUBLIC_BASE_URL || "").replace(/\/+$/, "");
const FALLBACK_BASE_URL = CONFIGURED_BASE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : `http://localhost:${PORT}`);
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
const UPI_VPA = process.env.UPI_VPA || "[REMOVED-UPI]";
const UPI_PAYEE_NAME = process.env.UPI_PAYEE_NAME || "Aura Store";

const GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || "").trim();
const GOOGLE_CLIENT_SECRET = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
const MICROSOFT_CLIENT_ID = (process.env.MICROSOFT_CLIENT_ID || "").trim();
const MICROSOFT_CLIENT_SECRET = (process.env.MICROSOFT_CLIENT_SECRET || "").trim();
const MICROSOFT_TENANT = (process.env.MICROSOFT_TENANT || "common").trim();

const DATA_DIR = IS_VERCEL ? path.join(os.tmpdir(), "aura-store-data") : path.join(__dirname, "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const PUBLIC_DIR = path.join(__dirname, "..", "public");

function getBaseUrl(req) {
  if (CONFIGURED_BASE_URL) return CONFIGURED_BASE_URL;
  if (req && req.headers && req.headers.host) {
    const proto = String(req.headers["x-forwarded-proto"] || (IS_PROD ? "https" : "http")).split(",")[0].trim();
    return `${proto}://${req.headers.host}`;
  }
  return FALLBACK_BASE_URL;
}

const SESSION_COOKIE = "aura_session";
const STATE_COOKIE = "aura_oauth_state";

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch {
    /* Handled gracefully on read-only environments */
  }
}

ensureDataDir();

app.use(express.json({ limit: "200kb" }));
app.use(cookieParser());
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  next();
});

/* --------------------------------------------------------------------------
   Helpers: Signed Sessions & JSON Order Persistence
   -------------------------------------------------------------------------- */
function signPayload(data) {
  const encoded = Buffer.from(JSON.stringify(data)).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getSessionUser(req) {
  return verifyToken(req.cookies[SESSION_COOKIE]);
}

function setSessionCookie(res, user) {
  const token = signPayload({
    provider: user.provider,
    sub: user.sub,
    name: user.name,
    email: user.email,
    picture: user.picture || "",
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000
  });
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PROD,
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

function readOrders() {
  try {
    if (!fs.existsSync(ORDERS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeOrders(orders) {
  ensureDataDir();
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), "utf8");
}

function sanitizeOrder(o) {
  return {
    id: o.id,
    amount: o.amount,
    currency: o.currency,
    upiVpa: o.upiVpa,
    upiUrl: o.upiUrl,
    status: o.status,
    utr: o.utr || null,
    itemsCount: o.itemsCount,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt
  };
}

function buildUpiUrl(orderId, amountInr) {
  const amount = Number(amountInr).toFixed(2);
  const params = new URLSearchParams({
    pa: UPI_VPA,
    pn: UPI_PAYEE_NAME,
    tr: orderId,
    am: amount,
    cu: "INR",
    tn: `Aura Store Order ${orderId}`
  });
  return `upi://pay?${params.toString()}`;
}

function createOAuthState(provider, res) {
  const state = crypto.randomBytes(20).toString("hex");
  const cookieVal = signPayload({ provider, state, exp: Date.now() + 10 * 60 * 1000 });
  res.cookie(STATE_COOKIE, cookieVal, {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PROD,
    maxAge: 10 * 60 * 1000
  });
  return state;
}

function verifyOAuthState(provider, req, res) {
  const parsed = verifyToken(req.cookies[STATE_COOKIE]);
  res.clearCookie(STATE_COOKIE);
  return Boolean(parsed && parsed.provider === provider && parsed.state && parsed.state === req.query.state);
}

/* --------------------------------------------------------------------------
   Health & Auth Status
   -------------------------------------------------------------------------- */
app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    service: "aura-store-fullstack",
    upiVpa: UPI_VPA,
    oauth: {
      googleConfigured: Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET),
      microsoftConfigured: Boolean(MICROSOFT_CLIENT_ID && MICROSOFT_CLIENT_SECRET)
    },
    uptimeSeconds: Math.round(process.uptime())
  });
});

app.get("/auth/me", (req, res) => {
  const user = getSessionUser(req);
  res.json({
    configured: {
      google: Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET),
      microsoft: Boolean(MICROSOFT_CLIENT_ID && MICROSOFT_CLIENT_SECRET)
    },
    user: user
      ? {
          provider: user.provider,
          name: user.name,
          email: user.email,
          picture: user.picture || ""
        }
      : null
  });
});

app.post("/auth/logout", (req, res) => {
  res.clearCookie(SESSION_COOKIE);
  res.json({ ok: true });
});

/* --------------------------------------------------------------------------
   Google OAuth 2.0 (Authorization Code Flow)
   -------------------------------------------------------------------------- */
app.get("/auth/google", (req, res) => {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return res.redirect("/account.html?auth_error=google_not_configured#auth");
  }
  const state = createOAuthState("google", res);
  const redirectUri = `${getBaseUrl(req)}/auth/google/callback`;
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", GOOGLE_CLIENT_ID);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "select_account");
  res.redirect(authUrl.toString());
});

app.get("/auth/google/callback", async (req, res) => {
  try {
    if (!verifyOAuthState("google", req, res)) {
      return res.redirect("/account.html?auth_error=invalid_state#auth");
    }
    const code = String(req.query.code || "");
    if (!code) return res.redirect("/account.html?auth_error=missing_code#auth");

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: `${getBaseUrl(req)}/auth/google/callback`,
        grant_type: "authorization_code"
      })
    });
    const tokenJson = await tokenRes.json();
    if (!tokenRes.ok || !tokenJson.access_token) {
      return res.redirect("/account.html?auth_error=google_token_failed#auth");
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` }
    });
    const profile = await userRes.json();
    if (!userRes.ok || !profile.email) {
      return res.redirect("/account.html?auth_error=google_profile_failed#auth");
    }

    setSessionCookie(res, {
      provider: "google",
      sub: profile.sub,
      name: profile.name || profile.email.split("@")[0],
      email: profile.email,
      picture: profile.picture || ""
    });
    return res.redirect("/account.html?auth=google_success#profile");
  } catch (err) {
    console.error("Google OAuth error:", err.message);
    return res.redirect("/account.html?auth_error=google_error#auth");
  }
});

/* --------------------------------------------------------------------------
   Microsoft Entra ID OAuth 2.0 (Authorization Code Flow)
   -------------------------------------------------------------------------- */
app.get("/auth/microsoft", (req, res) => {
  if (!MICROSOFT_CLIENT_ID || !MICROSOFT_CLIENT_SECRET) {
    return res.redirect("/account.html?auth_error=microsoft_not_configured#auth");
  }
  const state = createOAuthState("microsoft", res);
  const redirectUri = `${getBaseUrl(req)}/auth/microsoft/callback`;
  const authUrl = new URL(`https://login.microsoftonline.com/${MICROSOFT_TENANT}/oauth2/v2.0/authorize`);
  authUrl.searchParams.set("client_id", MICROSOFT_CLIENT_ID);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_mode", "query");
  authUrl.searchParams.set("scope", "openid profile email User.Read");
  authUrl.searchParams.set("state", state);
  res.redirect(authUrl.toString());
});

app.get("/auth/microsoft/callback", async (req, res) => {
  try {
    if (!verifyOAuthState("microsoft", req, res)) {
      return res.redirect("/account.html?auth_error=invalid_state#auth");
    }
    const code = String(req.query.code || "");
    if (!code) return res.redirect("/account.html?auth_error=missing_code#auth");

    const tokenRes = await fetch(`https://login.microsoftonline.com/${MICROSOFT_TENANT}/oauth2/v2.0/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: MICROSOFT_CLIENT_ID,
        client_secret: MICROSOFT_CLIENT_SECRET,
        code,
        redirect_uri: `${getBaseUrl(req)}/auth/microsoft/callback`,
        grant_type: "authorization_code",
        scope: "openid profile email User.Read"
      })
    });
    const tokenJson = await tokenRes.json();
    if (!tokenRes.ok || !tokenJson.access_token) {
      return res.redirect("/account.html?auth_error=microsoft_token_failed#auth");
    }

    const userRes = await fetch("https://graph.microsoft.com/v1.0/me", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` }
    });
    const profile = await userRes.json();
    const email = profile.mail || profile.userPrincipalName;
    if (!userRes.ok || !email) {
      return res.redirect("/account.html?auth_error=microsoft_profile_failed#auth");
    }

    setSessionCookie(res, {
      provider: "microsoft",
      sub: profile.id,
      name: profile.displayName || email.split("@")[0],
      email,
      picture: ""
    });
    return res.redirect("/account.html?auth=microsoft_success#profile");
  } catch (err) {
    console.error("Microsoft OAuth error:", err.message);
    return res.redirect("/account.html?auth_error=microsoft_error#auth");
  }
});

/* --------------------------------------------------------------------------
   UPI Payment Intent & Order UTR Tracking API
   -------------------------------------------------------------------------- */
app.post("/api/orders/upi-intent", async (req, res) => {
  try {
    const amount = Number(req.body?.amount);
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const coupon = String(req.body?.coupon || "").trim().slice(0, 32);

    if (!Number.isFinite(amount) || amount < 1 || amount > 5000000) {
      return res.status(400).json({ error: "Please provide a valid INR order amount between 1 and 50,00,000." });
    }

    const user = getSessionUser(req);
    const id = `AUR-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const upiUrl = buildUpiUrl(id, amount);
    const qrDataUrl = await QRCode.toDataURL(upiUrl, {
      width: 260,
      margin: 1,
      color: { dark: "#151619", light: "#ffffff" }
    });

    const now = new Date().toISOString();
    const order = {
      id,
      amount: Number(amount.toFixed(2)),
      currency: "INR",
      upiVpa: UPI_VPA,
      upiUrl,
      status: "AWAITING_PAYMENT",
      utr: null,
      coupon: coupon || null,
      itemsCount: items.reduce((sum, i) => sum + Math.max(1, Number(i?.qty || 1)), 0) || 1,
      items: items.slice(0, 25).map((i) => ({
        id: String(i?.id || "").slice(0, 80),
        qty: Math.max(1, Math.min(20, Number(i?.qty || 1)))
      })),
      userEmail: user ? user.email : null,
      createdAt: now,
      updatedAt: now
    };

    const orders = readOrders();
    orders.unshift(order);
    writeOrders(orders.slice(0, 250));

    return res.status(201).json({
      order: sanitizeOrder(order),
      qrDataUrl,
      verificationNote: "Payment intent generated for [REMOVED-UPI]. Automatic settlement requires a bank/gateway webhook; submit your 12-digit UTR for manual verification."
    });
  } catch (err) {
    console.error("UPI intent error:", err.message);
    return res.status(500).json({ error: "Could not generate UPI payment intent." });
  }
});

app.post("/api/orders/:id/utr", (req, res) => {
  const orderId = String(req.params.id || "").trim();
  const utr = String(req.body?.utr || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{10,22}$/.test(utr)) {
    return res.status(400).json({ error: "Enter a valid alphanumeric UTR / transaction reference (10–22 characters)." });
  }

  const orders = readOrders();
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx === -1) return res.status(404).json({ error: "Order not found." });

  orders[idx].utr = utr;
  orders[idx].status = "UTR_SUBMITTED_PENDING_VERIFICATION";
  orders[idx].updatedAt = new Date().toISOString();
  writeOrders(orders);

  return res.json({ order: sanitizeOrder(orders[idx]) });
});

app.get("/api/orders/:id", (req, res) => {
  const orderId = String(req.params.id || "").trim();
  const order = readOrders().find((o) => o.id === orderId);
  if (!order) return res.status(404).json({ error: "Order not found." });
  return res.json({ order: sanitizeOrder(order) });
});

app.get("/api/orders", (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Sign in with Google or Microsoft to view your account orders." });
  const orders = readOrders().filter((o) => o.userEmail === user.email).map(sanitizeOrder);
  return res.json({ orders });
});

/* --------------------------------------------------------------------------
   Static Frontend Hosting (local Node mode; Vercel CDN serves public/ directly)
   -------------------------------------------------------------------------- */
if (!IS_VERCEL) {
  app.use(express.static(PUBLIC_DIR, { extensions: ["html"] }));
}

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Aura Store Fullstack running on ${FALLBACK_BASE_URL}`);
    console.log(`UPI payee configured: ${UPI_VPA}`);
    console.log(`Google OAuth configured: ${Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET)}`);
    console.log(`Microsoft OAuth configured: ${Boolean(MICROSOFT_CLIENT_ID && MICROSOFT_CLIENT_SECRET)}`);
  });
}

module.exports = app;
