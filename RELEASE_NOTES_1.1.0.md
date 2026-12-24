## Major Features

### LinkedIn Auto-Posting
- Auto-post solved problems to LinkedIn - Automatically share accepted LeetCode solutions to your LinkedIn feed
- Manual posting button - Post directly from the popup after solving a problem
- Screenshot support - Attach LeetCode problem screenshots to posts (optional)
- Post templates - Customize how your solutions are shared with template variables
- One-time tokens - Secure OAuth flow with server-side validation and atomic redemption

### Security Improvements
- Fixed screenshot permission handling with proper `activeTab` permission
- Cloudflare Worker implementation for LinkedIn OAuth with Durable Objects
- Secure state validation to prevent CSRF attacks
- One-time redemption codes that cannot be replayed
- 5-minute token expiration for all OAuth flows

### Bug Fixes
- Fixed 404 errors on Vercel blog URLs with proper redirects
- Corrected screenshot capture permission check
- Fixed GraphQL query for LeetCode problem details
- Sitemap URL corrections for both GitHub Pages and Vercel

### UI/UX Improvements
- LinkedIn card in popup shows connection status and last post
- 'Post this submission' button appears only after solution is accepted
- Screenshot capture feedback in popup (shows if attached or not)
- Vercel URL redirects for cleaner blog navigation
- Enhanced error messages and status indicators

## What's Included

- Full Chrome extension with all features
- Cloudflare Worker setup for OAuth handling
- LinkedIn integration ready to use
- All dependencies and build artifacts

## Installation

1. Extract the zip file
2. Go to chrome://extensions/
3. Enable 'Developer mode' (top right)
4. Click 'Load unpacked'
5. Select the extracted folder
6. Configure LinkedIn OAuth in Settings

## New Settings Required

### LinkedIn Setup
1. Create LinkedIn app at: https://www.linkedin.com/developers/apps
2. Add Client ID to src/linkedin/config.js
3. Add Cloudflare Worker URL to src/linkedin/config.js
4. Set up Cloudflare Worker with the provided Worker code

### Features Toggle
- Auto-post to LinkedIn - Enable/disable automatic posting
- Attach a screenshot - Include problem screenshot in posts
- Post visibility - Set who can see your posts (Connections/Public)
- Post template - Customize post content with template variables

## Resources

- LinkedIn OAuth Worker: See worker/linkedin-oauth-worker.js
- Deployment Guide: See worker/DEPLOYMENT.md
- GitHub Integration: Still fully supported for committing solutions
- Blog: Read release notes and guides at https://recap-streak.vercel.app/blog

## Credits

- LeetCode for the daily challenge problems
- LinkedIn for OAuth and sharing API
- GitHub for solution storage and versioning
- Cloudflare for Worker infrastructure

## Testing

This release has been tested with:
- Chrome 120+
- LeetCode platform
- LinkedIn sharing API
- GitHub integration (backward compatible)

## Version Details

- Version: 1.1.0
- Release Date: December 21, 2026
- Platform: Chrome Extensions (Manifest V3)
- Previous: 1.0.0

---

Note: This is a stable release. If you encounter any issues, please open an issue on GitHub.
