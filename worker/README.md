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
