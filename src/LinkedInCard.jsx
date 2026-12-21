import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronRight, Megaphone, RefreshCw } from "lucide-react";

import { Button, Chip, Dot } from "./ui.jsx";
import { getLinkedInState, isConnected, isExpired } from "./linkedin/store.js";

const PROBLEM_URL = /leetcode\.com\/problems\/([^/]+)/;

export function timeAgo(ms) {
  const minutes = Math.round((Date.now() - ms) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`;
}

export default function LinkedInCard({ state, reload }) {
  const [open, setOpen] = useState(false);
  const [problemSlug, setProblemSlug] = useState(null);
  const [posting, setPosting] = useState(false);
  const [message, setMessage] = useState(null); // { kind: "success" | "warn" | "danger", text }

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const match = (tabs[0]?.url || "").match(PROBLEM_URL);
      if (match) setProblemSlug(match[1]);
    });
  }, []);

  const postNow = async () => {
    setPosting(true);
    setMessage(null);
    
    // Show user that we're trying to capture screenshot
    if (state.linkedinAttachScreenshot) {
      setMessage({ kind: "success", text: "Capturing screenshot..." });
    }
    
    const result = await chrome.runtime.sendMessage({ type: "linkedin-post-current", problemSlug });
    setPosting(false);
    
    if (result?.status === "ok") {
      const screenshotInfo = result.screenshotCaptured 
        ? " Screenshot attached."
        : " (Screenshot not captured - check permissions)";
      setMessage({ kind: "success", text: `Posted "${result.problem}" to LinkedIn.${screenshotInfo}` });
    } else if (result?.status === "error") {
      setMessage({ kind: "danger", text: result.error });
    } else {
      setMessage({ kind: "warn", text: result?.reason || "Couldn't post." });
    }
    reload();
  };

  const connected = isConnected(state);
  const expired = connected && isExpired(state);
  const last = state.linkedinLastPost;
  const authError = !!last?.authError;
  const health = !connected ? "" : expired ? "err" : state.linkedinAutoPost ? "ok" : "warn";
  const word = !connected ? "" : expired ? "sign in again" : state.linkedinAutoPost ? "auto-posting" : "paused";
  const Chevron = open ? ChevronDown : ChevronRight;

  if (!connected) {
    return (
      <section className="pp-card" aria-label="LinkedIn">
        <div className="pp-row">
          <span className="pp-tile"><Megaphone size={14} aria-hidden="true" /></span>
          <span className="pp-name">LinkedIn</span>
        </div>
        <div className="pp-hint">
          Connect LinkedIn in{" "}
          <button type="button" className="pp-linkbtn" onClick={() => chrome.runtime.openOptionsPage()}>Settings</button>
          {" "}to share solved problems.
        </div>
      </section>
    );
  }

  return (
    <section className="pp-card" aria-label="LinkedIn">
      <button type="button" className="pp-gh-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="pp-tile"><Megaphone size={14} aria-hidden="true" /></span>
        <span className="pp-name">{state.linkedinName || "LinkedIn"}</span>
        <span className="pp-right">
          <span className="rc-muted" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Dot kind={health} /> {word}
          </span>
          <Chevron size={14} className="rc-muted" aria-hidden="true" />
        </span>
      </button>

      {open && (
        <div className="pp-gh-body">
          <div className="rc-muted">
            {authError ? (
              <>
                LinkedIn session expired.{" "}
                <button type="button" className="pp-linkbtn" onClick={() => chrome.runtime.openOptionsPage()}>
                  Sign in again in Settings
                </button>
              </>
            ) : last ? (
              last.status === "ok"
                ? `Last post: ${last.problem} · ${timeAgo(last.at)}`
                : `Last post failed: ${last.error}`
            ) : (
              "No posts yet."
            )}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {problemSlug && !expired && (
              <Button icon={RefreshCw} busy={posting} onClick={postNow}>
                {posting ? "Posting…" : "Post this problem"}
              </Button>
            )}
          </div>
          {message && <div className={`pp-feedback ${message.kind}`} role="status">{message.text}</div>}
        </div>
      )}
    </section>
  );
}
