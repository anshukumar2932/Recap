# One-click GitHub sign-in (free Cloudflare Worker)

GitHub's normal "Sign in" needs your OAuth App's **client secret** to finish. A secret can't live inside
a browser extension (anyone can unpack it), so this tiny worker holds it and does that one step.
Cloudflare's free plan covers it (no card needed at the time of writing). The code is in
`github-oauth-worker.js`; it only accepts requests from your own extension.

1. Pin the extension ID: `public/manifest.json` already contains a `key`, which makes the ID
   always `njdiohbghoielbofajcdfcpebjhfbbbl`. Check it at chrome://extensions.
2. On your GitHub OAuth App (github.com/settings/developers):
   - add Redirect URI `https://njdiohbghoielbofajcdfcpebjhfbbbl.chromiumapp.org/`
   - click **Generate a new client secret** and copy it (you will paste it only into Cloudflare).
3. Cloudflare dashboard → **Workers & Pages** → **Create** → **Hello World** → name it
   `recap-github-auth` → **Deploy** → **Edit code** → paste `github-oauth-worker.js` → **Deploy**.
4. Worker → **Settings** → **Variables and Secrets** → add:
   - `GITHUB_CLIENT_ID` (text) = your client ID
   - `GITHUB_CLIENT_SECRET` (**Secret**) = the secret from step 2
   - `EXTENSION_ID` (text) = `njdiohbghoielbofajcdfcpebjhfbbbl`
5. Copy the worker URL (`https://recap-github-auth.<you>.workers.dev`) into
   `GITHUB_AUTH_WORKER_URL` in `src/github/config.js`, then `npm run build` and reload the extension.

Settings now shows a **Sign in with GitHub** button. "Use a code instead" still works without the worker.

---

# Optional: LinkedIn auto-posting (second free Cloudflare Worker)

Recap can publish a LinkedIn post after each Accepted submission. It is **off by default** and uses
LinkedIn's official OAuth 2.0 and Posts API. Posts go from your browser straight to LinkedIn; this worker
only trades the login code for a token (that step needs the client secret).

1. Create an app at <https://www.linkedin.com/developers/apps>. LinkedIn asks you to associate it with a
   LinkedIn Page: a small placeholder Page you admin is enough. Posts still go to your **personal profile**.
2. **Products** tab: request **Share on LinkedIn** and **Sign In with LinkedIn using OpenID Connect**
   (both are self-serve). Together they grant `w_member_social`, `openid`, `profile`.
3. **Auth** tab: add the Authorized redirect URL `https://njdiohbghoielbofajcdfcpebjhfbbbl.chromiumapp.org/linkedin`
   (Settings > Integrations > LinkedIn also shows it with a copy button). Copy the Client ID and Primary Client Secret.
4. Cloudflare: **Workers & Pages** > **Create** > **Hello World** > name it `recap-linkedin-auth` > **Deploy** >
   **Edit code** > paste `linkedin-oauth-worker.js` > **Deploy**. Under **Settings** > **Variables and Secrets** add:
   - `LINKEDIN_CLIENT_ID` (text)
   - `LINKEDIN_CLIENT_SECRET` (**Secret**)
   - `EXTENSION_ID` (text) = `njdiohbghoielbofajcdfcpebjhfbbbl`
5. Put the client ID and worker URL into `src/linkedin/config.js`, then `npm run build` and reload the extension.
6. LinkedIn access tokens last about 60 days and have no refresh token for this product, so Recap asks you
   to sign in again when it expires. Check `LINKEDIN_API_VERSION` in `config.js` about once a year: LinkedIn sunsets old versions.

