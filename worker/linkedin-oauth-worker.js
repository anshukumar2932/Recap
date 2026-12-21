// Secure LinkedIn OAuth Worker
// Persistent state and token storage using Cloudflare Durable Objects.
//
// Token handling (hardened):
//  - The access token is encrypted (AES-GCM) before it is stored. The key is derived from the
//    one-time redemption code, which the worker never stores (only its SHA-256 hash is kept),
//    so a copy of the stored data cannot be decrypted without the code.
//  - Every Durable Object schedules an alarm that wipes all of its storage when the TTL ends,
//    so nothing outlives HANDOFF_TTL even if the extension never redeems.
//  - Redemption is single use, and 5 wrong codes wipe the record.

const REDIRECT_URI = "https://recap-streak.vercel.app/linkedin";
const HANDOFF_TTL = 5 * 60 * 1000;
const MAX_REDEEM_ATTEMPTS = 5;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    },
  });
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function validState(state) {
  return typeof state === "string" &&
    /^[A-Za-z0-9_-]{32,128}$/.test(state);
}

function toBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(text) {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}

function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return toBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

async function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}

async function hashCode(code) {
  return Array.from(await sha256(code))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// The encryption key uses a different domain prefix from hashCode(), so knowing the stored
// hash does not reveal the key.
async function encryptionKey(code, usage) {
  const raw = await sha256(`recap-token-encryption:v1:${code}`);
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, [usage]);
}

async function encryptToken(token, code) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await encryptionKey(code, "encrypt");
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(token)
  );
  return { iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(ciphertext)) };
}

async function decryptToken({ iv, ciphertext }, code) {
  const key = await encryptionKey(code, "decrypt");
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(iv) },
    key,
    fromBase64(ciphertext)
  );
  return new TextDecoder().decode(plain);
}

// ============================================================
// DURABLE OBJECT
// ============================================================

export class LinkedInStateObject {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  // Runs when the TTL ends: nothing is kept past it, redeemed or not.
  async alarm() {
    await this.ctx.storage.deleteAll();
  }

  async wipe() {
    await this.ctx.storage.deleteAll();
    await this.ctx.storage.deleteAlarm();
  }

  async fetch(request) {
    const url = new URL(request.url);
    const body = await readJson(request);

    if (!body) return json({ error: "bad_request" }, 400);

    // Store OAuth state.
    if (request.method === "POST" && url.pathname === "/store-state") {
      await this.ctx.storage.put("oauth_state", {
        state: body.state,
        expiresAt: Date.now() + HANDOFF_TTL,
      });
      await this.ctx.storage.setAlarm(Date.now() + HANDOFF_TTL);
      return json({ stored: true });
    }

    // Validate and consume OAuth state exactly once.
    if (request.method === "POST" && url.pathname === "/consume-state") {
      const result = await this.ctx.storage.transaction(async (txn) => {
        const record = await txn.get("oauth_state");

        if (!record) return { valid: false, error: "state_not_found" };

        if (Date.now() > record.expiresAt) {
          await txn.delete("oauth_state");
          return { valid: false, error: "state_expired" };
        }

        if (record.state !== body.state) {
          return { valid: false, error: "state_mismatch" };
        }

        await txn.delete("oauth_state");
        return { valid: true };
      });

      return json(result, result.valid ? 200 : 400);
    }

    // Store the ENCRYPTED token and its one-time redemption code hash.
    if (request.method === "POST" && url.pathname === "/store-handoff") {
      await this.ctx.storage.transaction(async (txn) => {
        await txn.put("linkedin_token", {
          iv: body.iv,
          ciphertext: body.ciphertext,
          expiresIn: body.expiresIn,
          expiresAt: Date.now() + HANDOFF_TTL,
        });

        await txn.put("redemption", {
          codeHash: body.codeHash,
          attempts: 0,
          expiresAt: Date.now() + HANDOFF_TTL,
        });
      });

      // Fresh TTL for the stored token; the alarm wipes everything when it fires.
      await this.ctx.storage.setAlarm(Date.now() + HANDOFF_TTL);
      return json({ stored: true });
    }

    // Redeem code once, atomically. Returns the still-encrypted token to the worker.
    if (request.method === "POST" && url.pathname === "/redeem") {
      const result = await this.ctx.storage.transaction(async (txn) => {
        const redemption = await txn.get("redemption");

        if (!redemption) {
          return { valid: false, error: "code_not_found" };
        }

        if (Date.now() > redemption.expiresAt) {
          await txn.delete("redemption");
          await txn.delete("linkedin_token");
          return { valid: false, error: "code_expired", wipe: true };
        }

        if (redemption.codeHash !== body.codeHash) {
          const attempts = (redemption.attempts || 0) + 1;
          if (attempts >= MAX_REDEEM_ATTEMPTS) {
            await txn.delete("redemption");
            await txn.delete("linkedin_token");
            return { valid: false, error: "too_many_attempts", wipe: true };
          }
          await txn.put("redemption", { ...redemption, attempts });
          return { valid: false, error: "invalid_code" };
        }

        const token = await txn.get("linkedin_token");

        await txn.delete("redemption");
        await txn.delete("linkedin_token");

        if (!token || Date.now() > token.expiresAt) {
          return { valid: false, error: "token_expired", wipe: true };
        }

        return {
          valid: true,
          iv: token.iv,
          ciphertext: token.ciphertext,
          expiresIn: token.expiresIn,
          wipe: true,
        };
      });

      // Nothing is left to keep: clear the rest of the storage and the pending alarm.
      if (result.wipe) await this.wipe();

      const { wipe, ...response } = result;
      return json(response, response.valid ? 200 : 400);
    }

    return json({ error: "not_found" }, 404);
  }
}

