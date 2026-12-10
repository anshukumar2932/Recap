# Recap v1.0.0 Development Guide

## Quick Start

```bash
git clone https://github.com/anshukumar2932/Recap.git
cd Recap
npm install
npm run dev      # webpack watch mode (auto-rebuild on file changes)
```

Load `dist/` in `chrome://extensions` with Developer mode enabled. Click reload after each rebuild.

## Build & Test

```bash
npm run build     # production bundle with size check (must stay under 1 MB)
npm test          # run 32 automated tests (GitHub sync, sign-in, SEO, size limit)
```

Build fails if extension exceeds 1 MB. Tests cover GitHub commit logic, OAuth device code flow, Web Store SEO requirements, and bundle size limits.

## Main Source Files

```text
src/popup.jsx              React popup (Daily Challenge, streaks, GitHub card)
src/popup.html             Popup entry point
src/settings.jsx           Settings dashboard (General, Integrations, Appearance, About)
src/github.js              GitHub OAuth and commit logic
src/background.js          Service worker (alarms, notifications, submission detection)
src/api/leetcode.js        LeetCode GraphQL queries
src/api/codeforces.js      Codeforces API calls
public/manifest.json       Chrome extension manifest (permissions, icons)
```

## Key Features for v1.0.0

**GitHub Integration:** OAuth device code flow. Reads repo state via GraphQL. Writes commits with blob/tree/commit pattern. 2 API calls per commit. Automatic retry on conflict.

**Streak Tracking:** LeetCode and Codeforces independent alarms. Persistent across service-worker restarts. Retry intervals: 15, 30, 60, or 120 minutes.

**UI Themes:** Warm Ivory (light) and Deep Charcoal (dark). System theme detection. Smooth animations with reduced-motion support.

**GitHub README Generation:** Auto-creates topic index, problem READMEs, and stats.json on every commit.

**Analytics:** None. Zero tracking. All data stays in browser.

## Contributing

1. Fork and create a feature branch: `git checkout -b feature/my-feature`
2. Make your changes and ensure tests pass: `npm test`
3. Build: `npm run build` (must stay under 1 MB)
4. Commit with clear message: `git commit -m "Add feature: description"`
5. Push and open a pull request on GitHub

## Testing Your Changes

**Local Testing:**
```bash
npm run build
# Then reload the unpacked extension from chrome://extensions
```

**Test Coverage:**
- GitHub commit logic (blob/tree/commit creation)
- OAuth device code sign-in flow
- Alarm scheduling and retry behavior
- LeetCode and Codeforces API error handling
- Bundle size (must be under 1 MB)
- SEO metadata for Chrome Web Store

**Manual Testing Checklist:**
- Solve a LeetCode problem → verify commit appears in GitHub repo
- Change theme → verify Warm Ivory / Deep Charcoal applies instantly
- Enable Codeforces → verify streak loads and updates
- Sign out GitHub → verify error message and "Sign in again" button
- Sleep computer → verify alarms survive wake-up
- Uninstall and reinstall → verify settings persist (they should NOT, only browser storage)

## Project Structure

```text
public/                manifest.json, icons, fonts
src/
  popup.jsx           Popup React component
  settings.jsx        Settings React component
  github.js           GitHub OAuth and commit API
  background.js       Service worker
  api/
    leetcode.js       LeetCode GraphQL queries
    codeforces.js     Codeforces API
  styles/
    popup.css         Popup styling
    settings.css      Settings styling
webpack.config.js     Base webpack config
webpack.dev.js        Dev config (watch mode)
webpack.prod.js       Production config (minify, size check)
.babelrc              Babel presets
docs/                 Website markdown and HTML
```

## Release Checklist

Before releasing a new version:
1. Update version in `package.json` and `public/manifest.json`
2. Run `npm run build` and verify size is under 1 MB
3. Run `npm test` and ensure all tests pass
4. Update `RELEASE_NOTES.md` with changes
5. Create a Git tag: `git tag v1.0.0`
6. Build release ZIP: `zip -r Recap-v1.0.0.zip dist/`
7. Upload to GitHub Releases
8. Update Chrome Web Store listing (if published)

## Troubleshooting During Development

**Extension not loading:**
- Check `chrome://extensions` for errors in background service worker console
- Verify `manifest.json` syntax is correct
- Ensure `dist/` folder exists: run `npm run build`

**Changes not appearing:**
- Run `npm run dev` and wait for webpack to rebuild
- Reload the extension from `chrome://extensions`
- Clear Chrome extension storage if needed

**Tests failing:**
- Run `npm test -- --verbose` for detailed output
- Check GitHub API mocking setup in test files
- Verify Node.js version matches `package.json` requirements

## Resources

- [Chrome Extension Documentation](https://developer.chrome.com/docs/extensions/)
- [Manifest V3 Guide](https://developer.chrome.com/docs/extensions/mv3/)
- [LeetCode GraphQL API](https://leetcode.com/graphql) (inspect Network tab)
- [Codeforces API](https://codeforces.com/api/help)
- [GitHub GraphQL API](https://docs.github.com/en/graphql)
- [React Documentation](https://react.dev)

Report issues and suggest features on [GitHub Issues](https://github.com/anshukumar2932/Recap/issues).
