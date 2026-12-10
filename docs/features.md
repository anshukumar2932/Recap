# Recap v1.0.0 Features

## GitHub Solution Sync

Recap v1.0.0 automatically commits your accepted LeetCode solutions to your GitHub repository. Every commit includes:

- **Your solution code** in the language you submitted (Python, Java, C++, JavaScript, etc.)
- **Problem README** with difficulty level, topic tags, problem statement link, and your performance metrics
- **Main README** with a topic index (Arrays, Hash Tables, Linked Lists, etc.) linking to each solved problem
- **stats.json** with your solved problem counts (Easy, Medium, Hard) and total submissions

Commits use the performance metrics from LeetCode: "Time: 123 ms (95.5%), Space: 45 MB (87%) - Recap".

**Safe by design:** Recap only commits solutions submitted in the last few minutes. Opening an old submission never overwrites your current code.

**Fast:** Recap reads the repository state and writes everything in just 2 GitHub API calls instead of one per file. If someone pushes to your repository at the same moment, Recap automatically retries on top of the new commit.

**Customizable:** You can disable automatic commits in Settings > Integrations > GitHub. A "Sync this submission" button remains in the popup for manual syncing.

**Statistics:** Solved counts are saved as stats.json in your repository, so reinstalling the extension does not lose your progress.

## LeetCode Daily Challenge

Recap fetches today's LeetCode Daily Challenge and displays:
- Problem title and direct link
- Difficulty level (Easy, Medium, Hard)
- Topic tags (Arrays, Strings, Dynamic Programming, etc.)
- Your completion status (green if solved, red if not)
- Time until the next check (countdown)

## Completion Status & Streaks

**Green or Red Status:** Recap reads your LeetCode account and shows green when today's challenge is completed, red when not.

**LeetCode Streak:** Your current streak appears in the popup navbar, along with consecutive days completed and days skipped.

**Codeforces Streak:** Add your Codeforces handle in Settings and Recap tracks your solving streak independently. Codeforces reminders work on a separate schedule from LeetCode.

## Smart Daily Reminders

Recap checks LeetCode at the time you choose (shown in your local timezone, stored as UTC for consistency). If the Daily Challenge is incomplete:
- Reminder 1: at your chosen time
- Reminder 2: 15 minutes later (if still not solved)
- Reminder 3: 30 minutes later
- Reminder 4: 1 hour later
- Reminder 5: 2 hours later

You can customize the retry interval: 15, 30, 60, or 120 minutes. Once the challenge is solved, retries stop for the day. The next check is scheduled for tomorrow.

**Independent switches:** Turn LeetCode reminders on/off separately from Codeforces reminders, notifications, and other features.

## Settings Dashboard

Full settings dashboard with sections for:

**General:**
- Daily reminder time (shown in your timezone)
- Retry interval (15, 30, 60, or 120 minutes)
- Chrome notifications on/off
- Master "Daily reminders" switch

**Integrations:**
- GitHub authentication (one-click OAuth)
- Repository name and owner (create new or link existing)
- Automatic commits on/off
- Codeforces handle

**Appearance:**
- Theme: Warm Ivory (light), Deep Charcoal (dark), or System
- Themes apply instantly everywhere

**About:**
- Recap version
- Links to Privacy Policy and Terms of Use

All changes save automatically with a small confirmation. No Save button needed.

## New Themes

**Warm Ivory (Light):** Clean, readable light theme with a warm color palette.
**Deep Charcoal (Dark):** Easy on the eyes dark theme with high contrast.
**System:** Automatically follows your OS theme preference (Windows/Mac/Linux).

Themes apply instantly to the popup, settings, and all animations.

## GitHub Authentication

Connect your GitHub account with one-click device code authentication:
1. Click "Connect with a code" in Settings > Integrations > GitHub
2. The sign-in code is copied to your clipboard automatically
3. A GitHub authorization window opens
4. Paste the code and authorize Recap
5. Back in Settings, choose to create a private repository or link an existing one

**If authentication fails:** A clear error message appears, and you can click "Sign in again" without losing your repository or statistics.

## Reliability Improvements

- **LeetCode requests** now send your session cookie and CSRF token the way LeetCode expects, fixing daily reminder and popup status issues
- **Alarm scheduling** is serialized and survives Manifest V3 service-worker restarts
- **LeetCode failure counts** are persisted across service-worker restarts
- **GitHub rejections** (revoked or expired tokens) are reported clearly and can be fixed with "Sign in again"
- **Disabling reminders** clears related alarms and notifications

## Privacy & Security

- **556 KB total:** One of the lightest LeetCode productivity extensions available
- **No servers:** All data stays in your browser's local storage
- **No analytics:** Zero tracking, zero ads, zero third-party scripts
- **Open source:** MIT license, full source code on GitHub
- **GitHub tokens** stored only in browser extension storage and sent only to GitHub's official API

## Small & Fast

- Build size checked on every release: Recap must stay under 1 MB
- Minimal dependencies: React, Webpack, and standard browser APIs
- Bundled fonts (Inter and JetBrains Mono) load from your browser, not the internet
- No external trackers or CDN dependencies

---

Related: [Architecture](architecture.md), [Permissions](permissions.md), [Privacy](privacy.md), [FAQ](faq.md).
