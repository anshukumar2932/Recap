import { fetchFrontendId, fetchSubmission, isFresh } from "../github/sync.js";
import { getGitHubState } from "../github/store.js";
import { createPost, LinkedInError, uploadImage } from "./api.js";
import { stampImage } from "./stamp.js";
import { postVariables, renderTemplate } from "./post.js";
import {
  getLinkedInState,
  isConnected,
  isExpired,
  pruneLedger,
  saveLastPost,
} from "./store.js";

const ACCEPTED = 10; // LeetCode status code for "Accepted"
export const RETRY_ALARM = "Recap-LinkedIn-Retry";
const PROBLEM_WINDOW_MS = 24 * 60 * 60 * 1000; // one post per problem per day
const QUEUE_MAX_AGE_MS = 6 * 60 * 60 * 1000; // "solved today" goes stale
const MAX_ATTEMPTS = 4;
const BACKOFF_MINUTES = [5, 15, 60];
<<<<<<< HEAD
const noScreenshot = (reason) =>
  `Not posted: the screenshot couldn't be taken${reason ? ` because ${reason}` : ""}. Keep the LeetCode problem tab in front and try Post from the popup.`;

const hostOf = (url) => {
  try {
    return new URL(url).hostname || "a browser page";
  } catch (e) {
    return "another page";
  }
};
=======
const NO_SCREENSHOT = "Not posted: the screenshot couldn't be taken. Keep the LeetCode problem tab open and try Post from the popup.";
>>>>>>> origin/main

/**
 * Screenshot of the visible part of the active LeetCode problem tab, as a JPEG data URL.
 * Resolves to "" when it can't be taken safely (permission not granted, or the active tab
 * isn't a LeetCode problem page), so a post never contains some other page.
<<<<<<< HEAD
 * onFail receives the reason in words.
 */
export async function captureProblemTab(onFail = () => {}) {
  try {
    for (let tries = 1; ; tries++) {
      // looked up on every try, so a retry never captures a tab the user has since switched to
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      if (!tab) {
        onFail("no active tab was found in the last used window");
        return "";
      }
      if (!/^https:\/\/leetcode\.com\/problems\//.test(tab.url || "")) {
        const where = tab.url ? `on ${hostOf(tab.url)}` : "not a LeetCode page";
        onFail(`the tab in front was ${where}${tab.url ? ", not a LeetCode problem page" : ""}`);
        return "";
      }
      try {
        return await chrome.tabs.captureVisibleTab(tab.windowId, { format: "jpeg", quality: 80 });
      } catch (e) {
        if (tries >= 2) throw e;
        await new Promise((resolve) => setTimeout(resolve, 700)); // e.g. a tab was being dragged
      }
    }
  } catch (e) {
    const message = e?.message || String(e);
    const hint = /all_urls|activeTab|permission/i.test(message)
      ? " (turn \"Attach a screenshot\" off and on again in Settings to grant access)"
      : "";
    onFail(`Chrome refused: ${message.replace(/\.$/, "")}${hint}`);
=======
 */
export async function captureProblemTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab || !/^https:\/\/leetcode\.com\/problems\//.test(tab.url || "")) return "";
    return await chrome.tabs.captureVisibleTab(tab.windowId, { format: "jpeg", quality: 80 });
  } catch (e) {
>>>>>>> origin/main
    return "";
  }
}

const dataUrlToBlob = async (dataUrl) => (await fetch(dataUrl)).blob();

const defaultDeps = {
  loadSubmission: fetchSubmission,
  loadFrontendId: fetchFrontendId,
  fresh: isFresh,
  post: createPost,
  upload: uploadImage,
  screenshot: captureProblemTab,
  stamp: stampImage,
  toBlob: dataUrlToBlob,
  now: () => Date.now(),
  schedule: (minutes) => chrome.alarms.create(RETRY_ALARM, { delayInMinutes: minutes }),
  repoIsPublic,
};

