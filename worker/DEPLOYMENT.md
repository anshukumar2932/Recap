# LinkedIn OAuth Worker Deployment

## Overview
This Worker handles secure LinkedIn OAuth with server-side state validation and atomic one-time token redemption.

## Configuration

### 1. Cloudflare Secrets (Required before deployment)
The `LINKEDIN_CLIENT_SECRET` must be stored securely in Cloudflare Secrets (never in code or git):

```bash
wrangler secret put LINKEDIN_CLIENT_SECRET
# Paste your LinkedIn app's Client Secret (provided in your LinkedIn Developer app settings)
```

Verify the secret was set:
```bash
wrangler secret list
# Expected output: 
#   LINKEDIN_CLIENT_SECRET
```

### 2. Environment Variables (Already configured)
- `LINKEDIN_CLIENT_ID`: "77oci1g3pr5fpw" (set in wrangler.jsonc)

### 3. LinkedIn Developer App Configuration
In your LinkedIn Developer app settings, set the OAuth redirect URI:
```
https://recap-streak.vercel.app/linkedin
```

## Deployment

### Development
```bash
wrangler dev
# Server runs on http://localhost:8787
# Test: curl http://localhost:8787/health
```

### Production
```bash
wrangler deploy
# Worker deployed to: https://recap-linkedin-auth.anshukumar2932.workers.dev
```

Verify deployment:
```bash
curl https://recap-linkedin-auth.anshukumar2932.workers.dev/health
# Expected: {"status":"ok","timestamp":"..."}
```

## API Endpoints

### POST /start
Register OAuth state before LinkedIn authorization.

**Request:**
```json
{
  "state": "<random-state-value>"
}
```

**Response:**
```json
{
  "sessionId": "<uuid>",
  "state": "<state-value>"
}
```

### POST /handoff
Validate state, exchange auth code for access token, and return one-time redemption code.

**Request:**
```json
{
  "code": "<LinkedIn-auth-code>",
  "state": "<state-value>",
  "sessionId": "<session-uuid>",
  "redirect_uri": "https://recap-streak.vercel.app/linkedin"
}
```

**Response:**
```json
{
  "redemptionCode": "<uuid>",
  "expiresIn": 300
}
```

### POST /redeem
Atomically redeem the one-time code for the access token.

**Request:**
```json
{
  "redemptionCode": "<redemption-code>"
}
```

**Response:**
```json
{
  "accessToken": "<LinkedIn-access-token>",
  "expiresIn": 3600
}
```

### GET /health
Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2026-12-20T14:47:36.518Z"
}
```

## Security

- **State Validation**: Server-side via Durable Object (prevents CSRF)
- **One-Time Redemption**: Atomic operations ensure codes can't be replayed
- **5-Minute TTL**: All tokens and codes expire after 5 minutes
- **Client Secret**: Never exposed in URLs or browser messages (Cloudflare Secret only)
- **HTTPS Only**: All communications use HTTPS
- **CORS**: Worker allows cross-origin requests from recap-streak.vercel.app

## Troubleshooting

### "worker_not_configured" error
- Ensure `LINKEDIN_CLIENT_SECRET` is set via `wrangler secret put`
- Verify `LINKEDIN_CLIENT_ID` is correct in wrangler.jsonc

### "state_expired" error
- State tokens expire after 5 minutes (HANDOFF_TTL_SECONDS)
- Ensure `/start` and `/handoff` calls complete within 5 minutes

### "code_already_used" error
- Redemption codes are one-time use
- If the code was already redeemed, the user must restart the OAuth flow

### "code_expired" error
- Redemption codes expire after 5 minutes
- Users must complete the full OAuth flow within this window
