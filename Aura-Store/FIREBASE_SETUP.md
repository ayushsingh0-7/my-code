# Aura Store — Firebase Authentication, Firestore, App Check & Email Marketing Setup

All backend credentials are stored exclusively in **Firebase Functions Secret Manager**. Public Firebase Web config identifiers go in `js/firebase-config.js` (never put `RESEND_API_KEY` or service-account JSON files in GitHub).

## 1. Create & Configure Firebase Project
1. Open [console.firebase.google.com](https://console.firebase.google.com) → create or select your project.
2. Enable **Authentication → Sign-in method → Email/Password**.
3. Under **Authentication → Settings → Authorized domains**, add:
   - `aura-store-tan.vercel.app`
   - `ayushsingh0-7.github.io`
4. Create a **Cloud Firestore** database (Production mode).
5. Enable **Firebase App Check** (reCAPTCHA v3 / Enterprise) for Firestore and Functions.
6. Register a Web App and copy its **public** identifiers into `js/firebase-config.js`.

## 2. Deploy Firestore Rules, Indexes & Cloud Functions
```bash
npm install -g firebase-tools
firebase login
cd Aura-Store
firebase use --add   # select your Firebase project

# Store server-only secrets securely (never committed to Git)
firebase functions:secrets:set RESEND_API_KEY

# Deploy rules, indexes, and functions
cd functions && npm install && cd ..
firebase deploy --only firestore:rules,firestore:indexes,functions
```

Set `EMAIL_FROM` (verified sender domain in Resend) and `SITE_BASE_URL=https://aura-store-tan.vercel.app` in Firebase Functions environment params.

## 3. Promote Your First Admin (Server-Side Only)
Never assign admin roles from frontend code. Run once locally with a temporary service account (never committed):
```bash
node -e "
const admin = require('firebase-admin');
admin.initializeApp({ credential: admin.credential.applicationDefault() });
admin.auth().setCustomUserClaims('TARGET_USER_UID', { admin: true }).then(() => console.log('Admin claim set'));
"
```

## 4. Security Summary
- **Double opt-in subscriptions:** `subscriptions/{sha256(email)}` is locked (`allow read, write: if false;` in `firestore.rules`). Verification & unsubscribe tokens are stored as SHA-256 hashes only.
- **No plaintext passwords:** Firebase Auth manages password hashing & sessions. Firestore stores only safe profile fields (`fullName`, `phone`, `newsletterOptIn`, timestamps).
- **Rate limiting:** `subscribeNewsletter` enforces a Firestore-backed per-IP sliding window (`5` requests / `10` min).
- **Admin protection:** `sendPromotionalEmail` and `setUserRole` require `request.auth.token.admin === true` + App Check enforcement and record immutable `adminAuditLogs`.
