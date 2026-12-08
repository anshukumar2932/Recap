# Recap v1.0.0: LeetCode Reminders & GitHub Solution Push

Recap is a free, open-source Chrome extension that commits your accepted LeetCode solutions to GitHub, reminds you to solve the Daily Challenge, and tracks your LeetCode and Codeforces streaks. Set your reminder time and watch solutions sync automatically to your repository.

[Website](https://anshukumar2932.github.io/Recap/) | [Documentation](docs/installation.md) | [FAQ](docs/faq.md)

<!-- IMAGE 1 (hero): popup showing today's problem, difficulty, tags, and streak. Size about 1280x800 or a tight 400x600 popup crop. -->
![Recap Chrome extension popup showing today's LeetCode Daily Challenge, difficulty, topic tags, and streak](assets/recap-popup-daily-challenge.png)

## Why use a LeetCode Daily Challenge reminder

The LeetCode Daily Challenge changes every day, and a missed day breaks your streak. Recap checks your LeetCode account at the time you choose and keeps reminding you at your chosen interval until the challenge is completed. Once it is solved, the reminders stop for the day.

## Features

- **GitHub solution sync:** automatically commit accepted solutions to your repository with README and stats tracking.
- **LeetCode Daily Challenge tracker:** today's problem title, link, difficulty, and topic tags.
- **Completion status:** see at a glance whether you solved today's problem.
- **Smart daily reminders:** check at your chosen time, then retry every 15-120 minutes until solved.
- **LeetCode streak counter:** track your current streak from the toolbar.
- **Codeforces integration:** add your handle to track Codeforces streaks independently.
- **New themes:** Warm Ivory (light) and Deep Charcoal (dark), or follow system settings.
- **Settings dashboard:** full control over reminders, GitHub sync, appearance and integrations.

<!-- IMAGE 2: settings page screenshot -->
![Recap settings page with reminder time, retry interval, and Codeforces handle options](assets/recap-settings-page.png)

See every feature in the [features guide](docs/features.md).

## Install

1. Add Recap from the [Chrome Web Store](ADD_CHROME_WEB_STORE_URL), or download the latest zip from [GitHub Releases](https://github.com/anshukumar2932/Recap/releases/latest).
2. Sign in to leetcode.com in Chrome.
3. Open the Recap popup and visit Settings to choose your reminder time.

Full steps, including building from source, are in the [installation guide](docs/installation.md). Recap works in Google Chrome and Chromium browsers that support Manifest V3.

## Documentation

| Guide | What it covers |
| --- | --- |
| [Installation](docs/installation.md) | Chrome Web Store, release zip, build from source |
| [Features](docs/features.md) | Reminders, streaks, Codeforces, settings |
| [Architecture](docs/architecture.md) | Popup, service worker, LeetCode GraphQL queries |
| [Permissions](docs/permissions.md) | Why each Chrome permission is needed |
| [Privacy](docs/privacy.md) | What data Recap reads and where it goes |
| [Development](docs/development.md) | Build, run, and contribute |
| [Troubleshooting](docs/troubleshooting.md) | Fixes for common problems |
| [FAQ](docs/faq.md) | Common questions |

## Built with

React, Chrome Manifest V3, LeetCode GraphQL API, Codeforces API, GitHub REST and GraphQL APIs. 556 KB total. No analytics. No tracking.

## Roadmap

More reminder customization, challenge history, and Chrome Web Store distribution. See [GitHub Releases](https://github.com/anshukumar2932/Recap/releases) for version history.

## Contributing

Bug reports, feature requests, and pull requests are welcome. Read the [development guide](docs/development.md) and run `npm run build` before opening a pull request.

## License

MIT. See [LICENSE](LICENSE).
