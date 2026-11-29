import { fetchFrontendId, fetchSubmission } from "../github/sync.js";
import { getGitHubState, isReady } from "../github/store.js";
import { getDifficulty, getLanguageExtension, problemSlug } from "../github/util.js";
import { publishPost } from "./api.js";
import { renderCardPng } from "./card.js";
import { buildDraftText, countMistakes } from "./draft.js";
import { getLinkedInState, isConnected, logAttempt, saveDraft } from "./store.js";

const ACCEPTED = 10;
const RECENT_SECONDS = 3 * 60;

const seconds = (t) => (t > 1e12 ? Math.floor(t / 1000) : t);

/**
 * Called for every submission page the user lands on. Logs the attempt, and when it was
 * Accepted (and fresh) builds a LinkedIn draft: text, mistakes count and share image.
 * Never throws.
 */
export async function handleLinkedInSubmission(submissionId, { manual = false } = {}, deps = {}) {
  const render = deps.render || renderCardPng;
  const id = String(submissionId);
  try {
    const state = await getLinkedInState();
    if (!manual && !state.linkedinDraftsEnabled) return { status: "skipped", reason: "Drafts are off" };

    const details = await fetchSubmission(id);
    const when = seconds(details.timestamp);
    const attempts = await logAttempt(details.question.titleSlug, id, details.statusCode, when);

    if (details.statusCode !== ACCEPTED) return { status: "skipped", reason: "Not an accepted submission" };
    if (!manual && Date.now() / 1000 - when > RECENT_SECONDS) {
      return { status: "skipped", reason: "Not a fresh submission" };
    }
    if (!manual && state.linkedinDraft?.id === id) return { status: "skipped", reason: "Draft already exists" };

    const frontendId = await fetchFrontendId(details.question.titleSlug);
    const slug = problemSlug(frontendId, details.question.titleSlug);
    const github = await getGitHubState();

    const data = {
      frontendId,
      title: details.question.title,
      difficulty: getDifficulty(details.question.difficulty),
      language: details.lang.verboseName || details.lang.name,
      extension: getLanguageExtension(details.lang),
      runtimeDisplay: details.runtimeDisplay,
      runtimePercentile: details.runtimePercentile,
      memoryDisplay: details.memoryDisplay,
      memoryPercentile: details.memoryPercentile,
      topics: (details.question.topicTags || []).map((t) => t.name),
      mistakes: countMistakes(attempts, when),
      repoUrl: isReady(github) ? `https://github.com/${github.githubRepo}/tree/HEAD/${slug}` : null,
      code: details.code,
    };

    const draft = {
      id,
      createdAt: Date.now(),
      title: `#${frontendId} ${data.title}`,
      text: buildDraftText(data),
      imageBase64: await render(data),
      altText: `LeetCode #${frontendId} ${data.title}: accepted solution in ${data.language}`,
      posted: null,
    };
    await saveDraft(draft);

    if (state.linkedinAutoPost && isConnected(state)) {
      const posted = await postDraft(draft, draft.text, deps);
      return { status: "ok", draft: draft.title, autoPosted: posted.ok, error: posted.error };
    }
    return { status: "ok", draft: draft.title };
  } catch (error) {
    return { status: "error", error: error.message || String(error) };
  }
}

/** Publishes the stored draft (with the user's edited text) via the LinkedIn API. */
export async function postDraft(draft, text, deps = {}) {
  const publish = deps.publish || publishPost;
  try {
    const state = await getLinkedInState();
    if (!isConnected(state)) {
      return { ok: false, error: "LinkedIn isn't connected (or the token expired). Connect it in Settings." };
    }
    const result = await publish(state, { text, imageBase64: draft.imageBase64, altText: draft.altText });
    await saveDraft({ ...draft, text, posted: { at: Date.now(), url: result.url } });
    return { ok: true, url: result.url };
  } catch (error) {
    return { ok: false, error: error.message || String(error) };
  }
}
