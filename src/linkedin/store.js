const DEFAULTS = {
  linkedinDraftsEnabled: true, // build a draft after each accepted solution (local only)
  linkedinAutoPost: false, // publish without review (needs the API connection)
  linkedinClientId: "",
  linkedinClientSecret: "",
  linkedinToken: "",
  linkedinTokenExpires: 0,
  linkedinUrn: "",
  linkedinName: "",
  linkedinDraft: null,
  attemptLog: {},
};

export const getLinkedInState = () => chrome.storage.local.get(DEFAULTS);

export const isConnected = (state) =>
  !!(state.linkedinToken && state.linkedinUrn && state.linkedinTokenExpires > Date.now());

const MAX_PROBLEMS_LOGGED = 100;

/** Remembers every judged submission per problem so we can count failed attempts. */
export async function logAttempt(titleSlug, submissionId, statusCode, timestampSeconds) {
  const { attemptLog } = await getLinkedInState();
  const log = { ...attemptLog };
  log[titleSlug] = { ...(log[titleSlug] || {}), [submissionId]: { s: statusCode, t: timestampSeconds } };

  // keep the log small: only the most recently touched problems
  const slugs = Object.keys(log);
  if (slugs.length > MAX_PROBLEMS_LOGGED) {
    const newest = (slug) => Math.max(...Object.values(log[slug]).map((a) => a.t));
    slugs.sort((a, b) => newest(a) - newest(b)).slice(0, slugs.length - MAX_PROBLEMS_LOGGED).forEach((s) => delete log[s]);
  }
  await chrome.storage.local.set({ attemptLog: log });
  return log[titleSlug];
}

export const saveDraft = (draft) => chrome.storage.local.set({ linkedinDraft: draft });
