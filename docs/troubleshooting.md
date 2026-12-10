# Troubleshooting Recap v1.0.0

## General Issues

### The Daily Challenge is not loading
1. Sign in to leetcode.com in the same Chrome profile.
2. Wait 10 seconds for the popup to fetch fresh data.
3. Check that you are connected to the internet.
4. If still not loading, reload Recap from `chrome://extensions`.

### My username or streak is not showing
1. Make sure your LeetCode session is active (visit leetcode.com).
2. Close and reopen the Recap popup.
3. Check that your LeetCode account is public or at least visible to logged-in users.

### Reminders are not appearing
1. Check Settings > General: ensure "Daily reminders" is ON.
2. Check Settings > General: allow Chrome notifications in your OS settings.
3. Verify the background service worker is running: go to `chrome://extensions`, find Recap, click Details, scroll to "Service workers" and verify it shows "Active".
4. Check that your reminder time is set correctly and not in the past today.

### Reminders stopped working after a LeetCode error
Recap counts HTTP errors and invalid responses as failed checks. The reminder will retry after the configured interval (15-120 minutes). If the issue persists, check your LeetCode account status or reload the extension.

## Streak & Statistics Issues

### My LeetCode streak is showing 0
1. Sign in to LeetCode to activate your session.
2. Close and reopen the Recap popup to refresh.
3. Try visiting leetcode.com directly to confirm your streak is real.
4. If Recap still shows 0, reload from `chrome://extensions`.

### Codeforces streak is wrong or missing
1. Enable Codeforces in Settings > Integrations.
2. Enter your Codeforces handle exactly as it appears on codeforces.com (case-sensitive).
3. Click Save and wait 10 seconds for the first check.
4. If still not showing, check that your Codeforces account has public submissions.

### Statistics are not updating after solving a problem
1. Solve a problem on LeetCode and confirm it shows "Accepted".
2. Wait 5-10 seconds for Recap to detect the submission.
3. Check Settings > Integrations > GitHub: ensure "Automatic commits" is enabled.
4. If automatic commit fails, see "GitHub Sync Issues" section below.

## GitHub Integration Issues

### GitHub authentication failed: "Invalid request"
1. Ensure you are using the latest version of Recap (v1.0.0 or later).
2. Clear your browser cache: Chrome Settings > Privacy > Clear browsing data.
3. Try the GitHub sign-in process again: Settings > Integrations > GitHub > Connect with a code.
4. If error persists, your GitHub session may have expired. Sign out of GitHub, sign back in, and retry.

### GitHub token was revoked or expired
1. Go to Settings > Integrations > GitHub.
2. Click "Sign in again" and complete the authorization flow.
3. Your existing repository and statistics will be preserved.
4. Solve a problem to test: a new commit should appear in your repository.

