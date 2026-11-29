# Recap v0.5.1 — Copy Code

- The GitHub login code is copied to your clipboard automatically when the GitHub tab opens, and Settings has a **Copy code** button, so you only paste it.

---

# Recap v0.5.0 — One-Click GitHub Sign-In, Faster Commits

## What's New

- **Sign in with GitHub in one click**: GitHub's authorize page opens in a window, you press Authorize, and it closes by itself. No code to type. It uses a small free Cloudflare Worker that holds the OAuth client secret (see `worker/README.md`); "Use a code instead" remains as a fallback and works without the worker.
- **Commits start the moment you press Submit**: Recap now watches LeetCode's verdict polling instead of waiting for the page to change, and commits as soon as the verdict is Accepted.
- **Connect prompt**: if you solve a problem before connecting GitHub, Recap offers (at most once a day) to open Settings and connect.
- The extension ID is now pinned with a manifest `key`, so the login redirect URL stays the same wherever you load the build from.

---

# Recap v0.4.0 — LinkedIn Drafts

## What's New

- **LinkedIn draft after every accepted solution**: a ready-to-post summary (result, runtime/memory, topics, link to your GitHub solution) plus a generated share image of the problem and your code.
- **Attempt counting**: Recap remembers wrong answers, timeouts and runtime errors you submit on a problem and says how many attempts it took ("Before it passed: 2× Wrong Answer").
- **Review and edit in the popup**, then post: copy the text and open LinkedIn, or post straight from Recap.
- **Optional direct posting** through LinkedIn's official Posts API using your own LinkedIn app (Settings → LinkedIn posts). Auto-post without review is available but off by default.

## Notes

- Post text is escaped for LinkedIn's "little text" format; unescaped parentheses would otherwise cut a post short.
- LinkedIn logins last about 60 days; Recap asks you to reconnect when it expires.

---

# Recap v0.3.0 — GitHub Sync

Recap can now commit your accepted LeetCode solutions to a GitHub repository, in the style of [LeetHub v2](https://github.com/arunbhardwaj/LeetHub-2.0) (see `THIRD_PARTY_NOTICES.md`).

## What's New

- **Connect GitHub** from Settings using GitHub's device flow: no client secret ships in the extension.
- **Create a private repo or link an existing one**; solutions land in `NNNN-problem-name/` with the code, a README of the problem, and a topic index in the repo's root README.
- **Auto-commit** when you submit an Accepted solution (toggle in Settings), with runtime and memory percentiles in the commit message. Unchanged code never makes an empty commit.
- **Solved stats** (easy / medium / hard) in the popup, also stored in `stats.json` in your repo so reinstalling doesn't lose them.
- **"Sync this submission"** button in the popup for any submission page you have open.

## Fixes

- LeetCode requests now send the session cookie and CSRF token correctly, so the daily-challenge reminder and popup work again.
- Reminders poll on your configured schedule until the challenge is done, then sleep until the next daily check; the popup shows prefetched data instantly.

## Setup

Create a GitHub OAuth App with **Enable Device Flow** ticked, put its client ID in `src/github/config.js`, then `npm run build`.

---

# Recap v0.2.1 — Settings & Multi-Platform Streaks

Recap v0.2.1 expands the extension from a simple LeetCode Daily Challenge reminder into a more configurable coding consistency tool.

## What's New

### Settings Page

A dedicated settings page is now available from the Recap popup.

Users can configure:

- Enable or disable daily reminders.
- Choose the first daily check time in their local timezone.
- Choose the retry interval when the LeetCode Daily Challenge is incomplete: 15, 30, 60, or 120 minutes.
- Enable or disable Chrome notifications.
- Enable Codeforces streak tracking.
- Configure a Codeforces handle.

### Codeforces Integration

Recap now supports Codeforces daily solving streak tracking.

The popup displays the configured Codeforces handle, current solving streak, and whether a problem has been solved today. Recap can also remind users when no accepted submission has been recorded for the day.

Codeforces uses an independent background alarm from the LeetCode reminder system.

### Improved Reminder Scheduling

For LeetCode:

1. Recap performs the daily check at the configured time.
2. If today's challenge is incomplete, Recap retries using the configured interval.
3. Once the challenge is completed, the retry loop stops.
4. The next daily check is scheduled for the following day.
5. Each check performs a fresh request to LeetCode.

### Reliability Improvements

- Settings changes rebuild the relevant reminder schedules.
- Alarm scheduling is serialized to avoid concurrent rescheduling operations.
- Reminder state is preserved across Manifest V3 service-worker restarts.
- LeetCode failure counts are persisted across service-worker restarts.
- Successful LeetCode checks clear previous reminder-error notifications.
- Disabling reminders clears the corresponding alarms and notifications.
- HTTP errors and invalid LeetCode API responses are handled as failed checks.

## Technical Details

Recap continues to use:

- React
- Chrome Extensions Manifest V3
- Chrome Alarms API
- Chrome Notifications API
- Chrome Storage API
- LeetCode GraphQL API
- Codeforces API

## Installation

### Option A — Download the release

1. Download `Recap-v0.2.1.zip` from the GitHub release assets.
2. Unzip the file to a folder.
3. Open `chrome://extensions`.
4. Enable **Developer mode**.
5. Click **Load unpacked**.
6. Select the unzipped extension folder.

### Option B — Build from source

```bash
npm install
npm run build
```

Then open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the generated `dist/` directory.

## Upgrade Notes

This is a pre-1.0 feature release.

Existing Recap users should review the new Settings page after upgrading and configure their preferred reminder time, retry interval, notification preference, and optional Codeforces integration.

## Previous Releases

- `v0.1.0` — Initial LeetCode Daily Challenge extension.
- `v0.1.1` — Fixed Daily Challenge reminder scheduling and retry behavior.
- `v0.2.1` — Added configurable settings, improved scheduling, and Codeforces integration.
