import { fetchFrontendId, fetchSubmission, isFresh } from "../github/sync.js";
import { getGitHubState } from "../github/store.js";
import { createPost, LinkedInError } from "./api.js";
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

const defaultDeps = {
  loadSubmission: fetchSubmission,
  loadFrontendId: fetchFrontendId,
  fresh: isFresh,
  post: createPost,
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

  const details = await deps.loadSubmission(id);
  if (details.statusCode !== ACCEPTED) return { status: "skipped", reason: "Not an accepted submission" };
  if (!deps.fresh(details)) return { status: "skipped", reason: "Not a fresh submission" };

  const { titleSlug, title } = details.question;
  const probKey = `prob:${titleSlug}`;
  const last = state.linkedinPosted[probKey];
  if (last && deps.now() - last < PROBLEM_WINDOW_MS) {
    return { status: "skipped", reason: "Already posted this problem today" };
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
    createdAt: deps.now(),
    attempts: 0,
  };

  return attempt(job, state, deps);
}

// One try at publishing a job. Failures that are worth retrying go to the queue.
async function attempt(job, state, deps) {
  // Reserve the keys first so a second trigger for the same submission can't double-post.
  await markPosted(job.keys, deps.now());
  try {
    await deps.post(state.linkedinToken, {
      memberId: state.linkedinMemberId,
      text: job.text,
      visibility: job.visibility,
    });
    return { status: "ok", problem: job.problem };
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
