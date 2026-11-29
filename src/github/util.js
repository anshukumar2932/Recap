// Portions (language map, difficulty handling, problem-folder naming, commit-message
// format) are adapted from LeetHub v2 - https://github.com/arunbhardwaj/LeetHub-2.0
// MIT License, Copyright (c) 2023 Arun Bhardwaj. See THIRD_PARTY_NOTICES.md.

/** File extensions by LeetCode language name. */
export const languages = Object.freeze({
  C: ".c",
  "C++": ".cpp",
  "C#": ".cs",
  Dart: ".dart",
  Elixir: ".ex",
  Erlang: ".erl",
  Go: ".go",
  Java: ".java",
  JavaScript: ".js",
  Javascript: ".js",
  Kotlin: ".kt",
  MySQL: ".sql",
  "MS SQL Server": ".sql",
  Oracle: ".sql",
  Pandas: ".py",
  PHP: ".php",
  Python: ".py",
  Python3: ".py",
  Racket: ".rkt",
  Ruby: ".rb",
  Rust: ".rs",
  Scala: ".scala",
  Swift: ".swift",
  TypeScript: ".ts",
});

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function getLanguageExtension(lang) {
  return languages[lang?.verboseName] ?? languages[lang?.name] ?? ".txt";
}

/** "easy" | "medium" | "hard" | "unknown" */
export function getDifficulty(difficulty) {
  const d = String(difficulty || "").toLowerCase().trim();
  return ["easy", "medium", "hard"].includes(d) ? d : "unknown";
}

export function capitalize(word) {
  return word ? word[0].toUpperCase() + word.slice(1) : word;
}

/** "1-two-sum" -> "0001-two-sum" */
export function addLeadingZeros(title) {
  const prefixLength = title.split("-")[0].length;
  return prefixLength < 4 ? "0".repeat(4 - prefixLength) + title : title;
}

export function problemSlug(frontendId, titleSlug) {
  return addLeadingZeros(`${frontendId}-${titleSlug}`);
}

const pct = (value) =>
  typeof value === "number" ? `${Math.round((value + Number.EPSILON) * 100) / 100}%` : "n/a";

export function formatStats(submission) {
  const { runtimeDisplay, runtimePercentile, memoryDisplay, memoryPercentile } = submission;
  return `Time: ${runtimeDisplay ?? "n/a"} (${pct(runtimePercentile)}), Space: ${
    memoryDisplay ?? "n/a"
  } (${pct(memoryPercentile)}) - Recap`;
}

// UTF-8 safe base64 (GitHub's contents API wants base64 and returns it with newlines).
export function encode(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

export function decode(base64) {
  const binary = atob(String(base64).replace(/\s/g, ""));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}
