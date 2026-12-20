import { LINKEDIN_API, LINKEDIN_API_VERSION } from "./config.js";

export class LinkedInError extends Error {
  constructor(message, { status = 0, retryable = false, authError = false, duplicate = false } = {}) {
    super(message);
    this.name = "LinkedInError";
    this.status = status;
    this.retryable = retryable; // worth trying again later (network, 429, 5xx)
    this.authError = authError; // token missing, revoked or expired
    this.duplicate = duplicate; // LinkedIn already has an identical post
  }
}

async function request(url, options, fetchImpl) {
  try {
    return await fetchImpl(url, options);
  } catch (e) {
    throw new LinkedInError("Couldn't reach LinkedIn. Check your connection.", { retryable: true });
  }
}

async function failure(res) {
  let detail = "";
  try {
    const data = await res.json();
    detail = data.message || data.error_description || data.code || "";
  } catch (e) {
    /* no JSON body */
  }
  const status = res.status;
  if (status === 401) {
    return new LinkedInError("LinkedIn rejected the login. Sign in again.", { status, authError: true });
  }
  if (status === 403) {
    return new LinkedInError(
      "LinkedIn refused the post. Check that the app has the Share on LinkedIn product and the w_member_social permission.",
      { status }
    );
  }
  if (status === 426) {
    return new LinkedInError(
      "LinkedIn no longer supports the API version Recap uses. Update LINKEDIN_API_VERSION in src/linkedin/config.js.",
      { status }
    );
  }
  if (status === 422 && /duplicate/i.test(detail)) {
    return new LinkedInError("LinkedIn already has an identical post.", { status, duplicate: true });
  }
  if (status === 429 || status >= 500) {
    return new LinkedInError(`LinkedIn is busy (HTTP ${status}).`, { status, retryable: true });
  }
  return new LinkedInError(detail ? `LinkedIn: ${detail}` : `LinkedIn HTTP ${status}`, { status });
}

/** Who the token belongs to. `sub` is the member id used to build the post's author URN. */
export async function getMember(token, fetchImpl = fetch) {
  const res = await request(
    `${LINKEDIN_API}/v2/userinfo`,
    { headers: { Authorization: `Bearer ${token}` } },
    fetchImpl
  );
  if (!res.ok) throw await failure(res);
  const data = await res.json();
  if (!data.sub) throw new LinkedInError("LinkedIn didn't return a member id.");
  return { id: data.sub, name: data.name || [data.given_name, data.family_name].filter(Boolean).join(" ") };
}

export function postBody({ memberId, text, visibility }) {
  return {
    author: `urn:li:person:${memberId}`,
    commentary: text,
    visibility: visibility === "PUBLIC" ? "PUBLIC" : "CONNECTIONS",
    distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
    lifecycleState: "PUBLISHED",
    isReshareDisabledByAuthor: false,
  };
}

/** Creates a text post on the member's profile. Resolves to the new post's URN. */
export async function createPost(token, { memberId, text, visibility }, fetchImpl = fetch) {
  const res = await request(
    `${LINKEDIN_API}/rest/posts`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "LinkedIn-Version": LINKEDIN_API_VERSION,
        "X-Restli-Protocol-Version": "2.0.0",
      },
      body: JSON.stringify(postBody({ memberId, text, visibility })),
    },
    fetchImpl
  );
  if (!res.ok) throw await failure(res);
  return res.headers.get("x-restli-id") || "";
}
