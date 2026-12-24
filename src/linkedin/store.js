// Everything LinkedIn-related lives in chrome.storage.local under linkedinXxx keys.

export const DEFAULT_TEMPLATE = [
  "Solved {{number}}. {{title}} ({{difficulty}}) on LeetCode.",
  "Topics: {{topics}}",
  "Language: {{language}}",
  "Solution: {{repoUrl}}",
  "Synced automatically with Recap, an open-source Chrome extension: {{siteUrl}}",
<<<<<<< HEAD
  "#LeetCode #DSA #CodingInterview #ProblemSolving #CodingJourney",
=======
  "#LeetCode #DSA #CodingJourney",
>>>>>>> origin/main
].join("\n");

const DEFAULTS = {
  linkedinToken: "",
  linkedinExpiresAt: 0, // ms since epoch; LinkedIn tokens last about 60 days
  linkedinMemberId: "",
  linkedinName: "",
  linkedinAskFirst: true, // ask before an automatic post
  linkedinAutoPost: false, // off until the user turns it on
  linkedinVisibility: "CONNECTIONS", // or "PUBLIC"
  linkedinAttachScreenshot: false, // opt-in: attach a screenshot of the LeetCode tab
  linkedinStampScreenshot: true, // "Posted by Recap" badge with a QR code on the screenshot
  linkedinIncludeRepo: true, // only ever added when the GitHub repo is public
  linkedinTemplate: DEFAULT_TEMPLATE,
  linkedinPosted: {}, // dedupe keys -> timestamp
  linkedinQueue: [], // posts that failed for a temporary reason
  linkedinLastPost: null,
};

export const getLinkedInState = () => chrome.storage.local.get(DEFAULTS);

export const isConnected = (state) =>
  !!(state.linkedinToken && state.linkedinMemberId && !isExpired(state));

export const isExpired = (state, now = Date.now()) =>
  !!state.linkedinExpiresAt && now >= state.linkedinExpiresAt;

export const saveLastPost = (entry) => chrome.storage.local.set({ linkedinLastPost: entry });

const KEEP_MS = 30 * 24 * 60 * 60 * 1000;
const KEEP_MAX = 300;

export function pruneLedger(ledger, now = Date.now()) {
  const fresh = Object.entries(ledger || {})
    .filter(([, at]) => now - at < KEEP_MS)
    .sort((a, b) => b[1] - a[1])
    .slice(0, KEEP_MAX);
  return Object.fromEntries(fresh);
}
