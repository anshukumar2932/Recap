# Recap FAQ: LeetCode Daily Challenge Chrome Extension

## What is Recap?
A free Chrome extension that commits your accepted LeetCode solutions to GitHub, reminds you to solve the Daily Challenge, and tracks your LeetCode and Codeforces streaks.

## Does Recap send my code to Recap servers?
No. Solutions are committed directly to your GitHub repository. Recap has no servers.

## Can I use an existing GitHub repository?
Yes. In Settings / Integrations / GitHub, choose Link existing and select any repository you have access to.

## What if I don't want automatic commits?
You can turn off automatic commits in Settings / Integrations / GitHub. A "Sync this submission" button remains in the popup for manual commits.

## What if GitHub authentication fails?
Recap shows a clear error and offers "Sign in again". Your repository choice and statistics are kept.

## Why does Recap need 'repo' permission?
GitHub requires repo permission to access private repositories. Recap writes only to the repository you select.

## Does Recap send LeetCode reminders?
Yes. It checks at your chosen time and retries every 15, 30, 60, or 120 minutes until you finish.

## Can Recap show whether I solved today's LeetCode problem?
Yes. It reads your LeetCode user status and displays completion.

## Does Recap show my LeetCode streak?
Yes, in the popup navbar.

## Does Recap track Codeforces?
Yes. Enable Codeforces in Settings and add your handle to see your solving streak.

## Do I need a LeetCode account?
Yes. You must be signed in to leetcode.com for status, username, and streak.

## Is Recap free and open source?
Yes, under the MIT license.

## Is it safe?
Recap uses your LeetCode session cookie only to request your own data from LeetCode. GitHub tokens are stored only in your browser. See [privacy](privacy.md) and [permissions](permissions.md).

## Which browsers work?
Google Chrome and Chromium browsers with Manifest V3 support.

## How large is the extension?
About 556 KB. It runs entirely in your browser with no analytics or tracking.
