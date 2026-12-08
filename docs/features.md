# Recap Features

## GitHub Solution Sync

When an accepted LeetCode submission is made, Recap commits it to your chosen repository. Each commit includes:

- Your solution code (follows the language of your submission)
- Problem README with statement, difficulty, and link
- Topic-indexed main README (Array, Hash Table, etc.)
- stats.json with solved problem counts

Commits are written in a single GitHub request and include performance metrics in the message: "Time: 3 ms (90.5%), Space: 17 MB (50%) - Recap".

Safe by design: only recent submissions are committed, so opening old code never overwrites your current work.

## LeetCode Daily Challenge

Recap fetches today's Daily Challenge and shows the title, a direct link, the difficulty (Easy, Medium, or Hard), and topic tags such as arrays, graphs, or dynamic programming.

![Recap popup with the LeetCode Daily Challenge not yet completed](../assets/recap-popup-daily-challenge.png)

## Completion status

Recap reads your LeetCode user status and shows whether the Daily Challenge is completed, so you can answer "Did I solve today's LeetCode problem?" in one click.

![Recap popup showing a completed LeetCode Daily Challenge](../assets/recap-daily-challenge-completed.png)

## Reminders with retries

1. Recap checks LeetCode at your chosen time in your local timezone.
2. If the challenge is incomplete, it retries every 15, 30, 60, or 120 minutes.
3. When you complete it, the retry loop stops.
4. The next check is scheduled for the following day.

Every check makes a fresh request to LeetCode, and reminder state survives Manifest V3 service-worker restarts.

![Chrome notification from Recap reminding the user to solve the LeetCode Daily Challenge](../assets/recap-reminder-notification.png)

## LeetCode streak counter

Your current streak appears in the popup navbar, along with whether today is completed and how many days were skipped.

![Recap popup navbar showing the current LeetCode streak](../assets/recap-streak-counter.png)

## Codeforces streak tracking

Enable Codeforces in Settings and enter your handle. The popup then shows your handle, your current solving streak, and whether you have an accepted submission today. Codeforces reminders use their own background alarm, independent from LeetCode.

![Recap popup showing a Codeforces handle and solving streak](../assets/recap-codeforces-streak.png)

## Settings Dashboard

Full settings dashboard with sections for General, Integrations, Appearance and About.

- General: daily reminder time, retry interval, notifications.
- Integrations: GitHub connection (create or link repository), Codeforces handle.
- Appearance: choose theme (Warm Ivory light, Deep Charcoal dark, or System).
- About: version, links to privacy and terms.

All changes save automatically with confirmation. No Save button needed.

## Themes

Two carefully designed color schemes: Warm Ivory (light) and Deep Charcoal (dark), plus System to follow your OS preference. Bundled fonts (Inter and JetBrains Mono) load from the browser, not the internet.

## Sign-in and GitHub Authentication

Recap shows your LeetCode username with a profile link. GitHub sign-in uses a secure short code that Recap copies for you. If authentication fails, a clear error message offers Sign in again without losing your repository or statistics.

Related: [architecture](architecture.md), [permissions](permissions.md), [FAQ](faq.md).
