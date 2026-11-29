// Client ID of YOUR GitHub OAuth App (Settings > Developer settings > OAuth Apps).
// A client ID is public, so it is safe to commit. Never put a client *secret* here.
export const GITHUB_CLIENT_ID = "Ov23lilbF6EJEX45q9Dp";

// "repo" lets Recap commit to a private repository. Use "public_repo" if your
// solutions repo is public and you want the narrowest scope.
export const GITHUB_SCOPE = "repo";

// One-click "Sign in with GitHub": URL of your token-exchange worker (see worker/README.md),
// e.g. "https://recap-github-auth.<your-subdomain>.workers.dev". The worker holds the client
// secret so the extension never does. Leave empty to use the code-entry (device flow) login.
export const GITHUB_AUTH_WORKER_URL = "";
