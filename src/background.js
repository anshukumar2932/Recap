import { fetchCodeforcesStreak } from "./codeforces";
import { fetchLeetCodeSnapshot, getCookie, isSnapshotCurrent } from "./leetcode";
import { syncSubmission } from "./github/sync";
import { addLog } from "./log";
import { flushQueue, publishAccepted, publishProblemBySlug, resolvePending, RETRY_ALARM as LINKEDIN_RETRY_ALARM } from "./linkedin/publish";

const LEETCODE_ALARM = "Leetcode-Reminder";
const CODEFORCES_ALARM = "Codeforces-Reminder";

const LEETCODE_NOTIF = "Leetcode Reminder";
const LEETCODE_ERROR_NOTIF = "Leetcode Reminder Error";
const CODEFORCES_NOTIF = "Codeforces Reminder";
const GITHUB_NOTIF = "GitHub Sync";
const GITHUB_CONNECT_NOTIF = "GitHub Connect";
const LINKEDIN_NOTIF = "LinkedIn Post";
const LINKEDIN_CONNECT_NOTIF = "LinkedIn Connect";
const NUDGE_EVERY_MS = 24 * 60 * 60 * 1000;
const AUTH_NUDGE_EVERY_MS = 6 * 60 * 60 * 1000;
const CODEFORCES_NETWORK_RETRY_MINUTES = 15; // offline / blocked: try again soon, not in 2 hours

const CODEFORCES_RETRY_MINUTES = 120; // mirrors LeetCode's own retry pattern

const DEFAULT_SETTINGS = {
  remindersEnabled: true,
  leetcodeEnabled: true,
  retryInterval: 30,
  notificationsEnabled: true,
  codeforcesEnabled: false,
  codeforcesHandle: "",
  dailyCheckHourUTC: 0,
  dailyCheckMinuteUTC: 0,
};

// Keys that require rebuilding alarms
const RESCHEDULE_KEYS = [
  "remindersEnabled",
  "leetcodeEnabled",
  "retryInterval",
  "dailyCheckHourUTC",
  "dailyCheckMinuteUTC",
  "codeforcesEnabled",
  "codeforcesHandle",
];

// Keys that only affect notification visibility, never alarm timing
const NOTIFICATION_ONLY_KEYS = ["notificationsEnabled"];

function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(DEFAULT_SETTINGS, (data) => resolve(data));
  });
}

function clearNotification(id) {
  return new Promise((resolve) => chrome.notifications.clear(id, () => resolve()));
}

function createNotification(id, options) {
  return new Promise((resolve) =>
    chrome.notifications.create(id, options, () => {
      if (chrome.runtime.lastError) {
        console.error("Notification failed:", chrome.runtime.lastError.message);
      }
      resolve();
    })
  );
}

// ---------- failure counters, persisted across SW restarts ----------

async function getFailureCount(key) {
  const data = await new Promise((resolve) =>
    chrome.storage.local.get({ [key]: 0 }, resolve)
  );
  return data[key];
}

async function setFailureCount(key, value) {
  await chrome.storage.local.set({ [key]: value });
}

// ---------- Prefetch ----------
// There is no separate prefetch timer. The LeetCode/Codeforces alarms below
// (first check at the daily time, then every `retryInterval` minutes until the
// challenge is done, then sleep until the next daily time) already fetch fresh
// data and save it for the popup. prefetchAll() is only a one-off warm-up.

async function prefetchCodeforces(handle) {
  const data = await fetchCodeforcesStreak(handle);
  await chrome.storage.local.set({
    codeforcesSnapshot: { handle, data, fetchedAt: Date.now() },
  });
}

async function prefetchAll() {
  const settings = await getSettings();
  const jobs = [fetchLeetCodeSnapshot()];
  if (settings.codeforcesEnabled && settings.codeforcesHandle) {
    jobs.push(prefetchCodeforces(settings.codeforcesHandle));
  }
  const results = await Promise.allSettled(jobs);
  results.forEach((r) => {
    if (r.status === "rejected") console.log("Prefetch failed:", r.reason);
  });
}

// ---------- Shared scheduling ----------

function nextDailyInstant(hourUTC, minuteUTC) {
  const now = new Date();
  const next = new Date();
  next.setUTCHours(hourUTC, minuteUTC, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setUTCDate(next.getUTCDate() + 1);
  }
  return next.getTime();
}

// ---------- LeetCode scheduling ----------

