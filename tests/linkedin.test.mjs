import test from "node:test";
import assert from "node:assert/strict";

import { toLittleText } from "../src/linkedin/littleText.js";
import { buildDraftText, countMistakes } from "../src/linkedin/draft.js";

test("little text: reserved characters are escaped, hashtags become templates", () => {
  assert.equal(
    toLittleText("Time: 3 ms (90%) #LeetCode"),
    "Time: 3 ms \\(90%\\) {hashtag|\\#|LeetCode}"
  );
  assert.equal(toLittleText("a_b*c~d|e{f}g@h[i]j<k>l\\m"), "a\\_b\\*c\\~d\\|e\\{f\\}g\\@h\\[i\\]j\\<k\\>l\\\\m");
  assert.equal(toLittleText("#Array, #HashTable"), "{hashtag|\\#|Array}, {hashtag|\\#|HashTable}");
  assert.equal(toLittleText("issue#12"), "issue\\#12"); // not a hashtag: no space before it
});

test("mistakes: only failures after the last earlier accept, within 24h", () => {
  const now = 1_000_000;
  const attempts = {
    a: { s: 11, t: now - 100_000 }, // older than 24h -> ignored
    b: { s: 11, t: now - 5000 }, // before an earlier accept -> ignored
    c: { s: 10, t: now - 4000 }, // earlier accept
    d: { s: 11, t: now - 300 },
    e: { s: 14, t: now - 200 },
    f: { s: 14, t: now - 100 },
    g: { s: 10, t: now }, // the accepted submission itself
  };
  assert.deepEqual(countMistakes(attempts, now), {
    total: 3,
    byLabel: { "Wrong Answer": 1, "Time Limit Exceeded": 2 },
  });
  assert.deepEqual(countMistakes({ g: { s: 10, t: now } }, now), { total: 0, byLabel: {} });
});

