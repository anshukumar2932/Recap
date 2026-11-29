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

export const createRepo = (token, name, description) =>
  request(token, "/user/repos", {
    method: "POST",
    body: { name, private: true, auto_init: true, description },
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
