import { LINKEDIN_AUTH_WORKER_URL, LINKEDIN_CALLBACK_URL, LINKEDIN_CLIENT_ID } from "./config.js";
import { getMember } from "./api.js";

export const isClientIdConfigured = () => !LINKEDIN_CLIENT_ID.startsWith("REPLACE");
export const isConfigured = () => isClientIdConfigured() && !!LINKEDIN_AUTH_WORKER_URL;

// Register this exact URL under "Authorized redirect URLs" in your LinkedIn app's Auth tab.
export const redirectUri = () => LINKEDIN_CALLBACK_URL;

const CALLBACK_ORIGIN = new URL(LINKEDIN_CALLBACK_URL).origin;
const LOGIN_TIMEOUT_MS = 10 * 60 * 1000;

async function workerPost(path, body, fetchImpl) {
  let res;
  try {
    res = await fetchImpl(`${LINKEDIN_AUTH_WORKER_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (e) {
    throw new Error("Couldn't reach the Recap login service. Check your connection.");
  }
  let data = {};
  try {
    data = await res.json();
  } catch (e) {
    /* non-JSON error page */
  }
  if (!res.ok) throw new Error(data.error_description || data.error || `Login service error (${res.status})`);
  return data;
}

/**
 * Sign in flow: extension -> website -> LinkedIn -> website -> extension
 *  1. open your website's /linkedin page in a popup with a random state
 *  2. the website registers the state with the Worker (/start) and sends the user to LinkedIn
 *  3. LinkedIn returns to the website, which calls Worker /handoff and posts a one-time code back here
 *  4. redeem that code at the Worker (/redeem) for the access token, then look up the member
 * Resolves to { token, expiresAt, memberId, name }.
 */
export async function signInWithLinkedIn({ fetchImpl = fetch } = {}) {
  const state = crypto.randomUUID();
  const startUrl = `${LINKEDIN_CALLBACK_URL}?${new URLSearchParams({ start: "1", state })}`;

  const popup = window.open(startUrl, "linkedin-auth", "width=500,height=700");
  if (!popup) throw new Error("The LinkedIn window was blocked. Allow popups and try again.");

  const redemptionCode = await waitForHandoff(popup, state);

  const redeemed = await workerPost("/redeem", { state, redemptionCode }, fetchImpl);
  if (!redeemed.accessToken) throw new Error("LinkedIn login didn't return a token. Try again.");

  const member = await getMember(redeemed.accessToken, fetchImpl);
  return {
    token: redeemed.accessToken,
    expiresAt: Date.now() + (Number(redeemed.expiresIn) || 60 * 24 * 60 * 60) * 1000,
    memberId: member.id,
    name: member.name,
  };
}

function waitForHandoff(popup, state) {
  return new Promise((resolve, reject) => {
    let done = false;
    const finish = (fn, value) => {
      if (done) return;
      done = true;
      clearTimeout(timeout);
      clearInterval(closedPoll);
      window.removeEventListener("message", onMessage);
      fn(value);
    };

    const timeout = setTimeout(
      () => finish(reject, new Error("LinkedIn authorization timed out. Please try again.")),
      LOGIN_TIMEOUT_MS
    );

    // Popup closed without finishing (user cancelled).
    const closedPoll = setInterval(() => {
      if (popup.closed) {
        // give a just-posted message a moment to arrive
        setTimeout(() => finish(reject, new Error("LinkedIn sign-in was cancelled.")), 500);
      }
    }, 700);

    function onMessage(event) {
      if (event.origin !== CALLBACK_ORIGIN || event.source !== popup) return;
      const data = event.data;
      if (!data || data.type !== "RECAP_LINKEDIN_HANDOFF") return;
      if (data.state !== state) return finish(reject, new Error("LinkedIn login state mismatch. Try again."));
      if (typeof data.redemptionCode !== "string") return finish(reject, new Error("LinkedIn login failed."));
      finish(resolve, data.redemptionCode);
    }

    window.addEventListener("message", onMessage);
  });
}
