# Recap Privacy Policy

Recap runs entirely in your browser. No data is sent to Recap servers.

## What Recap accesses

LeetCode session cookie to read your username, challenge status and streak. Codeforces public data if tracking is enabled. GitHub authentication token and repository access when you connect GitHub.

## GitHub integration

When you connect GitHub, Recap stores your GitHub personal access token in your browser's local storage only. The token is used only to write solution commits to your chosen repository. The token is never sent anywhere except to GitHub's official API endpoints (api.github.com).

Your accepted solutions are committed with your performance metrics in the commit message. This data is sent only to GitHub.

## LinkedIn integration (optional, off by default)

If you connect LinkedIn and turn on automatic posting, Recap publishes a post to your LinkedIn profile after each Accepted LeetCode submission, using LinkedIn's official OAuth and Posts API. The post contains the problem number, title, difficulty, topics and language, plus a link to your GitHub repository only if that repository is public. Your code is never included. Posts are sent from your browser directly to LinkedIn (api.linkedin.com).

Signing in uses a small sign-in service that trades LinkedIn's one-time login code for an access token. It never receives your posts. The access token is stored in your browser's local storage, lasts about 60 days, and is removed when you press Disconnect. To revoke Recap's access completely, remove it under LinkedIn Settings / Data privacy / Permitted services.

## Data storage

All settings, tokens, authentication data and cached results are stored locally in your browser using Chrome's extension storage API. No analytics. No tracking. Nothing leaves your browser.

You can clear all stored data by uninstalling the extension or manually in Chrome Settings / Privacy / Clear browsing data.

## Permissions

See [permissions](permissions.md) for details on why each Chrome permission is needed.

The current policy is at https://anshukumar2932.github.io/Recap/privacy.html (last updated 2026-12-08).

See also the [terms of use](https://anshukumar2932.github.io/Recap/terms.html).
