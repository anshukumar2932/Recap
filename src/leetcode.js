// Shared LeetCode helpers used by background.js and popup.jsx

const CSRF_TTL_MS = 10 * 60 * 1000; // csrftoken cookie rarely changes
const SNAPSHOT_KEY = "leetcodeSnapshot";

let csrfCache = { value: "", expires: 0 };
const inflight = new Map(); // dedupes identical concurrent requests

export const CHALLENGE_QUERY = JSON.stringify({
  query: `query questionOfToday {
    activeDailyCodingChallengeQuestion {
      date
      userStatus
      link
      question {
        difficulty
        frontendQuestionId: questionFrontendId
        title
        titleSlug
        topicTags { name }
      }
    }
  }`,
});

export const USER_QUERY = JSON.stringify({
  query: `query globalData {
    userStatus { userId isSignedIn username }
  }`,
});

export const STREAK_QUERY = JSON.stringify({
  query: `query getStreakCounter {
    streakCounter {
      streakCount
      daysSkipped
      currentDayCompleted
    }
  }`,
});

// ---------- cookies / csrf ----------

export function getCookie(name) {
  return new Promise((resolve) =>
    chrome.cookies.get({ url: "https://leetcode.com", name }, (cookie) =>
      resolve(cookie ? cookie.value : "")
    )
  );
}

async function getCsrf(force = false) {
  if (!force && csrfCache.value && Date.now() < csrfCache.expires) {
    return csrfCache.value;
  }
  const value = await getCookie("csrftoken");
  if (value) csrfCache = { value, expires: Date.now() + CSRF_TTL_MS };
  return value;
}

// ---------- raw GraphQL request ----------

async function post(body, forceCsrf) {
  const csrf = await getCsrf(forceCsrf);
  return fetch("https://leetcode.com/graphql", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "x-csrftoken": csrf,
    },
    body,
  });
}

async function request(body) {
  let res = await post(body, false);
  if (res.status === 403) {
    // csrf token may have rotated: refresh once and retry
    res = await post(body, true);
  }
  if (!res.ok) throw new Error(`LeetCode HTTP ${res.status}`);

  const json = await res.json();
  if (json.errors && !json.data) {
    throw new Error("LeetCode GraphQL error: " + JSON.stringify(json.errors));
  }
  return json;
}

export function leetcodeGraphQL(body) {
  if (inflight.has(body)) return inflight.get(body);
  const promise = request(body).finally(() => inflight.delete(body));
  inflight.set(body, promise);
  return promise;
}

// ---------- snapshot (prefetched by background, read instantly by popup) ----------

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

export async function getSnapshot() {
  const data = await chrome.storage.local.get(SNAPSHOT_KEY);
  return data[SNAPSHOT_KEY] || null;
}

// A snapshot is only worth showing instantly if it's for today's challenge
// (LeetCode's daily challenge rolls over at 00:00 UTC).
export function isSnapshotCurrent(snapshot) {
  return !!snapshot && snapshot.challenge?.date === todayUTC();
}

// Fetches challenge + user + streak, saves them, and returns the snapshot.
// Throws if the challenge itself can't be fetched. User/streak failures
// keep their previous values instead of failing the whole refresh.
export async function fetchLeetCodeSnapshot() {
  const previous = await getSnapshot();

  const [challengeRes, userRes, streakRes] = await Promise.allSettled([
    leetcodeGraphQL(CHALLENGE_QUERY),
    leetcodeGraphQL(USER_QUERY),
    leetcodeGraphQL(STREAK_QUERY),
  ]);

  if (challengeRes.status === "rejected") throw challengeRes.reason;

  const raw = challengeRes.value?.data?.activeDailyCodingChallengeQuestion;
  if (!raw) throw new Error("Invalid LeetCode response");

  let userName = previous?.userName ?? null; // null = unknown, "" = signed out
  if (userRes.status === "fulfilled") {
    const user = userRes.value?.data?.userStatus;
    userName = user?.isSignedIn && user.username ? user.username : "";
  }

  let streak = previous?.streak ?? null;
  if (streakRes.status === "fulfilled") {
    const counter = streakRes.value?.data?.streakCounter;
    streak = counter ? counter.streakCount : null;
  }

  const snapshot = {
    fetchedAt: Date.now(),
    challenge: {
      date: raw.date,
      userStatus: raw.userStatus,
      link: raw.link,
      frontendId: raw.question.frontendQuestionId ?? null,
      title: raw.question.title,
      difficulty: raw.question.difficulty,
      topicTags: (raw.question.topicTags || []).map((t) => t.name),
    },
    userName,
    streak,
  };

  await chrome.storage.local.set({ [SNAPSHOT_KEY]: snapshot });
  return snapshot;
}