function scheduleLeetCodeDailyCheck(hourUTC, minuteUTC) {
  chrome.alarms.create(LEETCODE_ALARM, { when: nextDailyInstant(hourUTC, minuteUTC) });
}

function scheduleLeetCodeRetry(retryInterval) {
  chrome.alarms.create(LEETCODE_ALARM, { delayInMinutes: retryInterval });
}

function clearLeetCodeAlarm() {
  return chrome.alarms.clear(LEETCODE_ALARM);
}

// ---------- Codeforces scheduling ----------

function scheduleCodeforcesDailyCheck(hourUTC, minuteUTC) {
  chrome.alarms.create(CODEFORCES_ALARM, { when: nextDailyInstant(hourUTC, minuteUTC) });
}

function scheduleCodeforcesRetry(minutes = CODEFORCES_RETRY_MINUTES) {
  chrome.alarms.create(CODEFORCES_ALARM, { delayInMinutes: minutes });
}

function clearCodeforcesAlarm() {
  return chrome.alarms.clear(CODEFORCES_ALARM);
}

// ---------- Rebuild schedules from current settings (serialized) ----------

async function rescheduleFromSettings() {
  const settings = await getSettings();

  await clearLeetCodeAlarm();
  if (settings.remindersEnabled && settings.leetcodeEnabled) {
    scheduleLeetCodeDailyCheck(settings.dailyCheckHourUTC, settings.dailyCheckMinuteUTC);
  } else {
    await clearNotification(LEETCODE_NOTIF);
    await clearNotification(LEETCODE_ERROR_NOTIF);
    await setFailureCount("leetcodeConsecutiveFailures", 0);
  }

  await clearCodeforcesAlarm();
  if (settings.remindersEnabled && settings.codeforcesEnabled && settings.codeforcesHandle) {
    scheduleCodeforcesDailyCheck(settings.dailyCheckHourUTC, settings.dailyCheckMinuteUTC);
  } else {
    await clearNotification(CODEFORCES_NOTIF);
    await setFailureCount("codeforcesConsecutiveFailures", 0);
  }

}

// Serialize all reschedule requests through one promise chain so concurrent
// triggers (startup + storage change, or rapid settings edits) can't race.
let reschedulePromise = Promise.resolve();
function requestReschedule() {
  reschedulePromise = reschedulePromise.catch(() => {}).then(rescheduleFromSettings);
  return reschedulePromise;
}

function onStartupOrInstall() {
  requestReschedule();
  prefetchAll(); // one-off warm-up so the first popup open is instant
}

chrome.runtime.onStartup.addListener(onStartupOrInstall);
chrome.runtime.onInstalled.addListener(onStartupOrInstall);

chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== "local") return;

  // The popup (or anything else) refreshed the snapshot and today's challenge
  // is done: stop the retry loop now instead of waiting for the next alarm.
  if ("leetcodeSnapshot" in changes) {
    const snapshot = changes.leetcodeSnapshot.newValue;
    if (snapshot?.challenge?.userStatus === "Finish" && isSnapshotCurrent(snapshot)) {
      const settings = await getSettings();
      if (settings.remindersEnabled && settings.leetcodeEnabled) {
        await clearNotification(LEETCODE_NOTIF);
        await chrome.storage.local.remove("pendingProblemUrl");
        scheduleLeetCodeDailyCheck(settings.dailyCheckHourUTC, settings.dailyCheckMinuteUTC);
      }
    }
    return;
  }

  if (RESCHEDULE_KEYS.some((key) => key in changes)) {
    requestReschedule();
    prefetchAll(); // e.g. a new Codeforces handle should show up in the popup immediately
    return; // reschedule already clears notifications where relevant
  }

  if (NOTIFICATION_ONLY_KEYS.some((key) => key in changes)) {
    const settings = await getSettings();
    if (!settings.notificationsEnabled) {
      chrome.notifications.clear(LEETCODE_NOTIF);
      chrome.notifications.clear(LEETCODE_ERROR_NOTIF);
      chrome.notifications.clear(CODEFORCES_NOTIF);
    }
    // Existing alarms/retries are left untouched — only visibility changes.
  }
});

// Refresh popup data right after the user signs in or out of LeetCode.
chrome.cookies.onChanged.addListener(({ cookie }) => {
  if (cookie.name === "LEETCODE_SESSION" && cookie.domain.includes("leetcode.com")) {
    prefetchAll();
  }
});

chrome.alarms.getAll((alarms) => {
  if (alarms.length === 0) {
    requestReschedule();
  }
});


