// Client ID of YOUR LinkedIn Developer App (https://www.linkedin.com/developers/apps).
// A client ID is public, so it is safe to commit. Never put the client *secret* here.
export const LINKEDIN_CLIENT_ID = "77oci1g3pr5fpw";

// URL of your token-exchange worker (worker/linkedin-oauth-worker.js, see worker/README.md),
// e.g. "https://recap-linkedin-auth.<your-subdomain>.workers.dev". The worker only trades the
// one-time login code for a token. It never sees what you post.
export const LINKEDIN_AUTH_WORKER_URL = "https://recap-linkedin-auth.anshukumar2932.workers.dev";

// openid + profile identify the member (needed for the post's author); w_member_social is the
// "Share on LinkedIn" permission that lets Recap create posts for that member.
export const LINKEDIN_SCOPE = "openid profile w_member_social";

// LinkedIn versions its REST APIs by month (YYYYMM) and sunsets old ones after about a year.
// If posting fails with "NONEXISTENT_VERSION" / 426, bump this to a currently listed version.
export const LINKEDIN_API_VERSION = "202605";

export const LINKEDIN_API = "https://api.linkedin.com";
