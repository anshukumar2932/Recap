# Recap v1.1.0 FAQ

## What is Recap?

Recap is a free, open-source Chrome extension that:
- Automatically commits your accepted LeetCode solutions to your GitHub repository
- Reminds you to solve the LeetCode Daily Challenge every day
- Tracks your LeetCode and Codeforces streaks side-by-side
- Generates organized GitHub repositories with problem READMEs and topic indexes
- Runs entirely in your browser with zero tracking or analytics

## GitHub Integration

### Does Recap send my code to Recap servers?

No. Solutions are committed directly from your browser to your GitHub repository. Recap's release build has no servers of its own, no backend and no analytics. Your code never leaves your computer except to go to GitHub's official API.

### Can I use an existing GitHub repository?

Yes. In Settings > Integrations > GitHub, choose "Link existing" and select any repository you have write access to. You can also create a new private repository if you prefer.

### What if I don't want automatic commits?

You can turn off automatic commits in Settings > Integrations > GitHub. The toggle will disable automatic syncing. A "Sync this submission" button remains in the popup for manual commits whenever you want.

### What if GitHub authentication fails or my token expires?

Recap shows a clear error message. Click "Sign in again" to re-authorize. Your existing repository choice and all your statistics (solved counts) are preserved.

### Why does Recap need 'repo' permission?

By default Recap asks GitHub only for the `public_repo` scope, which cannot touch private repositories. If your solutions repository is private, you can choose "Public and private repositories" when signing in. GitHub then grants its `repo` scope, which covers every private repository on the account (GitHub has no per-repository option for OAuth apps). Recap only reads and writes the repository you explicitly select. You can revoke access at any time at github.com/settings/applications.

### How does Recap sync solutions so fast?

Recap uses just 2 GitHub API calls per commit:
1. Read the repository tree state (GraphQL)
2. Write all files in a single commit (create blob/tree/commit)

Traditional tools make 1 API call per file, which is much slower for large solutions.

### Does Recap retry if GitHub rejects the commit?

Yes. If someone pushes to your repository at the exact same moment Recap tries to commit, Recap detects the conflict and automatically retries on top of the new commit.

## Streak Tracking

### Does Recap send LeetCode reminders?

Yes. Recap checks your LeetCode account at the time you choose (shown in your local timezone). If the Daily Challenge is not solved, it retries every 15, 30, 60, or 120 minutes (you choose) until you finish.

### Can Recap show whether I solved today's LeetCode problem?

Yes. The popup shows green when today's challenge is solved, red when not. It also shows the problem title, difficulty, and topic tags.

### Does Recap show my LeetCode streak?

Yes. Your current streak appears in the popup navbar, along with the number of consecutive days completed and days skipped.

### Does Recap track Codeforces?

Yes. Enable Codeforces in Settings > Integrations and enter your Codeforces handle. Recap tracks your solving streak independently with its own reminder alarm.

### Can I track both LeetCode and Codeforces streaks at the same time?

Yes. Both streaks appear in the popup. You can enable/disable LeetCode and Codeforces reminders independently, so you're never forced to track both.

## Reminders & Notifications

### How do I set my reminder time?

Go to Settings > General and choose your first check time. It's shown in your local timezone but stored as UTC for consistency. If you choose 9:00 AM, Recap checks at 9:00 AM every day.

### What happens if I sleep or shut down my computer?

Reminders are scheduled using Chrome alarms, which resume when Chrome opens again. If you sleep through your reminder, the next check will happen after the retry interval when you open Chrome again.

### Can I customize the retry interval?

Yes. In Settings > General, choose 15, 30, 60, or 120 minutes between retry reminders if the Daily Challenge is not yet solved.

### Can I turn off notifications?

Yes. In Settings > General, toggle "Chrome notifications" on or off. Recap will still track the Daily Challenge, but you won't get pop-up notifications.

### Can I disable LeetCode or Codeforces independently?

Yes. Each has its own switch in Settings > Integrations. Turn LeetCode on and Codeforces off (or vice versa) if you prefer.

## Themes & Appearance

### What themes does Recap support?

Recap includes three theme options:
- **Warm Ivory (Light):** Clean, readable light theme
- **Deep Charcoal (Dark):** Easy on the eyes dark theme
- **System:** Automatically follow your Windows/Mac/Linux system theme preference

### Do themes apply instantly?

Yes. When you change the theme in Settings > Appearance, it applies immediately to the popup, settings dashboard, and all animations.

## Privacy & Security

### Is Recap free?