// ---------- GitHub: commit accepted submissions ----------
// LeetCode's new UI pushes /problems/<slug>/submissions/<id>/ into the address bar
// when you hit Submit. That history change is our trigger; sync.js then waits for
// the verdict and only commits it if it was Accepted (and fresh).

const SUBMISSION_URL = /leetcode\.com\/problems\/[^/]+\/submissions\/(\d+)/;

// Two triggers can fire for one submit (the judging poll and the address-bar change),
// so a submission is only processed once at a time.
const activeSubmissions = new Map();

function handleSubmission(submissionId, manual) {
  const key = String(submissionId);
  if (activeSubmissions.has(key)) return activeSubmissions.get(key);
  const promise = runSubmission(key, manual).finally(() => activeSubmissions.delete(key));
  activeSubmissions.set(key, promise);
  return promise;
}

async function runSubmission(submissionId, manual) {
  const result = await syncSubmission(submissionId, { manual });
  const settings = await getSettings();

  if (result.status === "error") await addLog(`GitHub error: ${result.error}`);
  else if (result.status === "ok" && result.changed.length > 0) await addLog(`GitHub ok: ${result.problem}`);

  if (result.accepted && settings.notificationsEnabled) {
    const { githubNudgeAt = 0 } = await chrome.storage.local.get("githubNudgeAt");
    if (Date.now() - githubNudgeAt > NUDGE_EVERY_MS) {
      await chrome.storage.local.set({ githubNudgeAt: Date.now() });
      await createNotification(GITHUB_CONNECT_NOTIF, {
        type: "basic",
        iconUrl: "icon-128.png",
        title: "Save this solution to GitHub?",
        message: "Click to connect GitHub in Recap's Settings. Accepted solutions are then committed automatically.",
        priority: 0,
      });
    }
  }

  if (settings.notificationsEnabled) {
    if (result.status === "ok" && result.changed.length > 0) {
      await createNotification(GITHUB_NOTIF, {
        type: "basic",
        iconUrl: "icon-128.png",
        title: "Committed to GitHub",
        message: `${result.problem} \u2192 ${result.repo}`,
        priority: 0,
      });
    } else if (result.status === "error" && result.authError) {
      // GitHub rejected the saved login: say what to do instead of repeating "Bad credentials"
      const { githubAuthNudgeAt = 0 } = await chrome.storage.local.get("githubAuthNudgeAt");
      if (Date.now() - githubAuthNudgeAt > AUTH_NUDGE_EVERY_MS) {
        await chrome.storage.local.set({ githubAuthNudgeAt: Date.now() });
        await createNotification(GITHUB_CONNECT_NOTIF, {
          type: "basic",
          iconUrl: "icon-128.png",
          title: "GitHub login expired",
          message: "Recap can't commit until you sign in to GitHub again. Click to open Settings.",
          priority: 1,
        });
      }
    } else if (result.status === "error") {
      await createNotification(GITHUB_NOTIF, {
        type: "basic",
        iconUrl: "icon-128.png",
        title: "GitHub sync failed",
        message: result.error,
        priority: 1,
      });
    }
  }

  // LinkedIn runs after the GitHub step and never affects it. Re-syncing an old submission
  // by hand from the popup doesn't post.
  if (!manual) await postToLinkedIn(submissionId, settings);
  return result;
}

// ---------- LinkedIn: post accepted submissions ----------

const AUTH_NUDGE_KEY = "linkedinAuthNudgeAt";