test("draft text covers result, stats, attempts, topics, link and hashtags", () => {
  const text = buildDraftText({
    frontendId: "1",
    title: "Two Sum",
    difficulty: "easy",
    language: "Python3",
    runtimeDisplay: "3 ms",
    runtimePercentile: 90.54,
    memoryDisplay: "17 MB",
    memoryPercentile: null,
    topics: ["Array", "Hash Table"],
    mistakes: { total: 2, byLabel: { "Wrong Answer": 2 } },
    repoUrl: "https://github.com/me/lc/tree/HEAD/0001-two-sum",
  });
  assert.match(text, /^Solved LeetCode #1: Two Sum \(Easy\) in Python3 ✅/);
  assert.match(text, /Runtime 3 ms \(beats 90.5%\) · Memory 17 MB\n/);
  assert.match(text, /It took 3 attempts\. Before it passed: 2× Wrong Answer\./);
  assert.match(text, /Topics: Array, Hash Table/);
  assert.match(text, /Solution: https:\/\/github\.com\/me\/lc/);
  assert.match(text, /#LeetCode #Array #HashTable #Algorithms$/);
  assert.match(buildDraftText({ frontendId: "2", title: "T", difficulty: "hard", language: "Go", mistakes: { total: 0, byLabel: {} } }), /Accepted on the first try\./);
});

// ---------- environment fakes ----------

function env(statuses = {}) {
  const store = {
    linkedinDraftsEnabled: true,
    linkedinAutoPost: false,
    linkedinToken: "",
    linkedinTokenExpires: 0,
    linkedinUrn: "",
    linkedinDraft: null,
    attemptLog: {},
    githubToken: "tok",
    githubRepo: "me/lc",
    githubAutoSync: true,
    githubStats: { problems: {} },
    githubLastSync: null,
  };
  globalThis.chrome = {
    storage: {
      local: {
        get: async (defaults) => ({ ...defaults, ...store }),
        set: async (obj) => void Object.assign(store, obj),
        remove: async (keys) => [].concat(keys).forEach((k) => delete store[k]),
      },
    },
    cookies: { get: (_q, cb) => cb({ value: "c" }) },
  };
  const json = (status, body, headers = {}) =>
    new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
  const now = Math.floor(Date.now() / 1000);

  globalThis.fetch = async (url, options = {}) => {
    url = String(url);
    if (url.startsWith("https://leetcode.com/graphql")) {
      const body = JSON.parse(options.body);
      if (body.operationName === "submissionDetails") {
        const s = statuses[body.variables.submissionId];
        return json(200, {
          data: {
            submissionDetails: {
              runtimeDisplay: "3 ms", runtimePercentile: 90.5, memoryDisplay: "17 MB", memoryPercentile: 50,
              code: "class Solution:\n    pass", timestamp: now - s.ago, statusCode: s.code,
              lang: { name: "python3", verboseName: "Python3" },
              question: {
                questionId: "999", title: "Two Sum", titleSlug: "two-sum", content: "x", difficulty: "Easy",
                topicTags: [{ name: "Array", slug: "array" }],
              },
            },
          },
        });
      }
      return json(200, { data: { question: { questionFrontendId: "1" } } });
    }
    return (globalThis.__extraFetch || (() => { throw new Error("unexpected fetch " + url); }))(url, options, json);
  };
  return store;
}

test("capture: logs failed attempts, then drafts the accepted one with the count", async () => {
  const store = env({ 1: { code: 11, ago: 120 }, 2: { code: 14, ago: 60 }, 3: { code: 10, ago: 5 } });
  const { handleLinkedInSubmission } = await import("../src/linkedin/capture.js");
  const render = async () => "UE5H";

  assert.equal((await handleLinkedInSubmission("1", {}, { render })).status, "skipped");
  assert.equal((await handleLinkedInSubmission("2", {}, { render })).status, "skipped");
  assert.equal(store.linkedinDraft, null);

  const result = await handleLinkedInSubmission("3", {}, { render });
  assert.equal(result.status, "ok", result.error);
  assert.match(store.linkedinDraft.text, /It took 3 attempts\. Before it passed: 1× Wrong Answer, 1× Time Limit Exceeded\./);
  assert.match(store.linkedinDraft.text, /Solution: https:\/\/github\.com\/me\/lc\/tree\/HEAD\/0001-two-sum/);
  assert.equal(store.linkedinDraft.imageBase64, "UE5H");

  // visiting the same accepted page again doesn't rebuild the draft
  assert.equal((await handleLinkedInSubmission("3", {}, { render })).reason, "Draft already exists");
});

test("capture: drafts off, or an old submission, is skipped (manual overrides)", async () => {
  const store = env({ 9: { code: 10, ago: 5000 } });
  const { handleLinkedInSubmission } = await import("../src/linkedin/capture.js");
  const render = async () => "X";

  assert.equal((await handleLinkedInSubmission("9", {}, { render })).reason, "Not a fresh submission");
  assert.equal((await handleLinkedInSubmission("9", { manual: true }, { render })).status, "ok");

  store.linkedinDraft = null;
  store.linkedinDraftsEnabled = false;
  assert.equal((await handleLinkedInSubmission("9", {}, { render })).reason, "Drafts are off");
});

test("auto-post publishes right after drafting when connected", async () => {
  const store = env({ 5: { code: 10, ago: 5 } });
  Object.assign(store, { linkedinAutoPost: true, linkedinToken: "t", linkedinUrn: "urn:li:person:42", linkedinTokenExpires: Date.now() + 1e6 });
  const { handleLinkedInSubmission } = await import("../src/linkedin/capture.js");
  const published = [];
  const result = await handleLinkedInSubmission("5", {}, {
    render: async () => "IMG",
    publish: async (_state, payload) => (published.push(payload), { url: "https://www.linkedin.com/feed/update/urn:li:share:1/" }),
  });
  assert.equal(result.autoPosted, true);
  assert.equal(published.length, 1);
  assert.equal(store.linkedinDraft.posted.url, "https://www.linkedin.com/feed/update/urn:li:share:1/");
});

test("publishPost: upload image, then post with escaped commentary and required headers", async () => {
  env();
  const calls = [];
  globalThis.__extraFetch = async (url, options, json) => {
    calls.push({ url, options });
    if (url.includes("/rest/images?action=initializeUpload")) {
      return json(200, { value: { uploadUrl: "https://www.linkedin.com/dms-uploads/abc", image: "urn:li:image:XYZ" } });
    }
    if (url.includes("dms-uploads")) return new Response(null, { status: 201 });
    if (url.endsWith("/rest/posts")) return new Response(null, { status: 201, headers: { "x-restli-id": "urn:li:share:777" } });
    throw new Error("unexpected " + url);
  };

  const { publishPost, LINKEDIN_VERSION } = await import("../src/linkedin/api.js");
  const result = await publishPost(
    { linkedinToken: "tok", linkedinUrn: "urn:li:person:42" },
    { text: "Time: 3 ms (90%) #LeetCode", imageBase64: btoa("png-bytes"), altText: "alt" }
  );

  assert.equal(result.url, "https://www.linkedin.com/feed/update/urn:li:share:777/");
  assert.deepEqual(JSON.parse(calls[0].options.body), { initializeUploadRequest: { owner: "urn:li:person:42" } });
  assert.equal(calls[1].options.method, "PUT");
  assert.equal(new TextDecoder().decode(calls[1].options.body), "png-bytes");
  assert.equal(calls[1].options.headers.Authorization, "Bearer tok");

  const post = calls[2];
  assert.equal(post.options.headers["Linkedin-Version"], LINKEDIN_VERSION);
  assert.equal(post.options.headers["X-Restli-Protocol-Version"], "2.0.0");
  const body = JSON.parse(post.options.body);
  assert.equal(body.author, "urn:li:person:42");
  assert.equal(body.commentary, "Time: 3 ms \\(90%\\) {hashtag|\\#|LeetCode}");
  assert.equal(body.content.media.id, "urn:li:image:XYZ");
  assert.equal(body.lifecycleState, "PUBLISHED");
  delete globalThis.__extraFetch;
});

test("publishPost: 401 and 403 give actionable messages", async () => {
  env();
  const { publishPost } = await import("../src/linkedin/api.js");
  for (const [status, pattern] of [[401, /Reconnect LinkedIn/], [403, /Share on LinkedIn/]]) {
    globalThis.__extraFetch = async (_u, _o, json) => json(status, { message: "nope" });
    await assert.rejects(
      publishPost({ linkedinToken: "t", linkedinUrn: "u" }, { text: "x", imageBase64: btoa("x"), altText: "a" }),
      pattern
    );
  }
  delete globalThis.__extraFetch;
});

test("connectLinkedIn: OAuth code flow, state check, token + member id saved", async () => {
  const store = env();
  globalThis.chrome.identity = {
    getRedirectURL: () => "https://abc.chromiumapp.org/",
    launchWebAuthFlow: async ({ url }) => {
      const params = new URL(url).searchParams;
      assert.equal(params.get("client_id"), "cid");
      assert.equal(params.get("redirect_uri"), "https://abc.chromiumapp.org/");
      assert.match(params.get("scope"), /w_member_social/);
      return `https://abc.chromiumapp.org/?code=thecode&state=${params.get("state")}`;
    },
  };
  globalThis.__extraFetch = async (url, options, json) => {
    if (url === "https://www.linkedin.com/oauth/v2/accessToken") {
      const form = new URLSearchParams(options.body);
      assert.equal(form.get("code"), "thecode");
      assert.equal(form.get("client_secret"), "secret");
      return json(200, { access_token: "AT", expires_in: 5184000 });
    }
    if (url === "https://api.linkedin.com/v2/userinfo") return json(200, { sub: "abc123", name: "Ash" });
    throw new Error("unexpected " + url);
  };

  const { connectLinkedIn } = await import("../src/linkedin/auth.js");
  await connectLinkedIn({ clientId: "cid", clientSecret: "secret" });
  assert.equal(store.linkedinToken, "AT");
  assert.equal(store.linkedinUrn, "urn:li:person:abc123");
  assert.ok(store.linkedinTokenExpires > Date.now() + 5_000_000_000);

  globalThis.chrome.identity.launchWebAuthFlow = async () => "https://abc.chromiumapp.org/?code=x&state=WRONG";
  await assert.rejects(connectLinkedIn({ clientId: "cid", clientSecret: "secret" }), /state mismatch/);
  delete globalThis.__extraFetch;
});