### Solution not syncing to GitHub (commit not created)
1. Verify GitHub is connected: Settings > Integrations > GitHub should show your username and repository.
2. Check that "Automatic commits" is enabled in Settings > Integrations > GitHub.
3. Confirm you have permission to write to the target repository (you should, it's your repo or one you own).
4. Try manually syncing: in the popup, click "Sync this submission" button if visible.
5. Check GitHub repository: go to your repo on GitHub and verify the latest commit is from Recap.

### "Repository not found" error
1. Ensure your repository name and owner are correct in Settings > Integrations > GitHub.
2. If using an existing repository, verify it exists and you have push access.
3. If creating a new private repo, ensure your GitHub account allows unlimited private repositories (free accounts do).
4. Try disconnecting and reconnecting GitHub.

### Commit message shows wrong performance metrics
Solution performance metrics (Time, Space percentiles) come directly from LeetCode. If they show as unavailable or wrong:
1. Verify LeetCode accepted your solution with metrics shown.
2. Wait 10 seconds and re-solve or check the submission details on LeetCode directly.
3. Try submitting the solution again.

## Appearance & Theme Issues

### Theme not switching to Dark / Light mode
1. Go to Settings > Appearance.
2. Select "Deep Charcoal" (dark) or "Warm Ivory" (light), or "System".
3. Close all Recap popups and open the extension again.
4. If still not changing, reload from `chrome://extensions`.

### Text is hard to read in my chosen theme
1. Check your OS theme settings: Windows/Mac/Linux system theme.
2. Try switching to the opposite theme (if using System, try Warm Ivory or Deep Charcoal explicitly).
3. Increase Chrome's zoom level: Ctrl/Cmd + Plus.

## Permission & Security Issues

### "Recap is asking for permission to..." prompt
1. Chrome is asking permission for new features (usually after updating to v1.0.0).
2. Click "Allow" to enable GitHub sync and other new features.
3. If you deny, some features (GitHub sync, notifications) may not work. You can change this in Chrome Settings > Privacy > Site Settings.

### Does Recap access my GitHub private repositories?
1. Yes, only if you explicitly authorize it and choose a private repository.
2. No GitHub data is sent to Recap servers (Recap has no servers).
3. Your GitHub token is stored only in your browser's extension storage.
4. You can revoke access anytime: Settings > Integrations > GitHub > Disconnect, or at github.com/settings/applications.

## Installation & Loading Issues

### "Failed to load manifest" error
1. Ensure you unzipped the Recap release correctly: there should be a `dist/` folder.
2. In `chrome://extensions`, click "Load unpacked" and select the `dist/` folder (not the parent folder).
3. If error persists, re-download the latest Recap release.

### "Manifest version 3 not supported" error
Your Chrome version is too old (Recap requires Manifest V3). Update Chrome to the latest version.

### Extension loads but popup is blank
1. Reload the extension from `chrome://extensions`.
2. Open DevTools for the popup: right-click the Recap icon > Inspect popup.
3. Check the Console tab for red error messages.
4. If still blank, run `npm run build` and reload from source (or re-download the latest release).

## Performance & System Issues

### Recap is using too much battery / CPU
1. Recap should use minimal resources: alarms check every 15-120 minutes only when needed.
2. If high usage, check that your computer is not about to sleep (Chrome pauses extensions during sleep).
3. Try reducing the reminder retry interval: Settings > General > Retry interval.
4. Reload the extension: `chrome://extensions` > Recap > reload icon.

### Browser is crashing or freezing when Recap is active
1. This is rare. Try restarting Chrome completely.
2. Disable Recap temporarily: `chrome://extensions` > toggle Recap OFF.
3. If crash stops, there may be a compatibility issue. Report it on [GitHub Issues](https://github.com/anshukumar2932/Recap/issues).

## Development / Build Issues

### `npm run build` fails with "size exceeded"
Recap must stay under 1 MB. The build will fail if it exceeds this. If you've added new dependencies:
1. Check if they are essential or can be replaced with smaller alternatives.
2. Run `npm run build -- --analyze` to see which files are largest.
3. Consider code-splitting or lazy-loading.

### Tests are failing
1. Run `npm test -- --verbose` to see detailed error messages.
2. Check that your Node.js version matches `package.json` requirements.
3. Ensure all dependencies are installed: `npm install`.

## Still Stuck?

1. Check this troubleshooting guide again for similar issues.
2. Search [GitHub Issues](https://github.com/anshukumar2932/Recap/issues) for your problem.
3. Open a new issue with:
   - Your Chrome version
   - Recap version
   - Steps to reproduce
   - Screenshot or error message from DevTools console
4. Contact support or visit the [FAQ](faq.md).

---

## Personalized Help & Support

If the troubleshooting guide and GitHub Issues don't solve your problem, or if you have personalized questions about using Recap, reach out directly to Anshu Kumar:

**Email:** [anshukumar2932@gmail.com](mailto:anshukumar2932@gmail.com)

**LinkedIn:** [linkedin.com/in/anshu-kumar-sde/](https://www.linkedin.com/in/anshu-kumar-sde/)

**GitHub:** [@anshukumar2932](https://github.com/anshukumar2932)

**What to include in your message:**
- Your Chrome version
- Recap version (from Settings > About)
- Detailed description of your issue
- Steps to reproduce
- Screenshots if applicable

**Response time:** Typically 24-48 hours. Anshu reviews every message personally and loves hearing how you use Recap!

**Note:** For bug reports and feature requests that benefit the whole community, please use [GitHub Issues](https://github.com/anshukumar2932/Recap/issues) instead. For one-on-one guidance or account-specific issues, email or LinkedIn works best.
