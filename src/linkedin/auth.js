import { LINKEDIN_CLIENT_ID, LINKEDIN_SCOPE } from "./config.js";
import { getMember } from "./api.js";

export const isClientIdConfigured = () => !LINKEDIN_CLIENT_ID.startsWith("REPLACE");
export const isConfigured = () => isClientIdConfigured();

// Your website's LinkedIn callback page
const LINKEDIN_CALLBACK_URL = "https://recap-streak.vercel.app/linkedin";

// Register this exact URL under "Authorized redirect URLs" in your LinkedIn app's Auth tab.
export const redirectUri = () => LINKEDIN_CALLBACK_URL;

/**
 * Opens your website's LinkedIn authorization page in a new window.
 * The user approves on LinkedIn, and your website exchanges the code for a handoff token.
 * The handoff token is passed back to the extension via postMessage.
 * Resolves to { token, expiresAt, memberId, name }.
 */
export async function signInWithLinkedIn({ fetchImpl = fetch } = {}) {
  // Generate cryptographically random state for CSRF protection
  const state = crypto.randomUUID();

  // Store state in memory (for validation on return)
  // In production, you'd want to store this in chrome.storage temporarily
  window._linkedinOAuthState = state;

  // Build authorization URL that opens your website
  const authUrl =
    "https://www.linkedin.com/oauth/v2/authorization?" +
    new URLSearchParams({
      response_type: "code",
      client_id: LINKEDIN_CLIENT_ID,
      redirect_uri: LINKEDIN_CALLBACK_URL,
      state,
      scope: LINKEDIN_SCOPE,
    });

  // Open in a popup or new window
  const popup = window.open(authUrl, "linkedin-auth", "width=500,height=600");

  // Wait for the handoff message from your website
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error("LinkedIn authorization timeout. Please try again."));
    }, 10 * 60 * 1000); // 10 minute timeout

    // Listen for postMessage from the callback page
    function handleMessage(event) {
      // Only accept from your website
      if (!event.data || event.data.type !== "RECAP_LINKEDIN_HANDOFF") return;

      // For popup: origin should be your domain
      // For same-window: origin might be extension
      if (!event.origin.includes("recap") && !event.origin.startsWith("chrome-extension://")) return;

      const { handoff_token, state: returnedState } = event.data;

      // Verify state matches
      if (returnedState !== state) {
        reject(new Error("LinkedIn authorization state mismatch. Try again."));
        return;
      }

      clearTimeout(timeout);
      window.removeEventListener("message", handleMessage);

      // Now redeem the handoff token for the actual access token
      redeemHandoffToken(handoff_token, fetchImpl)
        .then(resolve)
        .catch(reject);
    }

    window.addEventListener("message", handleMessage);
  });
}

/**
 * Redeem the one-time handoff token for the LinkedIn access token.
 * This is done by sending the handoff token to the Worker.
 */
async function redeemHandoffToken(handoffToken, fetchImpl) {
  // The extension can store the handoff token and redeem it in the service worker
  // or background context where it can safely handle the token
  // For now, we'll store it and have the background process redeem it

  // Store for the background script to redeem
  await chrome.storage.local.set({ linkedin_handoff_token: handoffToken });

  // The background script will redeem this and extract the access token
  // Listen for the token to be ready
  return new Promise((resolve, reject) => {
    chrome.storage.onChanged.addListener(function listener(changes) {
      if (changes.linkedin_access_token) {
        chrome.storage.onChanged.removeListener(listener);
        const tokenInfo = changes.linkedin_access_token.newValue;
        resolve(tokenInfo);
      }
      // Timeout after 30 seconds
      setTimeout(() => {
        chrome.storage.onChanged.removeListener(listener);
        reject(new Error("Token redemption timeout"));
      }, 30000);
    });
  });
}
