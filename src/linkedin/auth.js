import { getUserInfo } from "./api.js";

// Personal-use login: you create your own LinkedIn app and paste its client ID and secret
// into Settings (stored only in this browser). LinkedIn's token exchange requires the secret
// and has no device flow, so distributing a shared secret in an extension would not be safe.
export const redirectUri = () => chrome.identity.getRedirectURL();

export async function connectLinkedIn({ clientId, clientSecret }) {
  const state = crypto.randomUUID();
  const authUrl =
    "https://www.linkedin.com/oauth/v2/authorization?" +
    new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: redirectUri(),
      state,
      scope: "openid profile w_member_social",
    });

  const redirected = await chrome.identity.launchWebAuthFlow({ url: authUrl, interactive: true });
  const params = new URL(redirected).searchParams;
  if (params.get("error")) {
    throw new Error(params.get("error_description") || params.get("error"));
  }
  if (params.get("state") !== state) throw new Error("LinkedIn login state mismatch. Try again.");

  const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: params.get("code"),
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri(),
    }).toString(),
  });
  const token = await tokenRes.json();
  if (!tokenRes.ok || !token.access_token) {
    throw new Error(token.error_description || `LinkedIn token exchange failed (${tokenRes.status})`);
  }

  const user = await getUserInfo(token.access_token);
  await chrome.storage.local.set({
    linkedinToken: token.access_token,
    linkedinTokenExpires: Date.now() + (token.expires_in || 0) * 1000,
    linkedinUrn: `urn:li:person:${user.sub}`,
    linkedinName: user.name || "",
  });
  return user;
}

export const disconnectLinkedIn = () =>
  chrome.storage.local.remove(["linkedinToken", "linkedinTokenExpires", "linkedinUrn", "linkedinName"]);
