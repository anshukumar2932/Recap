import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronRight, GitCommitHorizontal, RefreshCw } from "lucide-react";

import { Button, Chip, Dot } from "./ui.jsx";
import { countStats, isReady } from "./github/store.js";

const SUBMISSION_URL = /leetcode\.com\/problems\/[^/]+\/submissions\/(\d+)/;

export function timeAgo(ms) {
  const minutes = Math.round((Date.now() - ms) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`;
}

export default function GitHubCard({ state, reload }) {
  const [open, setOpen] = useState(false);
  const [submissionId, setSubmissionId] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState(null); // { kind: "success" | "warn" | "danger", text }

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const match = (tabs[0]?.url || "").match(SUBMISSION_URL);
      if (match) setSubmissionId(match[1]);
    });
  }, []);

  const syncNow = async () => {
    setSyncing(true);
    setMessage(null);
    const result = await chrome.runtime.sendMessage({ type: "github-sync-submission", submissionId });
    setSyncing(false);
    if (result?.status === "ok") {
      setMessage({ kind: "success", text: result.changed.length ? `Committed ${result.problem}.` : "Already up to date." });
    } else if (result?.status === "error") {
      setMessage({ kind: "danger", text: result.error });
    } else {
      setMessage({ kind: "warn", text: result?.reason || "Nothing to sync." });
    }
    reload();
  };

  const ready = isReady(state);
  const counts = countStats(state.githubStats?.problems);
  const last = state.githubLastSync;
  const authError = !!last?.authError;
  const health = !ready ? "" : last?.status === "error" ? "err" : state.githubAutoSync ? "ok" : "warn";
  const word = !ready ? "" : authError ? "sign in again" : last?.status === "error" ? "error" : state.githubAutoSync ? "synced" : "paused";
  const Chevron = open ? ChevronDown : ChevronRight;

  if (!ready) {
    return (
      <section className="pp-card" aria-label="GitHub">
        <div className="pp-row">
          <span className="pp-tile"><GitCommitHorizontal size={14} aria-hidden="true" /></span>
          <span className="pp-name">GitHub</span>
        </div>
        <div className="pp-hint">
          {state.githubToken ? "Choose a repository in " : "Connect GitHub in "}
          <button type="button" className="pp-linkbtn" onClick={() => chrome.runtime.openOptionsPage()}>Settings</button>
          {" "}to commit accepted solutions automatically.
        </div>
      </section>
    );
  }

  return (
    <section className="pp-card" aria-label="GitHub">
      <button type="button" className="pp-gh-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="pp-tile"><GitCommitHorizontal size={14} aria-hidden="true" /></span>
        <span className="pp-name" title={state.githubRepo}>{state.githubRepo}</span>
        <span className="pp-right">
          <span className="rc-muted" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Dot kind={health} /> {word}
          </span>
          <Chip>{counts.solved} solved</Chip>
          <Chevron size={14} className="rc-muted" aria-hidden="true" />
        </span>
      </button>

      {open && (
        <div className="pp-gh-body">
          <div className="pp-counts">
            <Chip kind="easy">{counts.easy} easy</Chip>
            <Chip kind="medium">{counts.medium} medium</Chip>
            <Chip kind="hard">{counts.hard} hard</Chip>
          </div>
          <div className="rc-muted">
            {authError ? (
              <>
                GitHub rejected the saved login.{" "}
                <button type="button" className="pp-linkbtn" onClick={() => chrome.runtime.openOptionsPage()}>
                  Sign in again in Settings
                </button>
              </>
            ) : last ? (
              last.status === "ok"
                ? `Last commit: ${last.problem} · ${timeAgo(last.at)}`
                : `Last sync failed: ${last.error}`
            ) : (
              "No commits yet."
            )}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {submissionId && (
              <Button icon={RefreshCw} busy={syncing} onClick={syncNow}>
                {syncing ? "Syncing…" : "Sync this submission"}
              </Button>
            )}
          </div>
          {message && <div className={`pp-feedback ${message.kind}`} role="status">{message.text}</div>}
        </div>
      )}
    </section>
  );
}
