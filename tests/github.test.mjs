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

// ---------- full sync against fake GitHub (GraphQL + Contents API) and fake LeetCode ----------

function setup({
  code = "print(1)", statusCode = 10, ageSeconds = 10, connected = true, autoSync = true,
  emptyRepo = false, staleOnce = false, graphqlStatus = 200,
} = {}) {
  const store = {
    githubToken: connected ? "tok" : "",
    githubUser: "me",
    githubRepo: connected ? "me/leetcode" : "",
    githubAutoSync: autoSync,
    githubStats: { problems: {} },
    githubLastSync: null,
  };
  const files = new Map(); // path -> text
  const commits = []; // { headline, body, paths }
  const requests = { graphql: 0, contents: 0 };
  let head = 0;
  let stale = staleOnce;
  const lc = { code, statusCode, timestamp: Math.floor(Date.now() / 1000) - ageSeconds };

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
              runtimeDisplay: "3 ms", runtimePercentile: 90.5, memoryDisplay: "17 MB", memoryPercentile: 50,
              code: lc.code, timestamp: lc.timestamp, statusCode: lc.statusCode,
              lang: { name: "python3", verboseName: "Python3" },
              question: {
                questionId: "999", title: "Two Sum", titleSlug: "two-sum", content: "<p>Find two numbers</p>",
                difficulty: "Easy", topicTags: [{ name: "Array", slug: "array" }, { name: "Hash Table", slug: "hash-table" }],
              },
            },
          },
        });
      }
      return json(200, { data: { question: { questionFrontendId: "1" } } });
    }

    if (url === "https://api.github.com/graphql") {
      requests.graphql++;
      if (graphqlStatus !== 200) return json(graphqlStatus, { message: "Bad credentials" });
      const { query, variables } = JSON.parse(options.body);

      if (query.includes("createCommitOnBranch")) {
        const input = variables.input;
        if (stale || input.expectedHeadOid !== `oid${head}`) {
          stale = false;
          return json(200, { errors: [{ message: `Expected branch to point to "${input.expectedHeadOid}" but it did not. Pull and try again.` }] });
        }
        assert.equal(input.branch.repositoryNameWithOwner, "me/leetcode");
        assert.equal(input.branch.branchName, "main");
        for (const add of input.fileChanges.additions) {
          files.set(add.path, Buffer.from(add.contents, "base64").toString("utf8"));
        }
        head++;
        commits.push({ ...input.message, paths: input.fileChanges.additions.map((a) => a.path) });
        return json(200, { data: { createCommitOnBranch: { commit: { oid: `oid${head}`, url: "https://github.com/me/leetcode/commit/x" } } } });
      }

      const repository = { defaultBranchRef: emptyRepo ? null : { name: "main", target: { oid: `oid${head}` } } };
      Object.keys(variables).filter((k) => /^e\d+$/.test(k)).forEach((k) => {
        const text = files.get(variables[k].replace("HEAD:", ""));
        repository["f" + k.slice(1)] = text === undefined ? null : { text };
      });
      return json(200, { data: { repository } });
    }

    const m = url.match(/^https:\/\/api\.github\.com\/repos\/me\/leetcode\/contents\/(.+)$/);
    if (m) {
      requests.contents++;
      const path = decodeURIComponent(m[1]);
      if (!options.method || options.method === "GET") {
        return files.has(path)
          ? json(200, { sha: "s", content: Buffer.from(files.get(path)).toString("base64") })
          : json(404, { message: "Not Found" });
      }
      const body = JSON.parse(options.body);
      if (files.has(path) && !body.sha) return json(422, { message: "sha wasn't supplied" });
      files.set(path, Buffer.from(body.content, "base64").toString("utf8"));
      commits.push({ headline: body.message, paths: [path] });
      return json(201, {});
    }
    throw new Error("unexpected fetch " + url);
  };

  return { store, files, commits, requests, lc };
}

