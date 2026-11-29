import React, { useEffect, useState } from "react";
import Alert from "react-bootstrap/Alert";
import Badge from "react-bootstrap/Badge";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";

import { countStats, getGitHubState, isReady } from "./github/store.js";

const SUBMISSION_URL = /leetcode\.com\/problems\/[^/]+\/submissions\/(\d+)/;

function timeAgo(ms) {
  const minutes = Math.round((Date.now() - ms) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours} h ago` : `${Math.round(hours / 24)} d ago`;
}

export default function GitHubCard() {
  const [state, setState] = useState(null);
  const [submissionId, setSubmissionId] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState(null); // { variant, text }

  useEffect(() => {
    getGitHubState().then(setState);
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const match = (tabs[0]?.url || "").match(SUBMISSION_URL);
      if (match) setSubmissionId(match[1]);
    });
  }, []);

  const syncNow = async () => {
    setSyncing(true);
    setMessage(null);
    const result = await chrome.runtime.sendMessage({
      type: "github-sync-submission",
      submissionId,
    });
    setSyncing(false);
    if (result?.status === "ok") {
      setMessage({
        variant: "success",
        text: result.changed.length ? `Committed ${result.problem}.` : "Already up to date.",
      });
    } else if (result?.status === "error") {
      setMessage({ variant: "danger", text: result.error });
    } else {
      setMessage({ variant: "warning", text: result?.reason || "Nothing to sync." });
    }
    getGitHubState().then(setState);
  };

  if (!state) return null;

  const counts = countStats(state.githubStats?.problems);
  const last = state.githubLastSync;

  return (
    <Card className="mb-2 shadow-sm border-0">
      <Card.Body className="p-3">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div>
            <div className="fw-bold">GitHub</div>
            <small className="text-muted">
              {isReady(state) ? (
                <a
                  href={`https://github.com/${state.githubRepo}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-decoration-none"
                >
                  {state.githubRepo}
                </a>
              ) : (
                "Auto-commit solutions"
              )}
            </small>
          </div>
          {isReady(state) && (
            <Badge bg="secondary" className="fs-6">
              {counts.solved} solved
            </Badge>
          )}
        </div>

        {!state.githubToken && (
          <div className="text-muted small">
            Connect GitHub in{" "}
            <button
              type="button"
              className="btn btn-link btn-sm p-0 align-baseline"
              onClick={() => chrome.runtime.openOptionsPage()}
            >
              Settings
            </button>{" "}
            to commit accepted solutions automatically.
          </div>
        )}

        {state.githubToken && !state.githubRepo && (
          <div className="text-muted small">Choose a repository in Settings to start syncing.</div>
        )}

        {isReady(state) && (
          <>
            <div className="small mb-1">
              <span className="text-success">{counts.easy} easy</span> ·{" "}
              <span className="text-warning">{counts.medium} medium</span> ·{" "}
              <span className="text-danger">{counts.hard} hard</span>
              {!state.githubAutoSync && <span className="text-muted"> · auto-commit off</span>}
            </div>
            {last && (
              <div className="small text-muted">
                {last.status === "ok"
                  ? `Last commit: ${last.problem} · ${timeAgo(last.at)}`
                  : `Last sync failed: ${last.error}`}
              </div>
            )}
            {submissionId && (
              <Button size="sm" variant="outline-primary" className="mt-2" disabled={syncing} onClick={syncNow}>
                {syncing ? "Syncing…" : "Sync this submission"}
              </Button>
            )}
            {message && (
              <Alert variant={message.variant} className="py-1 px-2 mt-2 mb-0 small">
                {message.text}
              </Alert>
            )}
          </>
        )}
      </Card.Body>
    </Card>
  );
}
