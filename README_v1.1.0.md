# Recap v1.1.0 - LeetCode, GitHub & LinkedIn Chrome Extension

**Recap** is a free, open-source Chrome extension that automatically tracks LeetCode daily challenges, maintains your coding streak, syncs solutions to GitHub, and posts your achievements on LinkedIn.

## Features

### LeetCode Reminders & Streak Tracking
- Get daily reminders for the LeetCode Daily Challenge
- Track your coding consistency with an automatic streak counter
- Support for Codeforces streak tracking
- Customizable reminder times and retry intervals
- Notifications when you solve the daily problem

### GitHub Integration
- Automatically commit accepted LeetCode solutions to GitHub
- Maintain a public record of your problem-solving journey
- Choose to create a new private repository or link an existing one
- Manual sync option in the popup for older submissions
- Automatic GitHub login with device flow

### LinkedIn Auto-Posting (New in v1.1.0)
- Automatically share accepted LeetCode solutions on your LinkedIn feed
- Manually post solutions directly from the popup
- Customize post templates with variables: `{{number}}`, `{{title}}`, `{{difficulty}}`, `{{language}}`, `{{problemUrl}}`, `{{repoUrl}}`
- Optional LeetCode problem screenshots in posts
- Choose post visibility: Connections only or Public
- Secure OAuth with server-side token validation
- One-time redemption codes prevent token replay

### UI/UX
- Clean, minimal popup showing today's LeetCode problem and status
- Comprehensive settings dashboard with themes (Warm Ivory, Deep Charcoal, System)
- Collapsible GitHub and LinkedIn cards showing connection status
- Real-time template previews for LinkedIn posts
- Support for Chrome 120+

## Installation

