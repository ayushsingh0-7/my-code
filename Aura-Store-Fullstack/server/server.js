require("dotenv").config();

const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");
const QRCode = require("qrcode");
const { createClient } = require("@supabase/supabase-js");
const admin = require("firebase-admin");

const app = express();
const PORT = Number(process.env.PORT || 4000);
const IS_VERCEL = Boolean(process.env.VERCEL);
const IS_PROD = process.env.NODE_ENV === "production" || IS_VERCEL;
const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "")).replace(/\/+$/, "");
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
const UPI_VPA = (process.env.UPI_VPA || "[REMOVED-UPI]").trim();
const UPI_PAYEE_NAME = (process.env.UPI_PAYEE_NAME || "Aura Store").trim();

const SUPABASE_URL = (process.env.SUPABASE_URL || "").trim();
const SUPABASE_SERVICE_ROLE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
const supabase = SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  : null;

const FIREBASE_WEB_CONFIG = {
  apiKey: (process.env.FIREBASE_API_KEY || "").trim(),
  authDomain: (process.env.FIREBASE_AUTH_DOMAIN || "").trim(),
  projectId: (process.env.FIREBASE_PROJECT_ID || "").trim(),
  storageBucket: (process.env.FIREBASE_STORAGE_BUCKET || "").trim(),
  messagingSenderId: (process.env.FIREBASE_MESSAGING_SENDER_ID || "").trim(),
  appId: (process.env.FIREBASE_APP_ID || "").trim()
};
const FIREBASE_CLIENT_CONFIGURED = Boolean(FIREBASE_WEB_CONFIG.apiKey && FIREBASE_WEB_CONFIG.authDomain && FIREBASE_WEB_CONFIG.projectId && FIREBASE_WEB_CONFIG.appId);

let firebaseAdminReady = false;
if (!admin.apps.length) {
  try {
    const rawSvc = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "").trim();
    if (rawSvc) {
      admin.initializeApp({ credential: admin.credential.cert(JSON.parse(rawSvc)) });
      firebaseAdminReady = true;
    } else if (FIREBASE_WEB_CONFIG.projectId) {
      admin.initializeApp({ projectId: FIREBASE_WEB_CONFIG.projectId });
      firebaseAdminReady = true;
    }
  } catch (err) {
    console.error("Firebase Admin init error:", err.message);
  }
} else {
  firebaseAdminReady = true;
}

const DATA_DIR = IS_VERCEL ? path.join(os.tmpdir(), "aura-store-data") : path.join(__dirname, "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const PUBLIC_DIR = path.join(__dirname, "..", "public");
const SESSION_COOKIE = "aura_session";

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch {
    /* Handled gracefully on read-only environments */
  }
}

app.use(express.json({ limit: "256kb" }));
app.use(cookieParser());
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  next();
});

/* --------------------------------------------------------------------------
   Helpers: Signed Session Cookies & Fallback Storage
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
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function setSessionCookie(res, user) {
  const token = signPayload({
    uid: user.uid,
    email: user.email,
    name: user.name,
    provider: user.provider,
    photoUrl: user.photoUrl || "",
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000
  });
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PROD,
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

async function getAuthenticatedUser(req) {
  const authHeader = String(req.headers.authorization || "");
  if (authHeader.startsWith("Bearer ") && firebaseAdminReady) {
    try {
      const decoded = await admin.auth().verifyIdToken(authHeader.slice(7).trim());
      return {
        uid: decoded.uid,
        email: decoded.email || "",
        name: decoded.name || (decoded.email ? decoded.email.split("@")[0] : "Aura Member"),
        provider: decoded.firebase?.sign_in_provider || "firebase",
        photoUrl: decoded.picture || ""
      };
    } catch {
      return null;
    }
  }
  return verifyToken(req.cookies[SESSION_COOKIE]);
}

function readLocalOrders() {
  try {
    if (!fs.existsSync(ORDERS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalOrders(orders) {
  ensureDataDir();
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), "utf8");
}

function buildUpiUrl(orderId, amountInr) {
  const params = new URLSearchParams({
    pa: UPI_VPA,
    pn: UPI_PAYEE_NAME,
    tr: orderId,
    am: Number(amountInr).toFixed(2),
    cu: "INR",
    tn: `Aura Store Order ${orderId}`
  });
  return `upi://pay?${params.toString()}`;
}

function mapOrder(row) {
  return {
    id: row.id,
    amount: Number(row.amount),
    currency: row.currency || "INR",
    upiVpa: row.upi_vpa || row.upiVpa || UPI_VPA,
    upiUrl: row.upi_url || row.upiUrl,
    status: row.status,
    utr: row.utr || null,
    coupon: row.coupon || null,
    itemsCount: row.items_count || row.itemsCount || 1,
    createdAt: row.created_at || row.createdAt,
    updatedAt: row.updated_at || row.updatedAt
  };
}

/* --------------------------------------------------------------------------
   Public Runtime Config & Health Check
   -------------------------------------------------------------------------- */
