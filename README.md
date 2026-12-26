# Recap: LeetCode Daily Challenge Reminder, Streak Tracker & GitHub Sync

![License: MIT](https://img.shields.io/badge/license-MIT-blue) ![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4) ![Size](https://img.shields.io/badge/extension%20size-%3C%201%20MB-brightgreen)

Recap is a free, open-source Chrome extension that reminds you to solve the LeetCode Daily Challenge, tracks your LeetCode and Codeforces streaks, and **commits every accepted solution to your own GitHub repository**. It lives in your toolbar, runs entirely in your browser, and weighs about half a megabyte.

[Website](https://recap-streak.vercel.app/) | [Download latest release](https://github.com/anshukumar2932/Recap/releases/latest) | [Documentation](docs/installation.md) | [FAQ](docs/faq.md)

![Recap Chrome extension popup in light and dark themes showing today's LeetCode Daily Challenge solved, a 162 day streak, and GitHub sync status](assets/readme-hero.png)

<!-- release:start -->
## What's new in v1.2.0

- **Logs** in Settings: LinkedIn and GitHub results in plain text, kept in your browser only (up to 5 KB), with Copy and Clear.
- More hashtags in the default LinkedIn post template. Edited templates are not changed.
- A failed LinkedIn screenshot now says why, and Chrome's capture is retried once.
- Removed a misleading "check permissions" note after posts without a screenshot.

[Download v1.2.0](https://github.com/anshukumar2932/Recap/releases/download/v1.2.0/Recap-v1.2.0.zip) | [Full release notes](RELEASE_NOTES_1.2.0.md)
<!-- release:end -->

## Why use Recap

The LeetCode Daily Challenge changes every day, and one forgotten day breaks your streak. Recap checks your LeetCode account at the time you choose and keeps reminding you at the interval you choose until the challenge is solved. When you do solve it, the reminders stop and your solution is saved to GitHub, so your practice builds a portfolio without any copy and paste.

## Features

### Reminders and streaks

- **Daily Challenge tracker**: today's problem number, title, difficulty, topic tags and a direct link.
- **Clear status colors**: the card turns green when the challenge is solved and red when it is not, with a live "next check" countdown.
- **Smart reminders**: a first check at your local time, then retries every 15, 30, 60 or 120 minutes until you finish, then silence for the rest of the day.
- **LeetCode streak counter** next to your username.
- **Codeforces streak tracking**: add your handle to see your solving streak and whether you solved a problem today.

### Push solutions to GitHub

- **Automatic commits**: when a submission is accepted, Recap commits the code to the repository you choose (a new private one, or one you already have).
- **One commit per solve**: your code, a README for the problem, a topic index and a `stats.json` are written together. Unchanged files never create an empty commit.
- **Safe**: only fresh submissions are committed automatically, so opening an old submission never overwrites your current code.
- **Your control**: switch automatic commits off at any time, or use **Sync this submission** in the popup.

```text
your-repo/
├── README.md                  topic index linking to every problem
├── stats.json                 solved problems and their difficulty
└── 0001-two-sum/
    ├── 0001-two-sum.py        your accepted code
    └── README.md              the problem statement and link
```

Commit messages carry your result, for example `Time: 3 ms (90.5%), Space: 17 MB (50%) - Recap`.

### Interface

- **Compact popup** and a full **settings dashboard**.
- **Two color options**: Warm Ivory (light) and Deep Charcoal (dark), or follow your system.
- **Auto-saving settings** with a confirmation, so there is no Save button.
- **Private and small**: settings and your GitHub login stay in your browser, there are no analytics, and a size check keeps every build under 1 MB.

## Screenshots

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme-popup-dark.png">
  <img src="assets/readme-popup-light.png" alt="Recap popup with LeetCode Daily Challenge status, Codeforces streak and GitHub sync card" width="400">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme-settings-dark.png">
  <img src="assets/readme-settings-light.png" alt="Recap settings dashboard with reminder time, retry interval, LeetCode, Codeforces and GitHub integrations">
</picture>

See every feature in the [features guide](docs/features.md).

## Install

1. Download the latest zip from [GitHub Releases](https://github.com/anshukumar2932/Recap/releases/latest) and unzip it.
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and select the folder that contains `manifest.json`.
3. Sign in to leetcode.com in Chrome.
4. Open the Recap popup, then **Settings**, to choose your reminder time.

Recap works in Google Chrome and Chromium browsers that support Manifest V3. A Chrome Web Store listing is planned. Full steps, including building from source, are in the [installation guide](docs/installation.md).

## Set up GitHub sync

1. In **Settings → Integrations → GitHub**, click **Connect with a code**. A GitHub tab opens and the sign-in code is already copied: click the first box and paste.
2. Authorize Recap on GitHub.
3. Create a private repository from Settings, or link one you already have.
4. Solve a problem. When it is accepted, a commit appears in your repository.

You can disconnect in Settings or revoke access at [github.com/settings/applications](https://github.com/settings/applications) at any time.

## Documentation

| Guide | What it covers |
| --- | --- |
| [Installation](docs/installation.md) | Release zip and build from source |
| [Features](docs/features.md) | Reminders, streaks, Codeforces, GitHub sync, settings |
| [Architecture](docs/architecture.md) | Popup, service worker, LeetCode and GitHub requests |
| [Permissions](docs/permissions.md) | Why each Chrome permission is needed |
| [Privacy](docs/privacy.md) | What data Recap reads and where it goes |
| [Development](docs/development.md) | Build, run, test and contribute |
| [Troubleshooting](docs/troubleshooting.md) | Fixes for common problems |
| [FAQ](docs/faq.md) | Common questions |

## Built with

React, JavaScript, Chrome Extensions Manifest V3 (Alarms, Notifications, Storage, Identity), Webpack, Babel, Lucide icons, Inter and JetBrains Mono fonts, the LeetCode GraphQL API, the Codeforces API and the GitHub API.

## Roadmap

- Chrome Web Store listing.
- LinkedIn post drafts for solved problems.
- More reminder customization and challenge history.

See [GitHub Releases](https://github.com/anshukumar2932/Recap/releases) for version history.

## Support

Recap is free to use. If it helps you keep your streak, you can [buy me a coffee](https://buymeacoffee.com/anshukumar2932). It is entirely optional.

## Contributing

Bug reports, feature requests and pull requests are welcome. Read the [development guide](docs/development.md), then run `npm test` and `npm run build` before opening a pull request.

## License

MIT. See [LICENSE](LICENSE). Third-party notices, including the LeetHub v2 code and the bundled fonts, are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
