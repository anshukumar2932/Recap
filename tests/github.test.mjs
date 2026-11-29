import test from "node:test";
import assert from "node:assert/strict";

import { addLeadingZeros, decode, encode, formatStats, problemSlug } from "../src/github/util.js";
import { appendProblemToReadme, sortTopicsInReadme } from "../src/github/readmeTopics.js";

// ---------- pure helpers ----------

test("base64 round-trips unicode and GitHub-style newlines", () => {
  const text = "def f():\n    return 'héllo → 世界'\n";
  assert.equal(decode(encode(text)), text);
  assert.equal(decode(encode(text).replace(/(.{20})/g, "$1\n")), text);
});

test("problem folder names are zero padded", () => {
  assert.equal(addLeadingZeros("1-two-sum"), "0001-two-sum");
  assert.equal(problemSlug("12345", "x"), "12345-x");
});

test("commit message tolerates missing percentiles", () => {
  assert.equal(
    formatStats({ runtimeDisplay: "3 ms", runtimePercentile: 91.234, memoryDisplay: "17 MB", memoryPercentile: null }),
    "Time: 3 ms (91.23%), Space: 17 MB (n/a) - Recap"
  );
});

test("topic index: adds, sorts by problem number, and never duplicates", () => {
  let readme = "# My repo\n";
  readme = appendProblemToReadme("Array", readme, "me/repo", "0015-3sum");
  readme = appendProblemToReadme("Array", readme, "me/repo", "0001-two-sum");
  readme = appendProblemToReadme("Hash Table", readme, "me/repo", "0001-two-sum");
  readme = appendProblemToReadme("Array", readme, "me/repo", "0001-two-sum"); // duplicate
  readme = sortTopicsInReadme(readme);

  assert.equal((readme.match(/0001-two-sum\]/g) || []).length, 2); // once per topic
  assert.ok(readme.indexOf("0001-two-sum](") < readme.indexOf("0015-3sum]("));
  assert.ok(readme.includes("https://github.com/me/repo/tree/HEAD/0001-two-sum"));
  assert.ok(readme.startsWith("# My repo"));
});

// ---------- full sync against fake GitHub + fake LeetCode ----------

function setup({ code = "print(1)", statusCode = 10, ageSeconds = 10, connected = true, autoSync = true } = {}) {
  const store = {
    githubToken: connected ? "tok" : "",
    githubUser: "me",
    githubRepo: connected ? "me/leetcode" : "",
    githubAutoSync: autoSync,
    githubStats: { problems: {} },
    githubLastSync: null,
  };
  const files = new Map(); // path -> { text, sha }
  const commits = [];
  let shaCounter = 0;
  const lc = {
    code,
    statusCode,
    timestamp: Math.floor(Date.now() / 1000) - ageSeconds,
  };

  globalThis.chrome = {
    storage: {
      local: {
        get: async (defaults) => ({ ...defaults, ...store }),
        set: async (obj) => void Object.assign(store, obj),
      },
    },
    cookies: { get: (_q, cb) => cb({ value: "cookie" }) },
  };

  const json = (status, body) =>
    new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

  globalThis.fetch = async (url, options = {}) => {
    url = String(url);
    if (url.startsWith("https://leetcode.com/graphql")) {
      const body = JSON.parse(options.body);
      if (body.operationName === "submissionDetails") {
        return json(200, {
          data: {
            submissionDetails: {
              runtimeDisplay: "3 ms",
              runtimePercentile: 90.5,
              memoryDisplay: "17 MB",
              memoryPercentile: 50,
              code: lc.code,
              timestamp: lc.timestamp,
              statusCode: lc.statusCode,
              lang: { name: "python3", verboseName: "Python3" },
              question: {
                questionId: "999",
                title: "Two Sum",
                titleSlug: "two-sum",
                content: "<p>Find two numbers</p>",
                difficulty: "Easy",
                topicTags: [{ name: "Array", slug: "array" }, { name: "Hash Table", slug: "hash-table" }],
              },
            },
          },
        });
      }
      return json(200, { data: { question: { questionFrontendId: "1" } } });
    }

    const m = url.match(/^https:\/\/api\.github\.com\/repos\/me\/leetcode\/contents\/(.+)$/);
    if (m) {
      const path = decodeURIComponent(m[1]);
      if (!options.method || options.method === "GET") {
        const f = files.get(path);
        return f
          ? json(200, { sha: f.sha, content: Buffer.from(f.text).toString("base64") })
          : json(404, { message: "Not Found" });
      }
      const body = JSON.parse(options.body);
      const existing = files.get(path);
      if (existing && !body.sha) return json(422, { message: "sha wasn't supplied" });
      if (existing && body.sha !== existing.sha) return json(409, { message: "does not match" });
      files.set(path, { text: Buffer.from(body.content, "base64").toString("utf8"), sha: `sha${++shaCounter}` });
      commits.push({ path, message: body.message });
      return json(201, {});
    }
    throw new Error("unexpected fetch " + url);
  };

  return { store, files, commits, lc };
}