app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    service: "aura-store-fullstack",
    hosting: IS_VERCEL ? "vercel" : "node",
    baseUrl: PUBLIC_BASE_URL || null,
    upiVpa: UPI_VPA,
    database: {
      provider: "supabase",
      configured: Boolean(supabase)
    },
    auth: {
      provider: "firebase",
      clientConfigured: FIREBASE_CLIENT_CONFIGURED,
      adminConfigured: firebaseAdminReady
    },
    uptimeSeconds: Math.round(process.uptime())
  });
});

app.get("/api/config", (req, res) => {
  res.json({
    upiVpa: UPI_VPA,
    upiPayeeName: UPI_PAYEE_NAME,
    supabaseConfigured: Boolean(supabase),
    firebaseConfigured: FIREBASE_CLIENT_CONFIGURED,
    firebase: FIREBASE_CLIENT_CONFIGURED ? FIREBASE_WEB_CONFIG : null
  });
});

/* --------------------------------------------------------------------------
   Firebase Authentication Session & Profile Sync (Google, Microsoft, Email)
   -------------------------------------------------------------------------- */
app.post("/auth/firebase/session", async (req, res) => {
  if (!firebaseAdminReady) {
    return res.status(503).json({
      error: "Firebase Admin is not configured yet. Add FIREBASE_PROJECT_ID and FIREBASE_SERVICE_ACCOUNT_JSON in Vercel Environment Variables."
    });
  }
  const idToken = String(req.body?.idToken || "").trim();
  if (!idToken) return res.status(400).json({ error: "Missing Firebase ID token." });

  try {
    const decoded = await admin.auth().verifyIdToken(idToken);
    const user = {
      uid: decoded.uid,
      email: decoded.email || "",
      name: decoded.name || req.body?.name || (decoded.email ? decoded.email.split("@")[0] : "Aura Member"),
      provider: decoded.firebase?.sign_in_provider || "firebase",
      photoUrl: decoded.picture || ""
    };

    if (supabase && user.email) {
      await supabase.from("users").upsert(
        {
          uid: user.uid,
          email: user.email,
          name: user.name,
          provider: user.provider,
          photo_url: user.photoUrl,
          last_login_at: new Date().toISOString()
        },
        { onConflict: "uid" }
      );
    }

    setSessionCookie(res, user);
    return res.json({ ok: true, user });
  } catch (err) {
    console.error("Firebase token verification failed:", err.message);
    return res.status(401).json({ error: "Invalid or expired Firebase ID token." });
  }
});

app.get("/auth/me", async (req, res) => {
  const user = await getAuthenticatedUser(req);
  return res.json({
    provider: "firebase",
    configured: FIREBASE_CLIENT_CONFIGURED,
    supabaseConfigured: Boolean(supabase),
    user
  });
});

app.post("/auth/logout", (req, res) => {
  res.clearCookie(SESSION_COOKIE);
  res.json({ ok: true });
});

/* --------------------------------------------------------------------------
   Orders & Direct NPCI UPI Payment Intent (Supabase Postgres + [REMOVED-UPI])
   -------------------------------------------------------------------------- */
