import { LINKEDIN_AUTH_WORKER_URL, LINKEDIN_CLIENT_ID, LINKEDIN_SCOPE } from "./config.js";
import { getMember } from "./api.js";

export const isClientIdConfigured = () => !LINKEDIN_CLIENT_ID.startsWith("REPLACE");
export const isConfigured = () => isClientIdConfigured() && !!LINKEDIN_AUTH_WORKER_URL;

// Register this exact URL under "Authorized redirect URLs" in your LinkedIn app's Auth tab.
export const redirectUri = () => chrome.identity.getRedirectURL("linkedin");

/**
 * Opens LinkedIn's own consent page in a browser window. The one-time code it returns is
 * traded for a token by your worker (the only place that knows the client secret).
 * Resolves to { token, expiresAt, memberId, name }.
 */
export async function signInWithLinkedIn({ workerUrl = LINKEDIN_AUTH_WORKER_URL, fetchImpl = fetch } = {}) {
  // Generate cryptographically random state for CSRF protection
  const state = crypto.randomUUID();
  
  const authUrl =
    "https://www.linkedin.com/oauth/v2/authorization?" +
    new URLSearchParams({
      response_type: "code",
      client_id: LINKEDIN_CLIENT_ID,
      redirect_uri: redirectUri(),
      state,
      scope: LINKEDIN_SCOPE,
    });

  const redirected = await chrome.identity.launchWebAuthFlow({ url: authUrl, interactive: true });
  const params = new URL(redirected).searchParams;
  if (params.get("error")) throw new Error(params.get("error_description") || params.get("error"));
  
  // Verify state matches to prevent CSRF attacks
  const returnedState = params.get("state");
  if (returnedState !== state) throw new Error("LinkedIn login state mismatch. Try again.");

  const res = await fetchImpl(workerUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ 
      code: params.get("code"), 
      redirect_uri: redirectUri(),
      state: returnedState  // Send state to worker for logging/audit
    }),
  });
  let data = {};
  try {
    data = await res.json();
  } catch (e) {
    /* non-JSON error page */
  }
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || `Token exchange failed (${res.status})`);
  }

  const member = await getMember(data.access_token, fetchImpl);
  return {
    token: data.access_token,
    expiresAt: Date.now() + (Number(data.expires_in) || 60 * 24 * 3600) * 1000,
    memberId: member.id,
    name: member.name,
  };
}