/** A repo is public only if GitHub answers a request that carries no credentials. */
export async function repoIsPublic(repo, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(`https://api.github.com/repos/${repo}`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) return false;
    const data = await res.json();
    return data.private === false;
  } catch (e) {
    return false;
  }
}

const inflight = new Map();

/**
 * Publishes a LinkedIn post for one accepted LeetCode submission.
 * Resolves to { status: "ok" | "skipped" | "queued" | "error", ... } and never throws.
 */
export function publishAccepted(submissionId, overrides = {}) {
  const id = String(submissionId);
  if (inflight.has(id)) return inflight.get(id);
  const deps = { ...defaultDeps, ...overrides };

  const promise = run(id, deps)
    .catch((error) => ({
      status: "error",
      error: error.message || String(error),
      authError: !!error.authError,
    }))
    .then(async (result) => {
      if (result.status !== "skipped") {
        await saveLastPost({
          at: deps.now(),
          submissionId: id,
          status: result.status,
          problem: result.problem ?? null,
          error: result.error ?? null,
          authError: result.authError ?? false,
        });
      }
      return result;
    })
    .finally(() => inflight.delete(id));

  inflight.set(id, promise);
  return promise;
}

async function run(id, deps) {
  const state = await getLinkedInState();
  if (!state.linkedinAutoPost) return { status: "skipped", reason: "Automatic posting is off" };
  if (!state.linkedinToken) return { status: "skipped", reason: "LinkedIn isn't connected" };
  if (isExpired(state, deps.now())) {
    return { status: "error", error: "LinkedIn login expired. Sign in again.", authError: true };
  }

  const subKey = `sub:${id}`;
  if (state.linkedinPosted[subKey]) return { status: "skipped", reason: "Already posted" };

  const { linkedinPending } = await chrome.storage.local.get({ linkedinPending: null });
  if (!deps.confirmed && linkedinPending?.keys[0] === subKey) {
    return { status: "skipped", reason: "Waiting for your confirmation" };
  }

  const details = await deps.loadSubmission(id);
  if (details.statusCode !== ACCEPTED) return { status: "skipped", reason: "Not an accepted submission" };
  if (!deps.fresh(details)) return { status: "skipped", reason: "Not a fresh submission" };

  const { titleSlug, title } = details.question;
  const probKey = `prob:${titleSlug}`;
  const last = state.linkedinPosted[probKey];
  if (last && deps.now() - last < PROBLEM_WINDOW_MS) {
    return { status: "skipped", reason: "Already posted this problem today" };
  }

  // Taken now, while the result is still on screen (before the slower network calls below).
<<<<<<< HEAD
  let why = "";
  let image = state.linkedinAttachScreenshot ? await deps.screenshot((reason) => (why = reason)) : "";
  if (state.linkedinAttachScreenshot && !image) {
    return { status: "error", problem: title, error: noScreenshot(why) };
=======
  let image = state.linkedinAttachScreenshot ? await deps.screenshot() : "";
  if (state.linkedinAttachScreenshot && !image) {
    return { status: "error", problem: title, error: NO_SCREENSHOT };
>>>>>>> origin/main
  }
  if (image && state.linkedinStampScreenshot) {
    try {
      image = await deps.stamp(image);
    } catch (e) {
      /* the plain screenshot is still fine */
    }
  }

  const frontendId = await deps.loadFrontendId(titleSlug);

  // The solution link goes in only when the GitHub repo is public, so a private repo's
  // name is never published and nobody gets a dead link.
  let repoUrl = "";
  if (state.linkedinIncludeRepo) {
    const { githubRepo } = await getGitHubState();
    if (githubRepo && (await deps.repoIsPublic(githubRepo))) repoUrl = `https://github.com/${githubRepo}`;
  }

  const text = renderTemplate(state.linkedinTemplate, postVariables({ details, frontendId, repoUrl }));
  const job = {
    text,
    visibility: state.linkedinVisibility,
    keys: [subKey, probKey],
    problem: `${frontendId}. ${title}`,
    image,
    createdAt: deps.now(),
    attempts: 0,
  };

  if (state.linkedinAskFirst && !deps.confirmed) {
    await chrome.storage.local.set({ linkedinPending: job });
    return { status: "skipped", pending: true, problem: job.problem };
  }
  return attempt(job, state, deps);
}

/** Posts or discards the post that is waiting for the user's answer. */
export async function resolvePending(post, overrides = {}) {
  const deps = { ...defaultDeps, ...overrides };
  const { linkedinPending: job } = await chrome.storage.local.get({ linkedinPending: null });
  await chrome.storage.local.remove("linkedinPending");
  if (!job || !post) return null;
  if (deps.now() - job.createdAt > QUEUE_MAX_AGE_MS) {
    return { status: "error", error: "Not posted: the request expired." };
  }
  const state = await getLinkedInState();
  if (!state.linkedinAutoPost || !isConnected(state)) return null;
  const result = await attempt(job, state, deps);
  await saveLastPost({ at: deps.now(), status: result.status, problem: job.problem, error: result.error ?? null, authError: !!result.authError });
  return result;
}

// One try at publishing a job. Failures that are worth retrying go to the queue.
async function attempt(job, state, deps) {
  // Reserve the keys first so a second trigger for the same submission can't double-post.
  await markPosted(job.keys, deps.now());
  try {
    // If the image upload fails, stop here: no post without its screenshot.
    let imageUrn;
    if (job.image) {
      const blob = await deps.toBlob(job.image);
      imageUrn = await deps.upload(state.linkedinToken, { memberId: state.linkedinMemberId, image: blob });
    }
    await deps.post(state.linkedinToken, {
      memberId: state.linkedinMemberId,
      text: job.text,
      visibility: job.visibility,
      imageUrn,
      imageAlt: job.problem ? `LeetCode ${job.problem}, accepted` : "",
    });
    return { status: "ok", problem: job.problem, screenshotCaptured: !!imageUrn };
  } catch (error) {
    if (error.duplicate) return { status: "ok", problem: job.problem }; // it's already there
    if (error instanceof LinkedInError && error.retryable) {
      // keys stay reserved while queued, so the same submission isn't posted twice
      await enqueue({ ...job, attempts: job.attempts + 1 }, deps);
      return { status: "queued", problem: job.problem, error: error.message };
    }
    await unmark(job.keys);
    return { status: "error", problem: job.problem, error: error.message, authError: !!error.authError };
  }
}

async function markPosted(keys, at) {
  const { linkedinPosted } = await getLinkedInState();
  const next = { ...linkedinPosted };
  for (const key of keys) next[key] = at;
  await chrome.storage.local.set({ linkedinPosted: pruneLedger(next, at) });
}

async function unmark(keys) {
  const { linkedinPosted } = await getLinkedInState();
  const next = { ...linkedinPosted };
  for (const key of keys) delete next[key];
  await chrome.storage.local.set({ linkedinPosted: next });
}

async function enqueue(job, deps) {
  const { linkedinQueue } = await getLinkedInState();
  const rest = linkedinQueue.filter((j) => j.keys[0] !== job.keys[0]);
  await chrome.storage.local.set({ linkedinQueue: [...rest, job] });
  deps.schedule(BACKOFF_MINUTES[Math.min(job.attempts - 1, BACKOFF_MINUTES.length - 1)]);
}

/**
 * Retries queued posts (called from the retry alarm). Drops posts that are too old, out of
 * attempts, or no longer wanted. Resolves to a list of per-post results.
 */
export async function flushQueue(overrides = {}) {
  const deps = { ...defaultDeps, ...overrides };
  const state = await getLinkedInState();
  const queue = state.linkedinQueue;
  if (!queue.length) return [];

  await chrome.storage.local.set({ linkedinQueue: [] });
  const results = [];

  for (const job of queue) {
    const stale = deps.now() - job.createdAt > QUEUE_MAX_AGE_MS;
    if (stale || job.attempts >= MAX_ATTEMPTS || !state.linkedinAutoPost || !isConnected(state)) {
      results.push({ status: "dropped", problem: job.problem });
      continue;
    }
    const result = await attempt(job, state, deps);
    await saveLastPost({
      at: deps.now(),
      submissionId: job.keys[0].replace("sub:", ""),
      status: result.status,
      problem: result.problem ?? null,
      error: result.error ?? null,
      authError: result.authError ?? false,
    });
    results.push(result);
  }
  return results;
}


/**
 * Publishes a LinkedIn post for a problem by slug (manual posting from popup).
 * Resolves to { status: "ok" | "skipped" | "error", problem?, error? } and never throws.
 */
export async function publishProblemBySlug(problemSlug, overrides = {}) {
  const deps = { ...defaultDeps, ...overrides };

  try {
    const state = await getLinkedInState();
    if (!state.linkedinAutoPost) return { status: "skipped", reason: "Automatic posting is off" };
    if (!state.linkedinToken) return { status: "skipped", reason: "LinkedIn isn't connected" };
    if (isExpired(state, deps.now())) {
      return { status: "error", error: "LinkedIn login expired. Sign in again.", authError: true };
    }

    // Fetch problem details from LeetCode API
    const response = await fetch(`https://leetcode.com/graphql/`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Referer": "https://leetcode.com/problems/" + problemSlug,
      },
      body: JSON.stringify({
        query: `query getProblem($titleSlug: String!) {
          question(titleSlug: $titleSlug) {
            questionId
            questionFrontendId
            title
            titleSlug
            difficulty
            topicTags { name }
          }
        }`,
        variables: { titleSlug: problemSlug },
      }),
    });

    const json = await response.json();
    if (json.errors || !json.data?.question) {
      console.error("LeetCode GraphQL error:", json.errors);
      return { status: "error", error: "Couldn't find the problem" };
    }

    const problem = json.data.question;
    const probKey = `prob:${problem.titleSlug}`;
    const last = state.linkedinPosted[probKey];
    if (last && deps.now() - last < PROBLEM_WINDOW_MS) {
      return { status: "skipped", reason: "Already posted this problem today", problem: problem.title };
    }

    // Capture screenshot if enabled
<<<<<<< HEAD
    let why = "";
    let image = state.linkedinAttachScreenshot ? await deps.screenshot((reason) => (why = reason)) : "";
    const screenshotCaptured = !!image;
    if (state.linkedinAttachScreenshot && !image) {
      return { status: "error", problem: problem.title, error: noScreenshot(why) };
=======
    let image = state.linkedinAttachScreenshot ? await deps.screenshot() : "";
    const screenshotCaptured = !!image;
    if (state.linkedinAttachScreenshot && !image) {
      return { status: "error", problem: problem.title, error: NO_SCREENSHOT };
>>>>>>> origin/main
    }
    if (image && state.linkedinStampScreenshot) {
      try {
        image = await deps.stamp(image);
      } catch (e) {
        /* the plain screenshot is still fine */
      }
    }

    const frontendId = problem.questionFrontendId || problem.questionId;

    // The solution link goes in only when the GitHub repo is public
    let repoUrl = "";
    if (state.linkedinIncludeRepo) {
      const { githubRepo } = await getGitHubState();
      if (githubRepo && (await deps.repoIsPublic(githubRepo))) repoUrl = `https://github.com/${githubRepo}`;
    }

    const text = renderTemplate(state.linkedinTemplate, postVariables({
      details: {
        question: {
          titleSlug: problem.titleSlug,
          title: problem.title,
          difficulty: problem.difficulty,
          topicTags: problem.topicTags || [],
        },
        lang: "",
        statusCode: 10,
      },
      frontendId,
      repoUrl,
    }));

    const job = {
      text,
      visibility: state.linkedinVisibility,
      keys: [probKey],
      problem: `${frontendId}. ${problem.title}`,
      image,
      createdAt: deps.now(),
      attempts: 0,
    };

    return attempt(job, state, deps).then(result => ({
      ...result,
      screenshotCaptured
    }));
  } catch (error) {
    return {
      status: "error",
      error: error.message || String(error),
      authError: false,
    };
  }
}
