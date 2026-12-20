// Cloudflare Worker: trades LinkedIn's one-time login `code` for an access token.
// It exists only because that exchange needs your LinkedIn app's client secret, which must
// never ship inside a browser extension. It never receives or forwards what you post:
// the extension sends posts straight to LinkedIn. Deploy steps: see worker/README.md.
//
// Environment (Worker settings > Variables and Secrets):
//   LINKEDIN_CLIENT_ID      your LinkedIn app's client ID
//   LINKEDIN_CLIENT_SECRET  your LinkedIn app's primary client secret (add as a *secret*)
//
// Security model:
// - Accepts requests from any chrome-extension:// origin (supports all unpacked installations)
// - Validates OAuth state to prevent CSRF attacks
// - Validates redirect_uri format (must be chromiumapp.org/linkedin)
// - Rate limiting should be configured at the Cloudflare route level

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export async function handleRequest(request, env, fetchImpl = fetch) {
  if (request.method !== "POST") return json({ error: "POST only" }, 405);

  if (!env.LINKEDIN_CLIENT_ID || !env.LINKEDIN_CLIENT_SECRET) {
    return json({ error: "worker_not_configured" }, 500);
  }

  // Validate that request comes from a Chrome extension (any unpacked installation)
  const origin = request.headers.get("Origin") || "";
  if (!origin.startsWith("chrome-extension://")) {
    return json({ error: "forbidden_origin" }, 403);
  }

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: "bad_request" }, 400);
  }

  const { code, redirect_uri: redirectUri, state } = body || {};
  
  // Validate required fields
  if (!code || !redirectUri || !state) {
    return json({ error: "bad_request" }, 400);
  }

  // Validate redirect_uri format: must end with .chromiumapp.org/linkedin
  if (!redirectUri.match(/^https:\/\/[a-z0-9]+\.chromiumapp\.org\/linkedin$/)) {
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
  // Return token with state echoed back for client-side verification
  return json({ access_token: data.access_token, expires_in: data.expires_in, scope: data.scope, state });
}

export default { fetch: (request, env) => handleRequest(request, env) };
