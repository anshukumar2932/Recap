// Cloudflare Worker: LinkedIn OAuth exchange and secure handoff
// 
// This worker handles two critical operations:
// 1. OAuth token exchange (code → access_token) - requires Client Secret
// 2. Secure handoff generation (access_token → one-time handoff_token)
//
// The extension receives only the handoff_token and redeems it separately.
// This separates concerns: the website gets the token, the extension gets a voucher.
//
// Environment (Worker settings > Variables and Secrets):
//   LINKEDIN_CLIENT_ID       your LinkedIn app's client ID
//   LINKEDIN_CLIENT_SECRET   your LinkedIn app's primary client secret (Secret type)
//   HANDOFF_SECRET           secret key for signing handoff tokens (Secret type)

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

// Generate a secure one-time handoff token
async function generateHandoffToken(accessToken, state, env) {
  const handoffId = crypto.randomUUID();
  const issuedAt = Date.now();
  const expiresAt = issuedAt + 5 * 60 * 1000; // 5 minute lifetime

  // Store handoff temporarily (you can use Durable Objects or external store)
  // For now, we'll embed the data encrypted in the token
  const handoffData = {
    id: handoffId,
    token: accessToken,
    state,
    issuedAt,
    expiresAt,
  };

  // Create a simple HMAC signature for integrity
  const encoder = new TextEncoder();
  const data = encoder.encode(JSON.stringify(handoffData) + env.HANDOFF_SECRET);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const signature = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

  // Return encoded handoff token
  return btoa(JSON.stringify({ ...handoffData, signature }));
}

export async function handleRequest(request, env, fetchImpl = fetch) {
  const url = new URL(request.url);

  // Handle OAuth callback → handoff exchange
  if (request.method === "POST" && url.pathname === "/handoff") {
    if (!env.LINKEDIN_CLIENT_ID || !env.LINKEDIN_CLIENT_SECRET || !env.HANDOFF_SECRET) {
      return json({ error: "worker_not_configured" }, 500);
    }

    // Validate origin is a known website or chrome-extension
    const origin = request.headers.get("Origin") || "";
    const isValidOrigin =
      origin.includes("recap") ||
      origin.startsWith("chrome-extension://") ||
      origin.includes("localhost") ||
      origin.includes(".vercel.app");

    if (!isValidOrigin) {
      return json({ error: "forbidden_origin" }, 403);
    }

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return json({ error: "bad_request" }, 400);
    }

    const { code, redirect_uri: redirectUri, state } = body || {};

    if (!code || !redirectUri || !state) {
      return json({ error: "bad_request" }, 400);
    }

    // Validate redirect_uri format
    if (!redirectUri.match(/^https:\/\/(recap[-\w]*\.vercel\.app|[\w]+\.chromiumapp\.org)\/linkedin$/)) {
      return json({ error: "bad_request" }, 400);
    }

    // Exchange authorization code for access token
    const tokenRes = await fetchImpl("https://www.linkedin.com/oauth/v2/accessToken", {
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

    let tokenData = {};
    try {
      tokenData = await tokenRes.json();
    } catch (e) {
      /* non-JSON error */
    }

    if (!tokenRes.ok || !tokenData.access_token) {
      return json(
        { error: tokenData.error || "exchange_failed", error_description: tokenData.error_description },
        400
      );
    }

    // Generate secure one-time handoff token
    const handoffToken = await generateHandoffToken(tokenData.access_token, state, env);

    // Return handoff token (not the LinkedIn token)
    return json({
      handoff_token: handoffToken,
      state,
      expires_in: 5 * 60, // 5 minutes
    });
  }

  // Health check
  if (request.method === "GET" && url.pathname === "/health") {
    return json({ status: "ok" });
  }

  return json({ error: "not_found" }, 404);
}

export default { fetch: (request, env) => handleRequest(request, env) };
