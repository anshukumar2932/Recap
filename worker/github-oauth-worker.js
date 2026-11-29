// Cloudflare Worker: trades GitHub's one-time login `code` for an access token.
// It exists only because that exchange needs the OAuth App's client secret, which must
// never ship inside a browser extension. Deploy steps: see worker/README.md.
//
// Environment (Worker settings > Variables and Secrets):
//   GITHUB_CLIENT_ID      your OAuth App's client ID
//   GITHUB_CLIENT_SECRET  your OAuth App's client secret   (add as a *secret*)
//   EXTENSION_ID          your extension's ID; only requests from it are served

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export async function handleRequest(request, env, fetchImpl = fetch) {
  if (request.method !== "POST") return json({ error: "POST only" }, 405);

  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || !env.EXTENSION_ID) {
    return json({ error: "worker_not_configured" }, 500);
  }

  // Requests from an extension carry its origin; refuse everyone else.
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
  if (!code || redirectUri !== `https://${env.EXTENSION_ID}.chromiumapp.org/`) {
    return json({ error: "bad_request" }, 400);
  }

  const res = await fetchImpl("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri,
    }),
  });
  const data = await res.json();

  if (!data.access_token) {
    return json({ error: data.error || "exchange_failed", error_description: data.error_description }, 400);
  }
  return json({ access_token: data.access_token, scope: data.scope });
}

export default { fetch: (request, env) => handleRequest(request, env) };
