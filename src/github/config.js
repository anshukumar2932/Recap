// Client ID of YOUR GitHub OAuth App (Settings > Developer settings > OAuth Apps).
// A client ID is public, so it is safe to commit. Never put a client *secret* here.
export const GITHUB_CLIENT_ID = "Ov23lilbF6EJEX45q9Dp";

// Least privilege by default: "public_repo" can only touch public repositories.
// "repo" is needed only when the solutions repo is private, and it grants read/write access
// to ALL of the account's private repositories, so it is opt-in (chosen at sign-in).
export const GITHUB_SCOPE_PUBLIC = "public_repo";
export const GITHUB_SCOPE_PRIVATE = "repo";
export const GITHUB_SCOPE = GITHUB_SCOPE_PUBLIC;

// One-click "Sign in with GitHub": URL of your token-exchange worker (see worker/README.md),
// e.g. "https://recap-github-auth.<your-subdomain>.workers.dev". The worker holds the client
// secret so the extension never does. Leave empty to use the code-entry (device flow) login.
// To enable it, also add "identity" to `permissions` and your worker's origin to
// `host_permissions` in public/manifest.json (Recap ships without either on purpose).
export const GITHUB_AUTH_WORKER_URL = "";