### Quick Start
1. Download the latest release from [GitHub Releases](https://github.com/anshukumar2932/Recap/releases)
2. Unzip the file
3. Go to `chrome://extensions`
4. Enable **Developer mode** (top-right toggle)
5. Click **Load unpacked** and select the `dist` folder
6. Pin Recap for easy access

### Full Installation Guide
See [Installation Documentation](https://anshukumar2932.github.io/Recap/installation.html)

## Configuration

### LinkedIn Setup (v1.1.0)

#### 1. Create a LinkedIn App
- Visit [LinkedIn Developers](https://www.linkedin.com/developers/apps)
- Create a new application
- Note your **Client ID**

#### 2. Configure Recap
- Open Recap Settings → LinkedIn section
- Paste your Client ID
- Click "Connect with LinkedIn"
- Authorize access to your profile

#### 3. Customize Settings
- **Post Visibility**: Choose Connections or Public
- **Post Template**: Use variables to customize message
- **Screenshots**: Enable to attach problem screenshots
- **Auto-posting**: Toggle automatic posting on/off

#### 4. Optional: Deploy Cloudflare Worker for Enhanced Security
For production use with server-side token management:
- See [Worker Deployment Guide](https://github.com/anshukumar2932/Recap/blob/main/worker/DEPLOYMENT.md)
- Set up Cloudflare Worker for LinkedIn OAuth
- Configure `LINKEDIN_CLIENT_SECRET` via `wrangler secret put`

#### LinkedIn Configuration Details

**OAuth Redirect URL**
```
https://recap-streak.vercel.app/linkedin
```

**Required Permissions**
- `openid` - User identity
- `profile` - User profile data
- `w_member_social` - Write to member social feed

**Client Secret Storage**
- Never stored in browser
- Stored securely in Cloudflare Secrets
- One-time redemption codes prevent exposure

**Token Management**
- Tokens expire after 5 minutes
- Redemption codes are single-use
- Server-side state validation prevents CSRF attacks

### GitHub Setup

1. Open Recap Settings → GitHub section
2. Click "Connect with a code"
3. A GitHub tab opens with a copy-able code
4. Paste the code and authorize
5. Choose your repository (create new or link existing)
6. Enable automatic commits or use manual sync

### Codeforces Tracking

1. Go to Settings → General
2. Enter your Codeforces handle
3. Recap tracks your submissions and streak
4. Notifications when you solve a problem that day

## Configuration Files

### src/linkedin/config.js
```javascript
export const LINKEDIN_CLIENT_ID = "YOUR_CLIENT_ID"; // Replace with your LinkedIn app Client ID
export const LINKEDIN_WORKER_URL = "https://recap-linkedin-auth.workers.dev"; // Replace with your Cloudflare Worker URL (optional)
```

### src/github/config.js
```javascript
export const GITHUB_CLIENT_ID = "YOUR_CLIENT_ID"; // GitHub OAuth app Client ID
// Device flow enabled - no Client Secret needed in browser
```

### Environment Variables (Optional - for Cloudflare Worker)
```bash
LINKEDIN_CLIENT_ID=YOUR_CLIENT_ID
LINKEDIN_CLIENT_SECRET=YOUR_CLIENT_SECRET # Stored in Cloudflare Secrets
```

## Development

### Prerequisites
- Node.js 22+
- npm 10+
- Chrome 120+

### Build Recap
```bash
git clone https://github.com/anshukumar2932/Recap.git
cd Recap
npm install
npm run build
```

### Local Development
```bash
npm run dev  # Watch for changes
# Navigate to chrome://extensions and load unpacked from dist/
```

### Deploy Cloudflare Worker
```bash
cd worker
npm install -g wrangler
wrangler secret put LINKEDIN_CLIENT_SECRET
wrangler deploy
```

## Project Structure

```
Recap/
├── src/
│   ├── background.js          # Service worker for background tasks
│   ├── popup.jsx              # Main popup UI
│   ├── LinkedInCard.jsx        # LinkedIn integration card
│   ├── LinkedInSection.jsx     # LinkedIn settings page
│   ├── github/                 # GitHub integration
│   ├── linkedin/               # LinkedIn integration
│   │   ├── auth.js            # LinkedIn OAuth flow
│   │   ├── api.js             # LinkedIn API calls
│   │   ├── publish.js         # Posting logic
│   │   ├── store.js           # Storage management
│   │   └── config.js          # Configuration
│   └── ...
├── worker/
│   ├── linkedin-oauth-worker.js    # Cloudflare Worker for OAuth
│   ├── DEPLOYMENT.md               # Worker deployment guide
│   └── ...
├── public/
│   └── manifest.json          # Extension manifest
├── docs/
│   ├── installation.html       # Installation guide
│   ├── blog/                   # Blog articles
│   └── ...
└── dist/                       # Compiled extension
```

## Security

- **LinkedIn OAuth**: Uses secure server-side validation with Cloudflare Workers
- **Token Storage**: Credentials stored securely via one-time redemption codes
- **State Validation**: CSRF protection via server-side state storage in Durable Objects
- **Atomic Redemption**: One-time use codes prevent token replay attacks
- **Token Expiration**: 5-minute TTL for all OAuth flows
- **No Password Storage**: LinkedIn/GitHub passwords never stored locally
- **Manifest V3**: Modern security model with no content script injection

## Browser Support

- Chrome 120+
- Edge 120+ (Chromium-based)
- Other Chromium browsers with Manifest V3 support

## Privacy

- All data stored locally in your browser
- No analytics or tracking
- No data sent to external servers except:
  - LeetCode (to fetch your problem status)
  - GitHub (if connected)
  - LinkedIn (if connected)
- Full privacy policy: [Privacy](https://anshukumar2932.github.io/Recap/privacy.html)

## Contributing

Contributions are welcome! Please open an issue or pull request on [GitHub](https://github.com/anshukumar2932/Recap).

## License

MIT License - See [LICENSE](https://github.com/anshukumar2932/Recap/blob/main/LICENSE) for details.

## Support

- Report bugs: [GitHub Issues](https://github.com/anshukumar2932/Recap/issues)
- Request features: [GitHub Discussions](https://github.com/anshukumar2932/Recap/discussions)
- Get help: [Troubleshooting Guide](https://anshukumar2932.github.io/Recap/troubleshooting.html)
- Donate: [Buy Me a Coffee](https://buymeacoffee.com/anshukumar2932)

## Credits

Built by [Anshu Kumar](https://github.com/anshukumar2932)

- **LeetCode**: Daily Challenge API and platform
- **GitHub**: API and authentication
- **LinkedIn**: OAuth and sharing API
- **Cloudflare**: Workers and Durable Objects for secure OAuth handling

## Changelog

### v1.1.0 (December 21, 2026)
- Added LinkedIn auto-posting feature
- Added manual "Post this submission" button in popup
- Implemented Cloudflare Worker for secure OAuth
- Added screenshot support for LinkedIn posts
- Added customizable post templates
- Improved security with one-time redemption codes
- Fixed Vercel blog URL redirects
- Updated installation and configuration documentation

### v1.0.0 (Previous)
- LeetCode daily challenge reminders
- Coding streak tracking
- GitHub integration with automatic commits
- Codeforces streak tracking
- Customizable themes and settings

## SEO Keywords

- LeetCode reminder chrome extension
- LeetCode daily challenge tracker
- LeetCode to GitHub automation
- LeetCode to LinkedIn posting
- Coding streak tracker
- GitHub automatic commit
- LinkedIn coding automation
- Developer productivity extension
- Competitive programming reminder
- LeetCode solution sharing

---

**Keep your streak alive!** 🔥

For more information, visit [recap-streak.vercel.app](https://recap-streak.vercel.app)
