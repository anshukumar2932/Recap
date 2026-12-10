# Recap v1.0.0 Architecture: GitHub Sync, Manifest V3, and Multi-Platform Streaks

Recap is a Manifest V3 Chrome extension built with React, Chrome APIs, Webpack, and Babel. It syncs LeetCode solutions to GitHub, tracks streaks across LeetCode and Codeforces, and delivers smart daily reminders.

## Core Components

**Popup (`src/popup.jsx`):** React interface displaying LeetCode Daily Challenge status, difficulty, topic tags, LeetCode streak, Codeforces streak (when enabled), GitHub sync status, and buttons to solve or manage repositories.

**Background service worker (`src/background.js`):** Schedules LeetCode and Codeforces checks with Chrome alarms. Shows notifications. Detects solution submissions via `webNavigation` API and triggers GitHub commits. Persists alarm state to survive service-worker restarts.

**GitHub Integration (`src/github.js`):** Handles OAuth device code flow. Reads repository tree state via GitHub GraphQL. Writes solutions as single commits using blob/tree/commit API. Implements retry logic for concurrent pushes. Stores token only in browser storage.

**Settings Dashboard (`src/settings.jsx`):** Full React dashboard for General (time, interval), Integrations (GitHub auth, Codeforces handle), Appearance (Warm Ivory / Deep Charcoal themes), and About sections.

**Manifest (`public/manifest.json`):** Declares permissions, popup, service worker, icons, content scripts, and host patterns for LeetCode, Codeforces, GitHub.

## LeetCode & Codeforces Integration

| Data Source | Purpose | Query/API |
| --- | --- | --- |
| LeetCode GraphQL | Daily Challenge, status, streak | `questionOfToday`, `globalData`, `getStreakCounter` |
| Codeforces API | User submissions and streak | Public REST API (no auth required) |
| GitHub GraphQL | Repo state, commit creation | `getRepository`, tree queries, mutation commits |
| GitHub REST | Alternative for simple operations | Standard CRUD on refs, blobs, trees |

## GitHub Commit Flow

```text
User solves LeetCode problem (Accepted status)
  -> webRequest hook detects submission
  -> GitHub integration reads repo tree state (1 GraphQL call)
  -> Creates or updates files:
     - 0001-two-sum/0001-two-sum.py (solution code)
     - 0001-two-sum/README.md (problem statement)
     - README.md (topic index, dynamically built)
     - stats.json (solved counts)
  -> Commits all changes in single API call
  -> Logs result in stats.json
```

**Performance:** 2 GitHub API calls per commit (read state + write commit) instead of 1 request per file. Automatically retries if concurrent push detected.

## Reminder & Alarm Flow

```text
LeetCode Alarm (independent)
  fires at user's chosen time (UTC, converted to local)
  -> HTTP request to LeetCode with session cookie
  -> if completed: stop retries, schedule next day
  -> if not completed: show notification, retry after 15/30/60/120 minutes
  -> if error: increment failure count, retry

Codeforces Alarm (independent)
  fires at user's chosen time
  -> HTTP request to Codeforces public API (no auth)
  -> if submission today: streak continues
  -> if no submission: show notification, retry after 15 minutes
```

Both alarms survive Chrome service-worker restarts via serialized persistence.

## Data Storage

All data stored in Chrome extension storage (`chrome.storage.local`):
- User settings (reminder time, retry interval, theme)
- GitHub token (encrypted by Chrome)
- Repository name and owner
- Cached LeetCode streak and Daily Challenge
- Codeforces handle and cached streak
- Submission history and stats

Nothing sent to Recap servers. Direct communication with GitHub API only.

## Themes & UI

**Warm Ivory (Light):** `--bg: #ffffff`, `--fg: #111827`, accent blue
**Deep Charcoal (Dark):** `--bg: #0f1115`, `--fg: #f3f4f6`, accent blue

Theme applies to popup, settings dashboard, and animations. System theme detection via `prefers-color-scheme` media query.

## Animations & Interactions

- Flame flicker on header logo (2s infinite)
- Heatmap squares fill on scroll (feature cards, steps line)
- +1 day popup on streak button click
- Day-out/day-in transitions on popup (161 to 162 fade)
- Spark burst on solution commit
- Smooth progress bar fill as user scrolls (steps section)
