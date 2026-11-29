import { capitalize } from "../github/util.js";

const ACCEPTED = 10;
export const STATUS_LABELS = {
  11: "Wrong Answer",
  12: "Memory Limit Exceeded",
  13: "Output Limit Exceeded",
  14: "Time Limit Exceeded",
  15: "Runtime Error",
  20: "Compile Error",
};

/**
 * Failed attempts on a problem before it was accepted: only the last 24h, and only those
 * after any earlier accepted run (so re-solving later doesn't inherit old mistakes).
 */
export function countMistakes(attempts, acceptedAtSeconds, windowSeconds = 24 * 3600) {
  const list = Object.values(attempts || {})
    .filter((a) => a.t < acceptedAtSeconds && acceptedAtSeconds - a.t <= windowSeconds)
    .sort((a, b) => a.t - b.t);

  let start = 0;
  list.forEach((a, i) => {
    if (a.s === ACCEPTED) start = i + 1;
  });

  const byLabel = {};
  let total = 0;
  for (const attempt of list.slice(start)) {
    const label = STATUS_LABELS[attempt.s];
    if (!label) continue;
    byLabel[label] = (byLabel[label] || 0) + 1;
    total += 1;
  }
  return { total, byLabel };
}

const pct = (v) => (typeof v === "number" ? `${Math.round(v * 10) / 10}%` : null);

const hashtagFor = (topic) => "#" + topic.replace(/[^A-Za-z0-9]/g, "");

export function buildDraftText(d) {
  const blocks = [];

  blocks.push(
    `Solved LeetCode #${d.frontendId}: ${d.title} (${capitalize(d.difficulty)}) in ${d.language} ✅`
  );

  const stats = [];
  if (d.runtimeDisplay) {
    stats.push(`Runtime ${d.runtimeDisplay}${pct(d.runtimePercentile) ? ` (beats ${pct(d.runtimePercentile)})` : ""}`);
  }
  if (d.memoryDisplay) {
    stats.push(`Memory ${d.memoryDisplay}${pct(d.memoryPercentile) ? ` (beats ${pct(d.memoryPercentile)})` : ""}`);
  }
  if (stats.length) blocks.push(stats.join(" · "));

  if (d.mistakes?.total > 0) {
    const parts = Object.entries(d.mistakes.byLabel).map(([label, n]) => `${n}× ${label}`);
    blocks.push(`It took ${d.mistakes.total + 1} attempts. Before it passed: ${parts.join(", ")}.`);
  } else {
    blocks.push("Accepted on the first try.");
  }

  if (d.topics?.length) blocks.push(`Topics: ${d.topics.join(", ")}`);
  if (d.repoUrl) blocks.push(`Solution: ${d.repoUrl}`);

  const tags = ["#LeetCode", ...(d.topics || []).slice(0, 3).map(hashtagFor), "#Algorithms"];
  blocks.push([...new Set(tags)].join(" "));

  return blocks.join("\n\n");
}
