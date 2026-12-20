# Recap Chrome Extension Permissions Explained

Recap requests only what its features need. Keep this table in sync with `public/manifest.json` before each release.

| Permission | Why Recap needs it |
| --- | --- |
| `cookies`, `https://leetcode.com/*` | Read your LeetCode session to fetch challenge status, username and streak |
| `https://codeforces.com/*` | Fetch public submissions to track your Codeforces streak |
| `https://github.com/*`, `https://api.github.com/*` | Sign in and write solution commits to your chosen repository |
| `https://api.linkedin.com/*` | Create the LinkedIn post and read your name when you turn on optional LinkedIn auto-posting |
| `storage` | Save your settings, GitHub token, repository choice and cached results locally in your browser |
| `alarms` | Schedule the daily check and retry reminders |
| `notifications` | Show reminder notifications |
| `webNavigation`, `webRequest` | Detect when you submit a solution on LeetCode so it can be committed right away |
| `identity` | Open GitHub's and LinkedIn's sign-in windows (only for the optional one-click sign-in flows) |
| `clipboardWrite` | Copy the GitHub sign-in code for you |
| `https://*.workers.dev/*` | Reach the optional sign-in services for one-click GitHub and LinkedIn authentication |

All settings, tokens and cached data are stored only in your browser. Nothing is sent to Recap servers.

See [privacy](privacy.md) for how data is handled.