Yes, completely free. Recap is open-source under the MIT license. Currently there are no paid features, no ads and no in-app purchases.

### Is it safe to give Recap my GitHub token?

Yes, with the usual care. You sign in on GitHub's own page, and the access token GitHub issues is stored only in your browser's extension storage on your computer. Chrome keeps it locally and does not sync it, but it is not encrypted, so keep your computer and browser profile secure. The token is sent only to GitHub's API (api.github.com). You can disconnect in Settings or revoke it at github.com/settings/applications.

### Does Recap track my activity?

No. Recap has zero analytics, zero tracking, zero ads. It only reads data from LeetCode, Codeforces, and GitHub to show you your streaks and sync your solutions.

### Which browsers work?

Google Chrome and Chromium-based browsers with Manifest V3 support (Edge, Arc, Brave, Vivaldi, etc.). Recap does not work on Firefox or Safari because they don't support Manifest V3 yet.

### How large is the extension?

About 556 KB. It's one of the lightest LeetCode productivity extensions available. Recap bundles all fonts (Inter and JetBrains Mono) locally so nothing is loaded from the internet.

## Installation & Setup

### Do I need a LeetCode account?

Yes. You must be signed in to leetcode.com in your Chrome profile for Recap to read your Daily Challenge status and streak.

### Can I use Recap on multiple computers?

Yes. Install Recap on each computer separately. Each installation stores its own settings and data locally in that browser's extension storage. GitHub syncing will work from any computer where you've authorized Recap.

### What if I uninstall Recap?

All your Recap data (settings, cached streaks) is deleted from your browser. Your GitHub repository and solutions remain on GitHub. If you reinstall Recap later, your GitHub solutions will still be there.

### Why should I connect GitHub if I don't want automatic commits?

You don't have to. GitHub integration is completely optional. Recap works perfectly fine for reminders and streak tracking without GitHub. Connect only if you want to automatically backup your solutions.

## Comparison to Other Tools

### Is Recap a LeetHub alternative?

Yes. Recap is a modern LeetHub alternative that works reliably in 2026. Recap syncs faster (2 API calls instead of one per file), supports both LeetCode and Codeforces streaks, includes polished dark/light themes, and respects your privacy with zero servers or tracking.

### How is Recap different from other LeetCode automation tools?

- **Faster:** 2 GitHub API calls per commit instead of multiple
- **Smaller:** 556 KB vs. larger extensions with extra bloat
- **Safer:** 100% open-source, no telemetry, no servers
- **Better UX:** Warm Ivory / Deep Charcoal themes, full settings dashboard
- **Independent streaks:** Track LeetCode and Codeforces separately
- **Actively maintained:** Regular updates for Manifest V3 and API changes

## Troubleshooting

### My daily challenge is not loading

1. Sign in to leetcode.com in your Chrome profile
2. Wait 10 seconds for Recap to fetch data
3. Check your internet connection
4. Reload the extension: `chrome://extensions` > find Recap > click reload icon

### My streak is showing 0

1. Visit leetcode.com directly to confirm your real streak
2. Close and reopen the Recap popup to refresh
3. If still 0, reload the extension

### GitHub commit is not appearing

1. Verify GitHub is connected: Settings > Integrations > GitHub (should show your username)
2. Ensure "Automatic commits" is enabled in Settings > Integrations > GitHub
3. Confirm you have write access to the target repository
4. Try manually syncing: in the popup, click "Sync this submission" if available

### I cannot install Recap (error loading manifest)

1. Ensure you unzipped the release correctly (there should be a `dist/` folder)
2. In `chrome://extensions`, click "Load unpacked" and select the `dist/` folder (not the parent)
3. Update Chrome to the latest version (Manifest V3 requires recent Chrome)

## Need More Help?

- Read the full documentation: [Features](features.md), [Architecture](architecture.md), [Troubleshooting](troubleshooting.md)
- Check [Privacy Policy](privacy.md) and [Permissions](permissions.md) for detailed information
- Report issues on [GitHub Issues](https://github.com/anshukumar2932/Recap/issues)
- See the [Installation Guide](installation.md) for detailed setup steps

## Personalized Support

If you need one-on-one guidance or have account-specific questions:

**Email:** [anshukumar2932@gmail.com](mailto:anshukumar2932@gmail.com)
**LinkedIn:** [linkedin.com/in/anshu-kumar-sde/](https://www.linkedin.com/in/anshu-kumar-sde/)

Anshu responds typically within 24-48 hours and loves hearing how you use Recap!
