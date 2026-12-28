/**
 * Aura Store — Public Firebase Web App Configuration
 *
 * NOTE: Firebase Web config identifiers are normally public and are NOT private secrets.
 * Actual security is enforced through Firestore Security Rules, Firebase App Check,
 * and server-side Firebase Functions secrets (RESEND_API_KEY, etc.).
 */
window.AURA_FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",         // e.g. "your-project.firebaseapp.com"
  projectId: "",          // e.g. "your-project"
  storageBucket: "",      // e.g. "your-project.firebasestorage.app"
  messagingSenderId: "",
  appId: "",
  appCheckSiteKey: "",    // Optional reCAPTCHA v3 / Enterprise site key
  functionsBaseUrl: ""    // e.g. "https://us-central1-your-project.cloudfunctions.net"
};