async function notifyLinkedIn(result, settings) {
  // Format the log message more clearly
  let logMessage = `LinkedIn ${result.status}`;
  
  if (result.pending) {
    logMessage = "LinkedIn waiting for your confirmation";
  } else if (result.status === "skipped") {
    // Only show problem name for certain skip reasons, not all of them
    if (result.reason === "Not an accepted submission" || result.reason === "Already posted") {
      logMessage = `LinkedIn skipped: ${result.reason}`;
    } else {
      logMessage = `LinkedIn skipped: ${result.reason}`;
    }
  } else if (result.status === "error" || result.status === "queued") {
    logMessage = `LinkedIn ${result.status}`;
    if (result.problem) logMessage += `: ${result.problem}`;
    if (result.error) logMessage += ` - ${result.error}`;
  } else if (result.status === "ok") {
    logMessage = `LinkedIn ok`;
    if (result.problem) logMessage += `: ${result.problem}`;
  }
  
  await addLog(logMessage);
  if (result.pending) {
    await createNotification("linkedin-confirm", {
      type: "basic",
      iconUrl: "icon-128.png",
      title: "Post to LinkedIn?",
      message: result.problem,
      buttons: [{ title: "Post" }, { title: "Skip" }],
      requireInteraction: true,
      priority: 2,
    });
    return;
  }
  if (!settings.notificationsEnabled) return;
  if (result.status === "ok") {
    await createNotification(LINKEDIN_NOTIF, {
      type: "basic",
      iconUrl: "icon-128.png",
      title: "Posted to LinkedIn",
      message: result.problem,
      priority: 0,
    });
  } else if (result.status === "error" && result.authError) {
    const { [AUTH_NUDGE_KEY]: nudgedAt = 0 } = await chrome.storage.local.get(AUTH_NUDGE_KEY);
    if (Date.now() - nudgedAt > AUTH_NUDGE_EVERY_MS) {
      await chrome.storage.local.set({ [AUTH_NUDGE_KEY]: Date.now() });
      await createNotification(LINKEDIN_CONNECT_NOTIF, {
        type: "basic",
        iconUrl: "icon-128.png",
        title: "LinkedIn login expired",
        message: "Recap can't post until you sign in to LinkedIn again. Click to open Settings.",
        priority: 1,
      });
    }
  } else if (result.status === "error") {
    await createNotification(LINKEDIN_NOTIF, {
      type: "basic",
      iconUrl: "icon-128.png",
      title: "LinkedIn post failed",
      message: result.error,
      priority: 1,
    });
  }
  // "queued" stays quiet: the retry alarm reports the outcome.
}

async function postToLinkedIn(submissionId, settings) {
  const result = await publishAccepted(submissionId);
  await notifyLinkedIn(result, settings);
  return result;
}

async function postCurrentProblem(problemSlug, settings, submissionId) {
  if (!settings) settings = await getSettings();
  if (submissionId) {
    // Post from accepted submission (uses existing submission flow)
    const result = await publishAccepted(submissionId, { confirmed: true });
    await notifyLinkedIn(result, settings);
    return result;
  } else if (problemSlug) {
    // Post from problem slug (manual post)
    const result = await publishProblemBySlug(problemSlug);
    await notifyLinkedIn(result, settings);
    return result;
  }
  return { status: "error", error: "No submission or problem specified" };
}

chrome.webNavigation.onHistoryStateUpdated.addListener(
  (details) => {
    const match = details.url.match(SUBMISSION_URL);
    if (match) handleSubmission(match[1], false);
  },
  { url: [{ hostSuffix: "leetcode.com", pathContains: "/submissions/" }] }
);

// Earlier trigger: right after you press Submit, LeetCode starts polling
// /submissions/detail/<id>/check/ for the verdict. That request carries the submission id,
// so we can start watching the verdict immediately instead of waiting for the page to change.
chrome.webRequest.onBeforeRequest.addListener(
  (details) => {
    const match = details.url.match(/\/submissions\/detail\/(\d+)\/check/);
    if (match) handleSubmission(match[1], false);
  },
  { urls: ["https://leetcode.com/submissions/detail/*/check/*"] }
);

// Message from the popup: "Sync this submission" or "Post this submission"
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "github-sync-submission") {
    handleSubmission(message.submissionId, true).then(sendResponse);
    return true; // keep the channel open for the async response
  }
  if (message?.type === "linkedin-post-current") {
    if (message.submissionId) {
      // Post specific accepted submission
      postCurrentProblem(null, null, message.submissionId).then(sendResponse);
    } else if (message.problemSlug) {
      // Post by problem slug
      postCurrentProblem(message.problemSlug).then(sendResponse);
    }
    return true; // keep the channel open for the async response
  }
});

chrome.notifications.onButtonClicked.addListener(async (id, index) => {
  if (id !== "linkedin-confirm") return;
  chrome.notifications.clear(id);
  const result = await resolvePending(index === 0);
  if (result) await notifyLinkedIn(result, await getSettings());
});

// ---------- Notification click handler ----------

chrome.notifications.onClicked.addListener((notifId) => {
  if (notifId === GITHUB_CONNECT_NOTIF || notifId === LINKEDIN_CONNECT_NOTIF) {
    chrome.runtime.openOptionsPage();
    return;
  }
  if (notifId !== LEETCODE_NOTIF) return;

  chrome.storage.local.get("pendingProblemUrl", (data) => {
    if (data.pendingProblemUrl) {
      chrome.tabs.create({ url: data.pendingProblemUrl });
    }
  });
});

