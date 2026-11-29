import { leetcodeGraphQL } from "../leetcode.js";
import { getFile, upsertFile } from "./api.js";
import { appendProblemToReadme, sortTopicsInReadme } from "./readmeTopics.js";
import { mergeStatsWithRepo } from "./stats.js";
import { getGitHubState, isReady, recordProblem, saveLastSync } from "./store.js";
import {
  capitalize,
  formatStats,
  getDifficulty,
  getLanguageExtension,
  problemSlug,
  sleep,
} from "./util.js";

const ACCEPTED = 10; // LeetCode status code for "Accepted"
const RECENT_SECONDS = 3 * 60; // auto mode ignores older submissions (e.g. clicking an old one)
const readmeFilename = "README.md";
const defaultRepoReadme =
  "A collection of LeetCode solutions, synced automatically with [Recap](https://github.com/anshukumar2932/Recap).";

const SUBMISSION_QUERY = (id) =>
  JSON.stringify({
    operationName: "submissionDetails",
    variables: { submissionId: Number(id) },
    query: `query submissionDetails($submissionId: Int!) {
      submissionDetails(submissionId: $submissionId) {
        runtimeDisplay
        runtimePercentile
        memoryDisplay
        memoryPercentile
        code
        timestamp
        statusCode
        lang { name verboseName }
        question {
          questionId
          title
          titleSlug
          content
          difficulty
          topicTags { name slug }
        }
      }
    }`,
  });

// submissionDetails.question has only the internal id, so the number shown on
// leetcode.com (questionFrontendId) comes from a second query, as LeetHub does.
const FRONTEND_ID_QUERY = (titleSlug) =>
  JSON.stringify({
    operationName: "questionDetail",
    variables: { titleSlug },
    query: `query questionDetail($titleSlug: String!) {
      question(titleSlug: $titleSlug) { questionFrontendId }
    }`,
  });

/** Polls until LeetCode has finished judging the submission. */
export async function fetchSubmission(submissionId, { attempts = 20, delayMs = 1500 } = {}) {
  for (let i = 0; i < attempts; i++) {
    const json = await leetcodeGraphQL(SUBMISSION_QUERY(submissionId));
    const details = json?.data?.submissionDetails;
    if (details && typeof details.statusCode === "number" && details.statusCode >= ACCEPTED) {
      return details;
    }
    await sleep(delayMs);
  }
  throw new Error("LeetCode is still judging this submission.");
}

export async function fetchFrontendId(titleSlug) {
  const json = await leetcodeGraphQL(FRONTEND_ID_QUERY(titleSlug));
  const id = json?.data?.question?.questionFrontendId;
  if (!id) throw new Error("Couldn't read the problem number from LeetCode.");
  return id;
}

function problemReadme(details, frontendId) {
  const { question } = details;
  const url = `https://leetcode.com/problems/${question.titleSlug}/`;
  return `<h2><a href="${url}">${frontendId}. ${question.title}</a></h2><h3>${capitalize(
    getDifficulty(question.difficulty)
  )}</h3><hr>${question.content ?? ""}`;
}

async function updateTopicsReadme(token, repo, topicTags, slug) {
  if (!topicTags?.length) return { path: readmeFilename, changed: false };

  const existing = await getFile(token, repo, readmeFilename);
  let readme = existing ? existing.text : defaultRepoReadme;
  for (const topic of topicTags) {
    readme = appendProblemToReadme(topic.name, readme, repo, slug);
  }
  readme = sortTopicsInReadme(readme);
  return upsertFile(token, repo, readmeFilename, readme, "Update README - Topic Tags");
}

function isFresh(details) {
  const seconds = details.timestamp > 1e12 ? details.timestamp / 1000 : details.timestamp;
  return Date.now() / 1000 - seconds <= RECENT_SECONDS;
}

const inflight = new Map();

/**
 * Commits one accepted submission to the linked repo.
 * Resolves to { status: "ok" | "skipped" | "error", ... } and never throws.
 */
export function syncSubmission(submissionId, { manual = false } = {}) {
  const id = String(submissionId);
  if (inflight.has(id)) return inflight.get(id);

  const promise = run(id, manual)
    .catch((error) => ({ status: "error", error: error.message || String(error) }))
    .then(async (result) => {
      if (result.status !== "skipped") {
        await saveLastSync({
          at: Date.now(),
          submissionId: id,
          status: result.status,
          problem: result.problem ?? null,
          error: result.error ?? null,
        });
      }
      return result;
    })
    .finally(() => inflight.delete(id));

  inflight.set(id, promise);
  return promise;
}

async function run(id, manual) {
  const state = await getGitHubState();
  if (!isReady(state)) {
    // Not connected: still look at the verdict so Recap can offer to connect GitHub.
    const details = await fetchSubmission(id).catch(() => null);
    const accepted = !!details && details.statusCode === ACCEPTED && isFresh(details);
    return { status: "skipped", reason: "GitHub isn't connected", accepted };
  }
  if (!manual && !state.githubAutoSync) return { status: "skipped", reason: "Auto-commit is off" };
  if (!manual && state.githubLastSync?.submissionId === id && state.githubLastSync.status === "ok") {
    return { status: "skipped", reason: "Already committed" };
  }

  const { githubToken: token, githubRepo: repo } = state;

  const details = await fetchSubmission(id);
  if (details.statusCode !== ACCEPTED) return { status: "skipped", reason: "Not an accepted submission" };

  if (!manual && !isFresh(details)) {
    return { status: "skipped", reason: "Not a fresh submission" };
  }

  const frontendId = await fetchFrontendId(details.question.titleSlug);
  const slug = problemSlug(frontendId, details.question.titleSlug);
  const difficulty = getDifficulty(details.question.difficulty);
  const filename = slug + getLanguageExtension(details.lang);

  // Sequential on purpose: parallel writes to one repo make GitHub answer 409.
  const files = [];
  files.push(await upsertFile(token, repo, `${slug}/${filename}`, details.code, formatStats(details)));
  files.push(
    await upsertFile(token, repo, `${slug}/README.md`, problemReadme(details, frontendId), "Create README - Recap")
  );
  files.push(await updateTopicsReadme(token, repo, details.question.topicTags, slug));

  await recordProblem(slug, difficulty);
  await mergeStatsWithRepo(token, repo);

  return {
    status: "ok",
    problem: slug,
    repo,
    changed: files.filter((f) => f.changed).map((f) => f.path),
  };
}
