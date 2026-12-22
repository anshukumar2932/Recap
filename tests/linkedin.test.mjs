import test from "node:test";
import assert from "node:assert/strict";

// minimal chrome.storage.local stand-in
const store = {};
globalThis.chrome = {
  storage: {
    local: {
      async get(defaults) {
        const out = { ...defaults };
        for (const key of Object.keys(defaults)) if (key in store) out[key] = store[key];
        return out;
      },
      async set(values) {
        Object.assign(store, JSON.parse(JSON.stringify(values)));
      },
    },
  },
  alarms: { create() {} },
};

const { escapeLittle, renderTemplate, SAMPLE_VARIABLES } = await import("../src/linkedin/post.js");
const { createPost, postBody, LinkedInError } = await import("../src/linkedin/api.js");
const { publishAccepted, flushQueue } = await import("../src/linkedin/publish.js");
const { handleRequest } = await import("../worker/linkedin-oauth-worker.js");
const { DEFAULT_TEMPLATE } = await import("../src/linkedin/store.js");

const reset = (values = {}) => {
  for (const key of Object.keys(store)) delete store[key];
  Object.assign(store, {
    linkedinToken: "tok",
    linkedinMemberId: "abc123",
    linkedinAutoPost: true, linkedinAskFirst: false,
    linkedinTemplate: DEFAULT_TEMPLATE,
    ...values,
  });
};

const details = {
  statusCode: 10,
  timestamp: Math.floor(Date.now() / 1000),
  lang: { name: "python3", verboseName: "Python3" },
  question: { title: "Pow(x, n)", titleSlug: "powx-n", difficulty: "Medium", topicTags: [{ name: "Math" }, { name: "Recursion" }] },
};
const deps = (extra = {}) => ({
  loadSubmission: async () => details,
  loadFrontendId: async () => "50",
  fresh: () => true,
  repoIsPublic: async () => false,
  schedule: () => {},
  post: async () => "urn:li:share:1",
  ...extra,
});

// ---------- text ----------

test("reserved characters are escaped, hashtags use the hashtag element", () => {
  assert.equal(escapeLittle("Pow(x, n) [a_b] #1"), "Pow\\(x, n\\) \\[a\\_b\\] \\#1");
  const text = renderTemplate("Solved {{title}}\n#LeetCode #DSA", { title: "Pow(x, n)" });
  assert.equal(text, "Solved Pow\\(x, n\\)\n{hashtag|\\#|LeetCode} {hashtag|\\#|DSA}");
});

test("a line with an empty field is dropped, and C# is not a hashtag", () => {
  const text = renderTemplate("Language: C#\nSolution: {{repoUrl}}\nTopics: {{topics}}", { repoUrl: "", topics: "Math" });
  assert.equal(text, "Language: C\\#\nTopics: Math");
});

test("preview is readable text", () => {
  const text = renderTemplate(DEFAULT_TEMPLATE, SAMPLE_VARIABLES, { plain: true });
  assert.match(text, /^Solved 1\. Two Sum \(Easy\) on LeetCode\./);
  assert.ok(text.includes("#LeetCode"));
  assert.ok(!text.includes("\\"));
});

// ---------- API ----------

test("createPost sends the versioned request and returns the post id", async () => {
  let sent;
  const fakeFetch = async (url, options) => {
    sent = { url, options };
    return new Response("", { status: 201, headers: { "x-restli-id": "urn:li:share:99" } });
  };
  const id = await createPost("tok", { memberId: "abc", text: "hi", visibility: "PUBLIC" }, fakeFetch);
  assert.equal(id, "urn:li:share:99");
  assert.equal(sent.url, "https://api.linkedin.com/rest/posts");
  assert.equal(sent.options.headers.Authorization, "Bearer tok");
  assert.equal(sent.options.headers["X-Restli-Protocol-Version"], "2.0.0");
  assert.match(sent.options.headers["LinkedIn-Version"], /^\d{6}$/);
  assert.deepEqual(JSON.parse(sent.options.body), postBody({ memberId: "abc", text: "hi", visibility: "PUBLIC" }));
  assert.equal(JSON.parse(sent.options.body).author, "urn:li:person:abc");
});

