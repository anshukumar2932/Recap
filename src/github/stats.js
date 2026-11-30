import { getFile, upsertFile } from "./api.js";
import { getGitHubState, setProblems } from "./store.js";

const sorted = (obj) => Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));

export const statsFileText = (problems) =>
  JSON.stringify({ version: 1, problems: sorted(problems) }, null, 2) + "\n";

/** Union of the local list and the repo's stats.json text (local wins on conflicts). */
export function mergeProblems(local, remoteText) {
  let remote = {};
  if (remoteText) {
    try {
      remote = JSON.parse(remoteText).problems || {};
    } catch (e) {
      /* a corrupted stats.json is simply rewritten */
    }
  }
  return sorted({ ...remote, ...local });
}

/**
 * Merges the solved-problem list kept in the repo's stats.json with the local one
 * (so reinstalling the extension or relinking a repo doesn't lose your counts).
 * With write=false it only imports; with write=true it also pushes the merged list.
 */
export async function mergeStatsWithRepo(token, repo, { write = true } = {}) {
  const local = (await getGitHubState()).githubStats?.problems || {};

  let remote = {};
  const file = await getFile(token, repo, "stats.json");
  if (file) {
    try {
      remote = JSON.parse(file.text).problems || {};
    } catch (e) {
      /* ignore a corrupted stats.json; it will be rewritten */
    }
  }

  const merged = sorted({ ...remote, ...local });
  await setProblems(merged);

  if (write) {
    const text = JSON.stringify({ version: 1, problems: merged }, null, 2) + "\n";
    await upsertFile(token, repo, "stats.json", text, "Update stats - Recap");
  }
  return merged;
}
