// Cloudflare Worker: trades LinkedIn's one-time login `code` for an access token.
// It exists only because that exchange needs your LinkedIn app's client secret, which must
// never ship inside a browser extension. It never receives or forwards what you post:
// the extension sends posts straight to LinkedIn. Deploy steps: see worker/README.md.
//
// Environment (Worker settings > Variables and Secrets):
//   LINKEDIN_CLIENT_ID      your LinkedIn app's client ID
//   LINKEDIN_CLIENT_SECRET  your LinkedIn app's primary client secret   (add as a *secret*)
//   EXTENSION_ID            your extension's ID; only requests from it are served

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export async function handleRequest(request, env, fetchImpl = fetch) {
  if (request.method !== "POST") return json({ error: "POST only" }, 405);

  if (!env.LINKEDIN_CLIENT_ID || !env.LINKEDIN_CLIENT_SECRET || !env.EXTENSION_ID) {
    return json({ error: "worker_not_configured" }, 500);
  }

  if (request.headers.get("Origin") !== `chrome-extension://${env.EXTENSION_ID}`) {
    return json({ error: "forbidden_origin" }, 403);
  }

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: "bad_request" }, 400);
  }

  const { code, redirect_uri: redirectUri } = body || {};
  if (!code || redirectUri !== `https://${env.EXTENSION_ID}.chromiumapp.org/linkedin`) {
    return json({ error: "bad_request" }, 400);
  }

  const res = await fetchImpl("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: env.LINKEDIN_CLIENT_ID,
      client_secret: env.LINKEDIN_CLIENT_SECRET,
    }).toString(),
  });
  let data = {};
  try {
    data = await res.json();
  } catch (e) {
    /* non-JSON error */
  }

  if (!data.access_token) {
    return json({ error: data.error || "exchange_failed", error_description: data.error_description }, 400);
  }
  // Only what the extension needs; the id_token is not passed on.
  return json({ access_token: data.access_token, expires_in: data.expires_in, scope: data.scope });
}

export default { fetch: (request, env) => handleRequest(request, env) };