test("an accepted solve is ONE commit: code, problem README, topic index, stats", async () => {
  const env = setup();
  const { syncSubmission } = await import("../src/github/sync.js");
  const result = await syncSubmission("111");

  assert.equal(result.status, "ok", result.error);
  assert.equal(result.problem, "0001-two-sum");
  assert.equal(env.commits.length, 1);
  assert.deepEqual(
    [...env.commits[0].paths].sort(),
    ["0001-two-sum/0001-two-sum.py", "0001-two-sum/README.md", "README.md", "stats.json"]
  );
  assert.equal(env.commits[0].headline, "Time: 3 ms (90.5%), Space: 17 MB (50%) - Recap");
  assert.equal(env.commits[0].body, "1. Two Sum (Easy), Python3");

  assert.equal(env.files.get("0001-two-sum/0001-two-sum.py"), "print(1)");
  assert.match(env.files.get("0001-two-sum/README.md"), /1\. Two Sum.*Easy/);
  assert.match(env.files.get("README.md"), /## Array[\s\S]*0001-two-sum/);
  assert.deepEqual(JSON.parse(env.files.get("stats.json")).problems, { "0001-two-sum": "easy" });
  assert.deepEqual(env.store.githubStats.problems, { "0001-two-sum": "easy" });
  assert.equal(env.requests.graphql, 2, "one read + one write");
  assert.equal(env.requests.contents, 0);
});

test("re-syncing identical code commits nothing; changed code commits only that file", async () => {
  const env = setup();
  const { syncSubmission } = await import("../src/github/sync.js");
  await syncSubmission("200", { manual: true });
  assert.equal(env.commits.length, 1);

  await syncSubmission("201", { manual: true });
  assert.equal(env.commits.length, 1, "identical content must not create a commit");

  env.lc.code = "print(2)";
  await syncSubmission("202", { manual: true });
  assert.equal(env.commits.length, 2);
  assert.deepEqual(env.commits[1].paths, ["0001-two-sum/0001-two-sum.py"]);
  assert.equal(env.files.get("0001-two-sum/0001-two-sum.py"), "print(2)");
});

test("a push that lands in between is retried against the new head", async () => {
  const env = setup({ staleOnce: true });
  const { syncSubmission } = await import("../src/github/sync.js");
  const result = await syncSubmission("300");
  assert.equal(result.status, "ok", result.error);
  assert.equal(env.commits.length, 1);
  assert.equal(env.requests.graphql, 4, "read, rejected write, read again, write");
});

test("an empty repository falls back to the Contents API (first commit)", async () => {
  const env = setup({ emptyRepo: true });
  const { syncSubmission } = await import("../src/github/sync.js");
  const result = await syncSubmission("400");
  assert.equal(result.status, "ok", result.error);
  assert.ok(env.files.has("0001-two-sum/0001-two-sum.py"));
  assert.ok(env.files.has("stats.json"));
  assert.ok(env.requests.contents > 0);
});

test("skips: not accepted, old submission (auto), duplicate id, not connected, auto-sync off", async () => {
  const { syncSubmission } = await import("../src/github/sync.js");

  setup({ statusCode: 11 });
  assert.equal((await syncSubmission("500")).status, "skipped");

  setup({ ageSeconds: 3600 });
  const old = await syncSubmission("501");
  assert.equal(old.status, "skipped");
  assert.match(old.reason, /fresh/);

  const manualOld = setup({ ageSeconds: 3600 });
  assert.equal((await syncSubmission("502", { manual: true })).status, "ok");
  assert.equal(manualOld.store.githubLastSync.status, "ok");

  setup();
  assert.equal((await syncSubmission("503")).status, "ok");
  assert.equal((await syncSubmission("503")).reason, "Already committed");

  setup({ connected: false });
  const unconnected = await syncSubmission("504");
  assert.equal(unconnected.status, "skipped");
  assert.equal(unconnected.accepted, true, "an accepted solve while disconnected should allow a connect prompt");

  setup({ connected: false, statusCode: 11 });
  assert.equal((await syncSubmission("506")).accepted, false);

  setup({ autoSync: false });
  assert.equal((await syncSubmission("505")).status, "skipped");
  assert.equal((await syncSubmission("505", { manual: true })).status, "ok");
});

test("a GitHub failure is reported, not thrown", async () => {
  const env = setup({ graphqlStatus: 401 });
  const { syncSubmission } = await import("../src/github/sync.js");
  const result = await syncSubmission("600");
  assert.equal(result.status, "error");
  assert.match(result.error, /Bad credentials/);
  assert.equal(result.authError, true, "a 401 means the login must be renewed");
  assert.equal(env.store.githubLastSync.status, "error");
  assert.equal(env.store.githubLastSync.authError, true);
});
