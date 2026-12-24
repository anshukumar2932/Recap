// A small text log the user can read in Settings. It stays in this browser and is never sent anywhere.

export const LOG_KEY = "activityLog";
export const MAX_LOG_BYTES = 5 * 1024; // change this to keep more or less history

const size = (text) => new TextEncoder().encode(text).length;
const pad = (n) => String(n).padStart(2, "0");
const stamp = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

/** Adds one line, dropping the oldest lines so the whole log fits in the limit. */
export function appendLine(log, message, now = new Date()) {
  const line = `${stamp(now)}  ${String(message).replace(/\s+/g, " ").slice(0, 300)}`;
  const lines = log ? log.split("\n") : [];
  lines.push(line);
  while (lines.length > 1 && size(lines.join("\n")) > MAX_LOG_BYTES) lines.shift();
  return lines.join("\n");
}

// Writes are chained so two events at the same moment don't overwrite each other.
let chain = Promise.resolve();

/** Never throws: logging must not break the thing being logged. */
export function addLog(message) {
  chain = chain
    .then(async () => {
      const { [LOG_KEY]: log = "" } = await chrome.storage.local.get({ [LOG_KEY]: "" });
      await chrome.storage.local.set({ [LOG_KEY]: appendLine(log, message) });
    })
    .catch(() => {});
  return chain;
}