test("accepted submission is committed: code, problem README, topic index, stats", async () => {
  const env = setup();
  const { syncSubmission } = await import("../src/github/sync.js");
  const result = await syncSubmission("111");

  assert.equal(result.status, "ok", result.error);
  assert.equal(result.problem, "0001-two-sum");
  assert.equal(env.files.get("0001-two-sum/0001-two-sum.py").text, "print(1)");
  assert.match(env.files.get("0001-two-sum/README.md").text, /1\. Two Sum.*Easy/);
  assert.match(env.files.get("README.md").text, /## Array[\s\S]*0001-two-sum/);
  assert.deepEqual(JSON.parse(env.files.get("stats.json").text).problems, { "0001-two-sum": "easy" });
  assert.equal(
    env.commits.find((c) => c.path.endsWith(".py")).message,
    "Time: 3 ms (90.5%), Space: 17 MB (50%) - Recap"
  );
  assert.equal(env.store.githubLastSync.status, "ok");
});

test("re-syncing identical code makes no new commits; changed code updates the file", async () => {
  const env = setup();
  const { syncSubmission } = await import("../src/github/sync.js");
  await syncSubmission("200", { manual: true });
  const before = env.commits.length;

  await syncSubmission("201", { manual: true });
  assert.equal(env.commits.length, before, "identical content must not create commits");

  env.lc.code = "print(2)";
  await syncSubmission("202", { manual: true });
  assert.equal(env.files.get("0001-two-sum/0001-two-sum.py").text, "print(2)");
});

test("skips: not accepted, old submission (auto), duplicate id, not connected, auto-sync off", async () => {
  const { syncSubmission } = await import("../src/github/sync.js");

  setup({ statusCode: 11 });
  assert.equal((await syncSubmission("300")).status, "skipped");

  setup({ ageSeconds: 3600 });
  const old = await syncSubmission("301");
  assert.equal(old.status, "skipped");
  assert.match(old.reason, /fresh/);

  const manualOld = setup({ ageSeconds: 3600 });
  assert.equal((await syncSubmission("302", { manual: true })).status, "ok");
  assert.equal(manualOld.store.githubLastSync.status, "ok");

  setup();
  assert.equal((await syncSubmission("303")).status, "ok");
  assert.equal((await syncSubmission("303")).reason, "Already committed");

  setup({ connected: false });
  const unconnected = await syncSubmission("304");
  assert.equal(unconnected.status, "skipped");
  assert.equal(unconnected.accepted, true, "an accepted solve while disconnected should allow a connect prompt");

  setup({ connected: false, statusCode: 11 });
  assert.equal((await syncSubmission("306")).accepted, false);

  setup({ autoSync: false });
  assert.equal((await syncSubmission("305")).status, "skipped");
  assert.equal((await syncSubmission("305", { manual: true })).status, "ok");
});

test("a GitHub failure is reported, not thrown", async () => {
  const env = setup();
  const original = globalThis.fetch;
  globalThis.fetch = async (url, options) =>
    String(url).includes("api.github.com") && options?.method === "PUT"
      ? new Response(JSON.stringify({ message: "Bad credentials" }), { status: 401 })
      : original(url, options);

  const { syncSubmission } = await import("../src/github/sync.js");
  const result = await syncSubmission("400");
  assert.equal(result.status, "error");
  assert.match(result.error, /Bad credentials/);
  assert.equal(env.store.githubLastSync.status, "error");
});
