# Recap v1.0.0 — GitHub Sync

Recap can now commit your accepted LeetCode solutions to a GitHub repository you own, in the style of [LeetHub v2](https://github.com/arunbhardwaj/LeetHub-2.0) (see `THIRD_PARTY_NOTICES.md`).

## What's New

- **GitHub sync**: sign in once, create a private repository or link an existing one, and every accepted solution is committed automatically: the code, a README for the problem, a topic index in the repository README, and a `stats.json` with your solved counts.
- **Fast, one commit per solve**: Recap starts watching the verdict the moment you press Submit and writes everything in a single commit (two GitHub requests), instead of a commit per file. Unchanged files are never committed again.
- **Automatic commits switch** in Settings, on by default. Turn it off any time; there is also a "Sync this submission" button in the popup.
- **Sign in with GitHub**: one click through GitHub's authorize page (needs the small sign-in worker in `worker/`, see `worker/README.md`), or sign in with a short code that Recap copies to your clipboard for you.
- **Redesigned Settings page** using the same look as the Recap website: sections for General, LeetCode, Codeforces and GitHub, light and dark themes, icons instead of emoji, and changes saved automatically with a confirmation.
- **Independent LeetCode switch**: turn LeetCode reminders off without touching Codeforces or GitHub.
- **Popup** shows your GitHub repository, solved counts and last commit, and opens instantly from prefetched data.
- **Website**: new Terms of Use and Privacy Policy pages.
- Optional support link (Buy Me a Coffee) in Settings and the website footer.

- **LinkedIn auto-posting (optional, off by default)**: sign in with LinkedIn's official OAuth, switch it on in Settings, and each Accepted submission is posted to your profile through the Posts API (once per problem per day). Editable template with a live preview, choice of Connections or Public, and a link to your solutions only when the GitHub repository is public. Posts go straight from your browser to LinkedIn; the small sign-in worker only exchanges the login code (`worker/linkedin-oauth-worker.js`). Temporary failures are retried automatically without duplicating the post.

## Fixes

- LeetCode requests now send the session cookie and CSRF token correctly, so the Daily Challenge reminder and popup work again.
- Reminders follow your schedule until the challenge is done, then sleep until the next daily check.

## Upgrade Notes

- New permissions: `webNavigation`, `webRequest`, `identity`, `clipboardWrite`, plus access to github.com, api.github.com and `*.workers.dev`.
- Your existing reminder, retry and Codeforces settings are kept.
- To enable GitHub sync from source, put your GitHub OAuth App client ID in `src/github/config.js` and rebuild.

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
