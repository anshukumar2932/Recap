import { toLittleText } from "./littleText.js";
import { base64ToBytes } from "./card.js";

// Posts API version header (YYYYMM). LinkedIn retires versions after about a year,
// so bump this when you see a "version not active" error.
export const LINKEDIN_VERSION = "202606";

export class LinkedInError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "LinkedInError";
    this.status = status;
  }
}

function explain(status, body) {
  const detail = body?.message || body?.error_description || "";
  if (status === 401) return "LinkedIn rejected the token. Reconnect LinkedIn in Settings.";
  if (status === 403) {
    return `LinkedIn denied the request${detail ? ` (${detail})` : ""}. Check that your app has the "Share on LinkedIn" product.`;
  }
  return `LinkedIn error ${status}${detail ? `: ${detail}` : ""}`;
}

async function call(token, url, { method = "GET", body, headers = {}, raw = false } = {}) {
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Linkedin-Version": LINKEDIN_VERSION,
      "X-Restli-Protocol-Version": "2.0.0",
      ...(body && !raw ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body ? (raw ? body : JSON.stringify(body)) : undefined,
  });
  if (!res.ok) {
    let parsed;
    try {
      parsed = await res.json();
    } catch (e) {
      /* no body */
    }
    throw new LinkedInError(res.status, explain(res.status, parsed));
  }
  return res;
}

// Needs the "Sign in with LinkedIn using OpenID Connect" product; `sub` is the member id.
export async function getUserInfo(token) {
  const res = await call(token, "https://api.linkedin.com/v2/userinfo");
  return res.json();
}

async function uploadImage(token, ownerUrn, pngBase64) {
  const init = await call(token, "https://api.linkedin.com/rest/images?action=initializeUpload", {
    method: "POST",
    body: { initializeUploadRequest: { owner: ownerUrn } },
  });
  const { value } = await init.json();
  await call(token, value.uploadUrl, { method: "PUT", body: base64ToBytes(pngBase64), raw: true });
  return value.image; // urn:li:image:...
}

/** Uploads the image, then publishes a public post as the connected member. */
export async function publishPost(state, { text, imageBase64, altText }) {
  const token = state.linkedinToken;
  const author = state.linkedinUrn;

  const imageUrn = await uploadImage(token, author, imageBase64);
  const res = await call(token, "https://api.linkedin.com/rest/posts", {
    method: "POST",
    body: {
      author,
      commentary: toLittleText(text),
      visibility: "PUBLIC",
      distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
      content: { media: { id: imageUrn, altText } },
      lifecycleState: "PUBLISHED",
      isReshareDisabledByAuthor: false,
    },
  });

  const postUrn = res.headers.get("x-restli-id");
  return { postUrn, url: postUrn ? `https://www.linkedin.com/feed/update/${postUrn}/` : null };
}
