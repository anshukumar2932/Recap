import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Copy, ScrollText, Trash2 } from "lucide-react";

import { Button, Chip } from "./ui.jsx";
import { LOG_KEY, MAX_LOG_BYTES } from "./log.js";

const SAVE_DELAY_MS = 500;

// The log is stored oldest first and shown newest first; this converts either way.
const flip = (text) => (text ? text.split("\n").reverse().join("\n") : "");

// Drops the oldest lines until the text fits the limit.
function fit(text) {
  const lines = text.split("\n");
  const size = () => new TextEncoder().encode(lines.join("\n")).length;
  while (lines.length > 1 && size() > MAX_LOG_BYTES) lines.shift();
  return lines.join("\n");
}

export default function LogsSection({ notify }) {
  const [log, setLog] = useState("");
  const [draft, setDraft] = useState(null); // text being edited, or null when not editing
  const timer = useRef(null);
  const unsaved = useRef(null);
  const written = useRef(null); // our own last save, to tell it apart from new entries

  const save = () => {
    clearTimeout(timer.current);
    if (unsaved.current === null) return;
    const next = fit(flip(unsaved.current));
    unsaved.current = null;
    written.current = next;
    chrome.storage.local.set({ [LOG_KEY]: next });
  };

  const edit = (text) => {
    setDraft(text);
    unsaved.current = text;
    clearTimeout(timer.current);
    timer.current = setTimeout(save, SAVE_DELAY_MS);
  };

  useEffect(() => {
    chrome.storage.local.get({ [LOG_KEY]: "" }, (data) => setLog(data[LOG_KEY]));
    const onChange = (changes, area) => {
      if (area !== "local" || !(LOG_KEY in changes)) return;
      const { oldValue = "", newValue = "" } = changes[LOG_KEY];
      setLog(newValue);
      if (newValue === written.current) return;
      // a new entry arrived while editing: add it on top so the next save keeps it
      const before = new Set(oldValue.split("\n"));
      const added = newValue.split("\n").filter((line) => line && !before.has(line)).reverse();
      if (!added.length) return;
      setDraft((current) => (current === null ? null : [...added, current].join("\n")));
      if (unsaved.current !== null) unsaved.current = [...added, unsaved.current].join("\n");
    };
    chrome.storage.onChanged.addListener(onChange);
    window.addEventListener("pagehide", save);
    return () => {
      chrome.storage.onChanged.removeListener(onChange);
      window.removeEventListener("pagehide", save);
      save();
    };
  }, []);

  const shown = draft ?? flip(log);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shown);
      notify("success", "Log copied");
    } catch (e) {
      notify("error", "Couldn't copy. Select the text and copy it by hand.");
    }
  };

  const clear = async () => {
    clearTimeout(timer.current);
    unsaved.current = null;
    setDraft(null);
    await chrome.storage.local.remove(LOG_KEY);
    notify("success", "Log cleared");
  };

  return (
    <details className="db-panel db-logs">
      <summary>
        <ScrollText size={14} aria-hidden="true" />
        <span className="db-row-title">Activity log</span>
        <Chip kind="plain">{log.split("\n").filter(Boolean).length} entries</Chip>
        <ChevronDown size={14} className="db-chevron" aria-hidden="true" />
      </summary>
      <div style={{ display: "grid", gap: 10, padding: "0 12px 12px" }}>
        <div className="db-row-desc">
          LinkedIn and GitHub results, newest first. Edits save automatically. Kept in this browser only, up to{" "}
          {MAX_LOG_BYTES / 1024} KB.
        </div>
        <textarea
          className="rc-textarea"
          style={{ width: "100%", height: 160, overflowY: "auto", resize: "vertical" }}
          aria-label="Activity log"
          spellCheck={false}
          value={shown}
          placeholder="Nothing logged yet."
          onFocus={() => setDraft(flip(log))}
          onChange={(e) => edit(e.target.value)}
          onBlur={() => {
            save();
            setDraft(null);
          }}
        />
        <div style={{ display: "flex", gap: 8 }}>
          <Button icon={Copy} disabled={!shown} onClick={copy}>Copy</Button>
          <Button variant="ghost" className="danger" icon={Trash2} disabled={!shown} onClick={clear}>Clear</Button>
        </div>
      </div>
    </details>
  );
}