// ============================================================
// WORKER ROUTES
// ============================================================

export async function handleRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;

  if (request.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  if (request.method === "GET" && path === "/health") {
    return json({ status: "ok" });
  }

  // Register state before redirecting to LinkedIn.
  if (request.method === "POST" && path === "/start") {
    if (!env.LINKEDIN_CLIENT_ID || !env.STATE_OBJECT) {
      return json({ error: "worker_not_configured" }, 500);
    }

    const body = await readJson(request);
    if (!body || !validState(body.state)) {
      return json({ error: "invalid_state" }, 400);
    }

    try {
      const objectId = env.STATE_OBJECT.idFromName(body.state);
      const stub = env.STATE_OBJECT.get(objectId);

      const response = await stub.fetch("https://internal/store-state", {
        method: "POST",
        body: JSON.stringify({ state: body.state }),
      });

      if (!response.ok) {
        return json({ error: "state_storage_failed" }, 500);
      }

      return json({ state: body.state });
    } catch {
      return json({ error: "state_storage_failed" }, 500);
    }
  }

  // Exchange LinkedIn authorization code.
  if (request.method === "POST" && path === "/handoff") {
    if (!env.LINKEDIN_CLIENT_ID ||
        !env.LINKEDIN_CLIENT_SECRET ||
        !env.STATE_OBJECT) {
      return json({ error: "worker_not_configured" }, 500);
    }

    const body = await readJson(request);
    if (!body) return json({ error: "bad_request" }, 400);

    const { code, state, redirect_uri: redirectUri } = body;

    if (!code || !validState(state) || redirectUri !== REDIRECT_URI) {
      return json({ error: "invalid_request" }, 400);
    }

    try {
      const objectId = env.STATE_OBJECT.idFromName(state);
      const stub = env.STATE_OBJECT.get(objectId);

      // Consume state before exchanging the authorization code.
      const validation = await stub.fetch("https://internal/consume-state", {
        method: "POST",
        body: JSON.stringify({ state }),
      });

      const validationData = await validation.json();

      if (!validation.ok || !validationData.valid) {
        return json({ error: validationData.error || "state_invalid" }, 400);
      }

      const tokenResponse = await fetch(
        "https://www.linkedin.com/oauth/v2/accessToken",
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            grant_type: "authorization_code",
            code,
            redirect_uri: REDIRECT_URI,
            client_id: env.LINKEDIN_CLIENT_ID,
            client_secret: env.LINKEDIN_CLIENT_SECRET,
          }),
        }
      );

      const tokenData = await tokenResponse.json();

      if (!tokenResponse.ok || !tokenData.access_token) {
        return json({
          error: tokenData.error || "exchange_failed",
          error_description: tokenData.error_description,
        }, 400);
      }

      const redemptionCode = randomCode();
      const codeHash = await hashCode(redemptionCode);

      // Encrypt before the token ever touches storage. The key comes from the redemption
      // code, which is only handed to the browser and never stored here.
      const encrypted = await encryptToken(tokenData.access_token, redemptionCode);

      const storeResponse = await stub.fetch(
        "https://internal/store-handoff",
        {
          method: "POST",
          body: JSON.stringify({
            iv: encrypted.iv,
            ciphertext: encrypted.ciphertext,
            expiresIn: tokenData.expires_in,
            codeHash,
          }),
        }
      );

      if (!storeResponse.ok) {
        return json({ error: "handoff_storage_failed" }, 500);
      }

      return json({
        redemptionCode,
        state,
        expiresIn: 300,
      });
    } catch {
      return json({ error: "handoff_failed" }, 500);
    }
  }

  // Redeem the temporary code from the extension.
  if (request.method === "POST" && path === "/redeem") {
    if (!env.STATE_OBJECT) {
      return json({ error: "worker_not_configured" }, 500);
    }

    const body = await readJson(request);
    if (!body) return json({ error: "bad_request" }, 400);

    const { state, redemptionCode } = body;

    if (!validState(state) ||
        typeof redemptionCode !== "string" ||
        redemptionCode.length !== 43) {
      return json({ error: "invalid_request" }, 400);
    }

    try {
      const objectId = env.STATE_OBJECT.idFromName(state);
      const stub = env.STATE_OBJECT.get(objectId);

      const codeHash = await hashCode(redemptionCode);

      const response = await stub.fetch("https://internal/redeem", {
        method: "POST",
        body: JSON.stringify({ codeHash }),
      });

      const result = await response.json();

      if (!response.ok || !result.valid) {
        return json({ error: result.error || "redemption_failed" }, 400);
      }

      // The code matched, so it can unlock the token that was encrypted with it.
      const accessToken = await decryptToken(result, redemptionCode);

      return json({
        accessToken,
        expiresIn: result.expiresIn,
      });
    } catch {
      return json({ error: "redemption_failed" }, 500);
    }
  }

  return json({ error: "not_found" }, 404);
}

export default {
  fetch: handleRequest,
};