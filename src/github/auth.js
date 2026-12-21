import { GITHUB_AUTH_WORKER_URL, GITHUB_CLIENT_ID, GITHUB_SCOPE } from "./config.js";
import { sleep } from "./util.js";

export const isClientIdConfigured = () => !GITHUB_CLIENT_ID.startsWith("REPLACE");
export const isWebFlowConfigured = () => isClientIdConfigured() && !!GITHUB_AUTH_WORKER_URL;

// Register this exact URL as a Redirect URI on your GitHub OAuth App.
export const redirectUri = () => chrome.identity.getRedirectURL();

/**
 * One-click login: GitHub's normal authorize page opens in a browser window, you press
 * Authorize, and the window closes by itself. The code it returns is exchanged for a token
 * by your worker, which is the only place that knows the client secret.
 */
export async function signInWithBrowser({ workerUrl = GITHUB_AUTH_WORKER_URL, scope = GITHUB_SCOPE } = {}) {
  if (!chrome.identity) {
    throw new Error(
      'One-click GitHub sign-in needs the "identity" permission and your worker URL in manifest.json. ' +
        "Use the code sign-in instead, or see worker/README.md."
    );
  }
  const state = crypto.randomUUID();
  const authUrl =
    "https://github.com/login/oauth/authorize?" +
    new URLSearchParams({
      client_id: GITHUB_CLIENT_ID,
      redirect_uri: redirectUri(),
      scope,
      state,
    });

  const redirected = await chrome.identity.launchWebAuthFlow({ url: authUrl, interactive: true });
  const params = new URL(redirected).searchParams;
  if (params.get("error")) throw new Error(params.get("error_description") || params.get("error"));
  if (params.get("state") !== state) throw new Error("GitHub login state mismatch. Try again.");

  const res = await fetch(workerUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: params.get("code"), redirect_uri: redirectUri() }),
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
  return data.access_token;
}

async function post(url, params) {
  const res = await fetch(url, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params).toString(),
  });
  if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
  return res.json();
}

/**
 * Step 1 of GitHub's device flow (needs only the public client ID, no secret).
 * Returns { device_code, user_code, verification_uri, expires_in, interval }.
 */
export async function startDeviceFlow({ scope = GITHUB_SCOPE } = {}) {
  const data = await post("https://github.com/login/device/code", {
    client_id: GITHUB_CLIENT_ID,
    scope,
  });
  if (data.error) throw new Error(data.error_description || data.error);
  return data;
}

/** Step 2: poll until the user enters the code on github.com/login/device. */
export async function pollForToken(device, { signal } = {}) {
  let intervalMs = (device.interval || 5) * 1000;
  const deadline = Date.now() + device.expires_in * 1000;

  while (Date.now() < deadline) {
    await sleep(intervalMs);
    if (signal?.aborted) throw new Error("cancelled");

    const data = await post("https://github.com/login/oauth/access_token", {
      client_id: GITHUB_CLIENT_ID,
      device_code: device.device_code,
      grant_type: "urn:ietf:params:oauth:grant-type:device_code",
    });

    if (data.access_token) return data.access_token;

    switch (data.error) {
      case "authorization_pending":
        break;
      case "slow_down":
        intervalMs = (data.interval ? data.interval : intervalMs / 1000 + 5) * 1000;
        break;
      case "access_denied":
        throw new Error("Authorization was denied on GitHub.");
      case "expired_token":
        throw new Error("The code expired. Start again.");
      default:
        throw new Error(data.error_description || data.error || "GitHub login failed");
    }
  }
  throw new Error("The code expired. Start again.");
}