test("createPost classifies failures", async () => {
  const fail = (status, body = {}) => async () => new Response(JSON.stringify(body), { status });
  const call = (f) => createPost("t", { memberId: "a", text: "x" }, f).catch((e) => e);
  assert.equal((await call(fail(401))).authError, true);
  assert.equal((await call(fail(503))).retryable, true);
  assert.equal((await call(fail(429))).retryable, true);
  assert.equal((await call(fail(422, { message: "Content is a duplicate" }))).duplicate, true);
  assert.equal((await call(async () => { throw new Error("offline"); })).retryable, true);
  assert.ok((await call(fail(400, { message: "bad" }))) instanceof LinkedInError);
});

// ---------- publish flow ----------

test("posts once per submission and is idempotent", async () => {
  reset();
  let posts = 0;
  const d = deps({ post: async () => (posts++, "id") });
  assert.equal((await publishAccepted("1", d)).status, "ok");
  assert.equal((await publishAccepted("1", d)).reason, "Already posted");
  assert.equal(posts, 1);
});

test("skips a problem already posted today, even from a new submission", async () => {
  reset();
  const d = deps();
  await publishAccepted("1", d);
  const again = await publishAccepted("2", d);
  assert.equal(again.status, "skipped");
  assert.match(again.reason, /today/);
});

test("does nothing when off, disconnected, rejected or stale", async () => {
  const never = deps({ post: async () => assert.fail("must not post") });
  reset({ linkedinAutoPost: false });
  assert.equal((await publishAccepted("1", never)).status, "skipped");
  reset({ linkedinToken: "" });
  assert.equal((await publishAccepted("2", never)).status, "skipped");
  reset();
  assert.equal((await publishAccepted("3", { ...never, loadSubmission: async () => ({ ...details, statusCode: 11 }) })).status, "skipped");
  assert.equal((await publishAccepted("4", { ...never, fresh: () => false })).status, "skipped");
  reset({ linkedinExpiresAt: Date.now() - 1000 });
  const expired = await publishAccepted("5", never);
  assert.equal(expired.status, "error");
  assert.equal(expired.authError, true);
});

test("repo link only appears for a public repo", async () => {
  reset({ githubRepo: "me/leetcode" });
  let text;
  await publishAccepted("1", deps({ post: async (_t, p) => ((text = p.text), "id"), repoIsPublic: async () => true }));
  assert.ok(text.includes("https://github.com/me/leetcode"));

  reset({ githubRepo: "me/private" });
  await publishAccepted("2", deps({ post: async (_t, p) => ((text = p.text), "id"), repoIsPublic: async () => false }));
  assert.ok(!text.includes("github.com"));
  assert.ok(!text.includes("Solution:"));
});

test("temporary failure queues the post, keeps it reserved, and the retry sends it", async () => {
  reset();
  const down = deps({ post: async () => { throw new LinkedInError("busy", { retryable: true }); } });
  const first = await publishAccepted("1", down);
  assert.equal(first.status, "queued");
  assert.equal(store.linkedinQueue.length, 1);
  assert.equal((await publishAccepted("1", deps())).reason, "Already posted");

  let posts = 0;
  const results = await flushQueue(deps({ post: async () => (posts++, "id") }));
  assert.equal(posts, 1);
  assert.equal(results[0].status, "ok");
  assert.equal(store.linkedinQueue.length, 0);
});

test("permanent failure releases the reservation so it can be retried by hand", async () => {
  reset();
  const bad = deps({ post: async () => { throw new LinkedInError("nope", { status: 403 }); } });
  assert.equal((await publishAccepted("1", bad)).status, "error");
  assert.equal((await publishAccepted("1", deps())).status, "ok");
});

// ---------- worker ----------

const call = (path, method = "POST", body, env = {}) =>
  handleRequest(new Request("https://w.example" + path, { method, body: body && JSON.stringify(body) }), env);
const stored = [];
const stateEnv = {
  LINKEDIN_CLIENT_ID: "id",
  STATE_OBJECT: {
    idFromName: (name) => name,
    get: () => ({ fetch: async (url, opts) => { stored.push(JSON.parse(opts.body).state); return new Response("{}"); } }),
  },
};

test("worker: /start registers a valid state", async () => {
  const state = "a".repeat(32);
  const res = await call("/start", "POST", { state }, stateEnv);
  assert.deepEqual(await res.json(), { state });
  assert.deepEqual(stored, [state]);
});

test("worker: rejects a bad state, missing config and unknown routes", async () => {
  assert.equal((await call("/start", "POST", { state: "short" }, stateEnv)).status, 400);
  assert.equal((await call("/start", "POST", { state: "a".repeat(32) })).status, 500);
  assert.equal((await call("/", "POST", {}, stateEnv)).status, 404);
  assert.equal((await call("/health", "GET")).status, 200);
});
