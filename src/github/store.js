// Everything GitHub-related lives in chrome.storage.local under githubXxx keys.
const DEFAULTS = {
  githubScopeNoticeDismissed: false,
  githubToken: "",
  githubScope: "", // scope requested at sign-in; empty = signed in before this was recorded
  githubUser: "",
  githubRepo: "",
  githubAutoSync: true,
  githubStats: { problems: {} },
  githubLastSync: null,
};

export const getGitHubState = () => chrome.storage.local.get(DEFAULTS);

export const isReady = (state) => !!(state.githubToken && state.githubRepo);

export function countStats(problems = {}) {
  const counts = { solved: 0, easy: 0, medium: 0, hard: 0 };
  for (const difficulty of Object.values(problems)) {
    counts.solved += 1;
    if (difficulty in counts) counts[difficulty] += 1;
  }
  return counts;
}

export async function setProblems(problems) {
  await chrome.storage.local.set({ githubStats: { problems } });
}

export async function recordProblem(slug, difficulty) {
  const { githubStats } = await getGitHubState();
  await setProblems({ ...githubStats.problems, [slug]: difficulty });
}

export const saveLastSync = (entry) => chrome.storage.local.set({ githubLastSync: entry });