app.post("/api/orders/upi-intent", async (req, res) => {
  try {
    const amount = Number(req.body?.amount);
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const coupon = String(req.body?.coupon || "").trim().slice(0, 32);

    if (!Number.isFinite(amount) || amount < 1 || amount > 5000000) {
      return res.status(400).json({ error: "Please provide a valid INR order amount between 1 and 50,00,000." });
    }

    const user = await getAuthenticatedUser(req);
    const id = `AUR-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const upiUrl = buildUpiUrl(id, amount);
    const qrDataUrl = await QRCode.toDataURL(upiUrl, {
      width: 260,
      margin: 1,
      color: { dark: "#151619", light: "#ffffff" }
    });

    const now = new Date().toISOString();
    const record = {
      id,
      user_uid: user ? user.uid : null,
      user_email: user ? user.email : null,
      amount: Number(amount.toFixed(2)),
      currency: "INR",
      upi_vpa: UPI_VPA,
      upi_url: upiUrl,
      status: "AWAITING_PAYMENT",
      utr: null,
      coupon: coupon || null,
      items_count: items.reduce((s, i) => s + Math.max(1, Number(i?.qty || 1)), 0) || 1,
      items: items.slice(0, 25).map((i) => ({
        id: String(i?.id || "").slice(0, 80),
        qty: Math.max(1, Math.min(20, Number(i?.qty || 1)))
      })),
      created_at: now,
      updated_at: now
    };

    let storage = "ephemeral-tmp";
    if (supabase) {
      const { error } = await supabase.from("orders").insert(record);
      if (error) {
        console.error("Supabase insert order error:", error.message);
        return res.status(500).json({ error: "Failed to save order in Supabase database." });
      }
      storage = "supabase";
    } else {
      const orders = readLocalOrders();
      orders.unshift(record);
      writeLocalOrders(orders.slice(0, 250));
    }

    return res.status(201).json({
      order: mapOrder(record),
      qrDataUrl,
      storage,
      verificationNote: `UPI intent generated for ${UPI_VPA}. Submit your 12-digit UTR to record payment for verification.`
    });
  } catch (err) {
    console.error("UPI intent error:", err.message);
    return res.status(500).json({ error: "Could not generate UPI payment intent." });
  }
});

app.post("/api/orders/:id/utr", async (req, res) => {
  const orderId = String(req.params.id || "").trim();
  const utr = String(req.body?.utr || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{10,22}$/.test(utr)) {
    return res.status(400).json({ error: "Enter a valid alphanumeric UTR / transaction reference (10–22 characters)." });
  }

  const now = new Date().toISOString();
  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .update({ utr, status: "UTR_SUBMITTED_PENDING_VERIFICATION", updated_at: now })
      .eq("id", orderId)
      .select()
      .single();
    if (error || !data) return res.status(404).json({ error: "Order not found in Supabase." });
    return res.json({ order: mapOrder(data), storage: "supabase" });
  }

  const orders = readLocalOrders();
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx === -1) return res.status(404).json({ error: "Order not found." });
  orders[idx].utr = utr;
  orders[idx].status = "UTR_SUBMITTED_PENDING_VERIFICATION";
  orders[idx].updated_at = now;
  writeLocalOrders(orders);
  return res.json({ order: mapOrder(orders[idx]), storage: "ephemeral-tmp" });
});

app.get("/api/orders/:id", async (req, res) => {
  const orderId = String(req.params.id || "").trim();
  if (supabase) {
    const { data, error } = await supabase.from("orders").select("*").eq("id", orderId).single();
    if (error || !data) return res.status(404).json({ error: "Order not found." });
    return res.json({ order: mapOrder(data) });
  }
  const found = readLocalOrders().find((o) => o.id === orderId);
  if (!found) return res.status(404).json({ error: "Order not found." });
  return res.json({ order: mapOrder(found) });
});

app.get("/api/orders", async (req, res) => {
  const user = await getAuthenticatedUser(req);
  if (!user) return res.status(401).json({ error: "Sign in with Firebase Auth to view your orders." });
  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq("user_uid", user.uid)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) return res.status(500).json({ error: "Failed to load orders from Supabase." });
    return res.json({ orders: (data || []).map(mapOrder) });
  }
  const mine = readLocalOrders().filter((o) => o.user_uid === user.uid || o.user_email === user.email);
  return res.json({ orders: mine.map(mapOrder) });
});

/* --------------------------------------------------------------------------
   Saved Addresses (Supabase Postgres — requires Firebase Auth)
   -------------------------------------------------------------------------- */
app.get("/api/addresses", async (req, res) => {
  const user = await getAuthenticatedUser(req);
  if (!user) return res.status(401).json({ error: "Authentication required." });
  if (!supabase) return res.status(503).json({ error: "Supabase database is not configured yet." });
  const { data, error } = await supabase
    .from("addresses")
    .select("*")
    .eq("user_uid", user.uid)
    .order("created_at", { ascending: false });
  if (error) return res.status(500).json({ error: "Failed to load addresses." });
  return res.json({ addresses: data || [] });
});

app.post("/api/addresses", async (req, res) => {
  const user = await getAuthenticatedUser(req);
  if (!user) return res.status(401).json({ error: "Authentication required." });
  if (!supabase) return res.status(503).json({ error: "Supabase database is not configured yet." });
  const label = String(req.body?.label || "").trim().slice(0, 40);
  const pin = String(req.body?.pin || "").trim();
  const line = String(req.body?.line || "").trim().slice(0, 240);
  if (!label || !/^[1-9][0-9]{5}$/.test(pin) || !line) {
    return res.status(400).json({ error: "Provide valid label, 6-digit Indian PIN, and address line." });
  }
  const { data, error } = await supabase
    .from("addresses")
    .insert({ user_uid: user.uid, label, pin, line })
    .select()
    .single();
  if (error) return res.status(500).json({ error: "Failed to save address." });
  return res.status(201).json({ address: data });
});

/* --------------------------------------------------------------------------
   Static Hosting (Vercel CDN serves public/ directly in production)
   -------------------------------------------------------------------------- */
if (!IS_VERCEL) {
  app.use(express.static(PUBLIC_DIR, { extensions: ["html"] }));
}

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Aura Store API listening on port ${PORT}`);
    console.log(`UPI payee: ${UPI_VPA}`);
    console.log(`Supabase configured: ${Boolean(supabase)}`);
    console.log(`Firebase configured: client=${FIREBASE_CLIENT_CONFIGURED} admin=${firebaseAdminReady}`);
  });
}

module.exports = app;
