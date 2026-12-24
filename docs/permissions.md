# Recap Chrome Extension Permissions Explained

Recap requests only what its features need. Keep this table in sync with `public/manifest.json` before each release.

| Permission | Why Recap needs it |
| --- | --- |
| `cookies`, `https://leetcode.com/*` | Read your LeetCode session to fetch challenge status, username and streak. Recap only ever reads LeetCode cookies |
| `https://codeforces.com/api/*` | Fetch public submissions to track your Codeforces streak |
| `https://github.com/login/*` | GitHub's sign-in code flow (the only GitHub pages Recap contacts directly) |
| `https://api.github.com/*` | Write solution commits to your chosen repository |
| `https://api.linkedin.com/*` | Create the LinkedIn post and read your name when you turn on optional LinkedIn auto-posting |
| `https://www.linkedin.com/dms-uploads/*` | Upload the optional screenshot attached to a LinkedIn post |
| `https://recap-linkedin-auth.anshukumar2932.workers.dev/*` | Recap's secure LinkedIn authentication service (handles OAuth 2.0 sign-in without exposing client secrets to your browser) |
| `storage` | Save your settings, GitHub token, LinkedIn access tokens, repository choice and cached results locally in your browser |
| `alarms` | Schedule the daily check and retry reminders |
| `notifications` | Show reminder notifications |
| `webNavigation`, `webRequest` | Detect when you submit a solution on LeetCode so it can be committed right away |
| `clipboardWrite` | Copy the GitHub sign-in code for you |
| `<all_urls>` (optional) | Requested only when you turn on screenshots, so automatic posts can capture the LeetCode tab |
| `activeTab` | Take the optional screenshot of the LeetCode tab for a LinkedIn post |

Recap does **not** request `identity`, access to all of `github.com` or `linkedin.com`, or access to every `workers.dev` site. `tests/manifest.test.mjs` fails if a broader permission is added by accident.

## LinkedIn Permission Notes

- **No developer app required:** You connect directly to LinkedIn using OAuth 2.0. No need to create a LinkedIn developer application yourself.
- **Secure authentication:** Your LinkedIn password is never stored. Recap receives temporary access tokens that expire after a few hours.
- **Token management:** LinkedIn credentials are managed securely through Cloudflare Workers. You can revoke access anytime from your LinkedIn account settings.

All settings, tokens and cached data are stored only in your browser. Nothing is sent to Recap servers.

See [privacy](privacy.md) for how data is handled.