// ---------- LeetCode alarm handler ----------

async function handleLeetCodeAlarm(settings) {
  if (!settings.remindersEnabled || !settings.leetcodeEnabled) return;

  try {
    const session = await getCookie("LEETCODE_SESSION");
    if (!session) throw new Error("Not signed in to LeetCode");

    // Always a fresh fetch (reminders must not use stale status); it also
    // refreshes the snapshot the popup reads.
    const { challenge } = await fetchLeetCodeSnapshot();

    await setFailureCount("leetcodeConsecutiveFailures", 0);
    await clearNotification(LEETCODE_ERROR_NOTIF);

    if (challenge.userStatus !== "Finish") {
      await chrome.storage.local.set({
        pendingProblemUrl: "https://leetcode.com" + challenge.link,
      });

      if (settings.notificationsEnabled) {
        await clearNotification(LEETCODE_NOTIF);
        await createNotification(LEETCODE_NOTIF, {
          type: "basic",
          iconUrl: "icon-128.png",
          title: "Daily-Challenge Reminder!",
          message: "You haven't completed today's Problem: " + challenge.title,
          priority: 2,
        });
      }

      scheduleLeetCodeRetry(settings.retryInterval);
    } else {
      await clearNotification(LEETCODE_NOTIF);
      await chrome.storage.local.remove("pendingProblemUrl");
      scheduleLeetCodeDailyCheck(settings.dailyCheckHourUTC, settings.dailyCheckMinuteUTC);
    }
  } catch (error) {
    console.error("LeetCode check failed:", error);
    const failures = (await getFailureCount("leetcodeConsecutiveFailures")) + 1;
    await setFailureCount("leetcodeConsecutiveFailures", failures);

    if (failures === 3 && settings.notificationsEnabled) {
      await createNotification(LEETCODE_ERROR_NOTIF, {
        type: "basic",
        iconUrl: "icon-128.png",
        title: "Reminder check failing",
        message: "Couldn't reach LeetCode 3 times in a row — you may be signed out.",
        priority: 1,
      });
    }

    scheduleLeetCodeRetry(settings.retryInterval);
  }
}

// ---------- Codeforces alarm handler ----------

async function handleCodeforcesAlarm(settings) {
  if (!settings.codeforcesEnabled || !settings.codeforcesHandle) return;

  try {
    const data = await fetchCodeforcesStreak(settings.codeforcesHandle);
    const { solvedToday, streak } = data;
    await chrome.storage.local.set({
      codeforcesSnapshot: { handle: settings.codeforcesHandle, data, fetchedAt: Date.now() },
    });
    await setFailureCount("codeforcesConsecutiveFailures", 0);

    if (!solvedToday) {
      if (settings.notificationsEnabled) {
        await clearNotification(CODEFORCES_NOTIF);
        await createNotification(CODEFORCES_NOTIF, {
          type: "basic",
          iconUrl: "icon-128.png",
          title: "Codeforces streak reminder!",
          message: `No accepted submission today — current streak: ${streak} day${
            streak === 1 ? "" : "s"
          }.`,
          priority: 2,
        });
      }
      scheduleCodeforcesRetry();
    } else {
      await clearNotification(CODEFORCES_NOTIF);
      scheduleCodeforcesDailyCheck(settings.dailyCheckHourUTC, settings.dailyCheckMinuteUTC);
    }
  } catch (error) {
    // "Failed to fetch" is a network problem (offline, VPN, blocker), so retry soon.
    const offline = error instanceof TypeError;
    console[offline ? "warn" : "error"]("Codeforces check failed:", error);
    const failures = (await getFailureCount("codeforcesConsecutiveFailures")) + 1;
    await setFailureCount("codeforcesConsecutiveFailures", failures);
    scheduleCodeforcesRetry(offline ? CODEFORCES_NETWORK_RETRY_MINUTES : CODEFORCES_RETRY_MINUTES);
  }
}

// ---------- Single alarm dispatcher ----------

chrome.alarms.onAlarm.addListener(async (alarm) => {
  const settings = await getSettings();

  if (alarm.name === LEETCODE_ALARM) {
    await handleLeetCodeAlarm(settings);
  } else if (alarm.name === CODEFORCES_ALARM) {
    await handleCodeforcesAlarm(settings);
  } else if (alarm.name === LINKEDIN_RETRY_ALARM) {
    for (const result of await flushQueue()) {
      if (result.status !== "dropped") await notifyLinkedIn(result, settings);
    }
  }
});
