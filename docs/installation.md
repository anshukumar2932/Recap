# How to Install the Recap LeetCode Chrome Extension

Recap installs in under a minute. Choose the method that fits you.

## Option 1: Chrome Web Store

<!-- 1. Open the [Recap listing](ADD_CHROME_WEB_STORE_URL).
2. Click Add to Chrome and confirm.
3. Pin Recap from the Chrome extensions menu.
4. Sign in to leetcode.com, then open the Recap popup. -->
Coming Soon !!!

## Option 2: Download a GitHub release

1. Download `Recap-v1.1.0.zip` (or newer) from [GitHub Releases](https://github.com/anshukumar2932/Recap/releases/latest).
2. Unzip it to a folder.
3. Open `chrome://extensions` and enable Developer mode.
4. Click Load unpacked and select the folder that contains `manifest.json` (if the zip unpacks into a `dist` folder, select that).

<!-- IMAGE: chrome://extensions with Developer mode and Load unpacked highlighted -->

![Chrome extensions page with Developer mode and Load unpacked highlighted for installing Recap](../assets/recap-chrome-load-unpacked.png)

## Option 3: Build from source

Requirements: Google Chrome, Node.js, npm.

```bash
git clone https://github.com/anshukumar2932/Recap.git
cd Recap
npm install
npm run build
```

Load the generated `dist/` folder with Load unpacked.

## Setting up GitHub sync (first time)

1. Open Recap Settings and go to Integrations / GitHub.
2. Click Connect with a code. A GitHub tab opens with the sign-in code already copied.
3. Paste the code in GitHub's authorization window.
4. Back in Settings, type a repository name and choose Create private repo or Link existing.
5. Solve a problem. When accepted, a commit appears in your repository.

## After installing

1. Sign in to leetcode.com.
2. Open Recap Settings.
3. Choose your daily check time and retry interval.
4. Optional: connect GitHub (see above) and enable Codeforces tracking.
5. Choose your theme: Warm Ivory, Deep Charcoal, or System.

Having trouble? See [troubleshooting](troubleshooting.md).
