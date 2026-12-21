import { decode, encode, sleep } from "./util.js";

const API = "https://api.github.com";

export class GitHubError extends Error {
  constructor(status, message) {
    super(message || `GitHub HTTP ${status}`);
    this.name = "GitHubError";
    this.status = status;
  }
}

async function request(token, path, { method = "GET", body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let message;
    try {
      message = (await res.json()).message;
    } catch (e) {
      /* no JSON body */
    }
    throw new GitHubError(res.status, message);
  }
  return res.status === 204 ? null : res.json();
}

const encodePath = (path) => path.split("/").map(encodeURIComponent).join("/");

export const getUser = (token) => request(token, "/user");

export const getRepo = (token, fullName) => request(token, `/repos/${fullName}`);

// A token with only "public_repo" cannot create or write private repositories.
export const createRepo = (token, name, description, { isPrivate = true } = {}) =>
  request(token, "/user/repos", {
    method: "POST",
    body: { name, private: isPrivate, auto_init: true, description },
  });

/** Returns { sha, text } or null if the file doesn't exist. */
export async function getFile(token, repo, path) {
  try {
    const data = await request(token, `/repos/${repo}/contents/${encodePath(path)}`);
    return { sha: data.sha, text: decode(data.content || "") };
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}

/**
 * Creates or updates a file. Skips the commit when the content is unchanged and
 * retries when GitHub reports a stale sha (409) or a missing one (422).
 * Returns { path, changed }.
 */
export async function upsertFile(token, repo, path, text, message) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const existing = await getFile(token, repo, path);
    if (existing && existing.text === text) return { path, changed: false };

    try {
      await request(token, `/repos/${repo}/contents/${encodePath(path)}`, {
        method: "PUT",
        body: { message, content: encode(text), ...(existing ? { sha: existing.sha } : {}) },
      });
      return { path, changed: true };
    } catch (e) {
      const retryable = e.status === 409 || e.status === 422;
      if (!retryable || attempt === 2) throw e;
      await sleep(500 * (attempt + 1));
    }
  }
}

// ---------- fast path: read many files in 1 request, commit many files in 1 request ----------
// The Contents API needs a GET and a PUT per file, one at a time (parallel writes to a repo
// answer 409). GitHub's GraphQL API can read every file we need in a single query and write
// them all as ONE commit with createCommitOnBranch, so a solve costs 2 requests, not ~10.

async function graphql(token, query, variables) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  let json = null;
  try {
    json = await res.json();
  } catch (e) {
    /* no JSON body */
  }
  if (!res.ok) throw new GitHubError(res.status, json?.message);
  if (json?.errors?.length) {
    const status = json.errors[0].type === "NOT_FOUND" ? 404 : 422;
    throw new GitHubError(status, json.errors.map((e) => e.message).join("; "));
  }
  return json.data;
}

/**
 * Reads the default branch head and the text of each path in one request.
 * Returns { branch, headOid, files: { path: text | null } }, or null for an empty repository.
 */
export async function readRepoState(token, repo, paths) {
  const [owner, name] = repo.split("/");
  const defs = paths.map((_, i) => `$e${i}: String!`).join(", ");
  const objects = paths.map((_, i) => `f${i}: object(expression: $e${i}) { ... on Blob { text } }`).join("\n");
  const query = `query($owner: String!, $name: String!, ${defs}) {
    repository(owner: $owner, name: $name) {
      defaultBranchRef { name target { oid } }
      ${objects}
    }
  }`;
  const variables = { owner, name };
  paths.forEach((path, i) => (variables[`e${i}`] = `HEAD:${path}`));

  const repository = (await graphql(token, query, variables))?.repository;
  if (!repository) throw new GitHubError(404, `Repository ${repo} not found`);
  if (!repository.defaultBranchRef) return null;

  const files = {};
  paths.forEach((path, i) => (files[path] = repository[`f${i}`]?.text ?? null));
  return { branch: repository.defaultBranchRef.name, headOid: repository.defaultBranchRef.target.oid, files };
}

async function createCommit(token, repo, state, message, files) {
  const data = await graphql(
    token,
    `mutation($input: CreateCommitOnBranchInput!) {
      createCommitOnBranch(input: $input) { commit { oid url } }
    }`,
    {
      input: {
        branch: { repositoryNameWithOwner: repo, branchName: state.branch },
        message: message.body ? { headline: message.headline, body: message.body } : { headline: message.headline },
        expectedHeadOid: state.headOid,
        fileChanges: { additions: files.map((f) => ({ path: f.path, contents: encode(f.text) })) },
      },
    }
  );
  return data.createCommitOnBranch.commit;
}

const isStale = (error) => /expected branch|expectedHeadOid|did not/i.test(error.message || "");

// Empty repositories have no branch to commit to yet; the Contents API can create the first commit.
async function commitOneByOne(token, repo, paths, build) {
  const existing = {};
  for (const path of paths) existing[path] = (await getFile(token, repo, path))?.text ?? null;
  const { message, files } = await build(existing);
  const changed = [];
  for (const file of files) {
    const result = await upsertFile(token, repo, file.path, file.text, message.headline);
    if (result.changed) changed.push(file.path);
  }
  return { changed };
}

/**
 * Reads `paths`, lets `build(existingFiles)` decide what the files should contain, and commits
 * only the files that actually changed, in a single commit.
 * build returns { message: { headline, body? }, files: [{ path, text }] }.
 */
export async function commitChanges(token, repo, paths, build) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const state = await readRepoState(token, repo, paths);
    if (!state) return commitOneByOne(token, repo, paths, build);

    const { message, files } = await build(state.files);
    const changed = files.filter((file) => state.files[file.path] !== file.text);
    if (changed.length === 0) return { changed: [] };

    try {
      const commit = await createCommit(token, repo, state, message, changed);
      return { changed: changed.map((file) => file.path), commitUrl: commit.url };
    } catch (error) {
      if (isStale(error) && attempt === 0) continue; // someone pushed meanwhile: re-read and rebuild
      if (error.status === 401 || error.status === 403) throw error;
      return commitOneByOne(token, repo, paths, build); // GraphQL refused for another reason
    }
  }
}
