import React, { useCallback, useEffect, useRef, useState } from "react";
import { render } from "react-dom";
import {
  BarChart3,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  ExternalLink,
  Flame,
  GitBranch,
  Loader2,
  Play,
  RefreshCw,
  Settings as SettingsIcon,
} from "lucide-react";

import "./theme.css";
import "./popup.css";
import { initTheme } from "./theme.js";

import { fetchCodeforcesStreak } from "./codeforces";
import GitHubCard, { timeAgo } from "./GitHubCard";
import LinkedInCard from "./LinkedInCard";
import { Button, Chip, Dot } from "./ui.jsx";
import { getGitHubState, isReady } from "./github/store.js";
import { getLinkedInState } from "./linkedin/store.js";
import { fetchLeetCodeSnapshot, getSnapshot, isSnapshotCurrent } from "./leetcode";

const CF_CACHE_MS = 6 * 60 * 60 * 1000; // show cached Codeforces data up to 6h old while refreshing
const LEETCODE_ALARM = "Leetcode-Reminder";

const openSettings = () => chrome.runtime.openOptionsPage();

function formatIn(ms) {
  const minutes = Math.max(0, Math.round(ms / 60000));
  if (minutes < 1) return "<1m";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

function Checking({ text }) {
  return (
    <span className="rc-muted">
      <Loader2 size={13} className="rc-spin" aria-hidden="true" /> {text}
    </span>
  );
}

function TopicTags({ topicTags }) {
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <div>
      <button type="button" className="pp-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Chevron size={13} aria-hidden="true" /> Topic tags
      </button>
      {open && (
        <div className="pp-chips">
          {topicTags.map((topic) => (
            <Chip key={topic} kind="plain">{topic}</Chip>
          ))}
        </div>
      )}
    </div>
  );
}

function Popup() {
  const [status, setStatus] = useState("Loading");
  const [challenge, setChallenge] = useState(null); // { title, link, difficulty, frontendId, topicTags }
  const [userName, setUserName] = useState(null); // null loading, "" signed out
  const [streak, setStreak] = useState(null);
  const [fetchedAt, setFetchedAt] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [nextCheck, setNextCheck] = useState(null); // ms until the next scheduled check, or "off"

  const [cfHandle, setCfHandle] = useState(null); // null loading, "" not configured
  const [cfStreak, setCfStreak] = useState(null);
  const [cfError, setCfError] = useState(false);

  const [gh, setGh] = useState(null);
  const [li, setLi] = useState(null);
  const alive = useRef(true);
  const version = chrome.runtime.getManifest().version;

  const apply = useCallback((snap) => {
    const c = snap.challenge;
    setStatus(c.userStatus);
    setChallenge({
      title: c.title,
      link: "https://leetcode.com" + c.link,
      difficulty: c.difficulty,
      frontendId: c.frontendId,
      topicTags: c.topicTags,
    });
    setUserName(snap.userName);
    setStreak(snap.streak);
    setFetchedAt(snap.fetchedAt);
  }, []);

  const loadLeetCode = useCallback(
    async (useCache) => {
      const cached = useCache ? await getSnapshot() : null;
      const hasCurrentCache = isSnapshotCurrent(cached);
      if (hasCurrentCache && alive.current) apply(cached);
      try {
        const fresh = await fetchLeetCodeSnapshot();
        if (alive.current) apply(fresh);
      } catch (error) {
        console.error("LeetCode refresh failed:", error);
        if (!hasCurrentCache && alive.current) setStatus("Error");
      }
    },
    [apply]
  );

  const loadCodeforces = useCallback((useCache) => {
    chrome.storage.local.get(
      { codeforcesEnabled: false, codeforcesHandle: "", codeforcesSnapshot: null },
      ({ codeforcesEnabled, codeforcesHandle, codeforcesSnapshot }) => {
        if (!alive.current) return;
        setCfHandle(codeforcesEnabled ? codeforcesHandle : "");
        if (!codeforcesEnabled || !codeforcesHandle) return;

        const hasCache =
          useCache &&
          codeforcesSnapshot &&
          codeforcesSnapshot.handle === codeforcesHandle &&
          Date.now() - codeforcesSnapshot.fetchedAt < CF_CACHE_MS;
        if (hasCache) setCfStreak(codeforcesSnapshot.data);

        fetchCodeforcesStreak(codeforcesHandle)
          .then((data) => {
            if (!alive.current) return;
            setCfStreak(data);
            setCfError(false);
            chrome.storage.local.set({
              codeforcesSnapshot: { handle: codeforcesHandle, data, fetchedAt: Date.now() },
            });
          })
          .catch((error) => {
            console.error("Codeforces request failed:", error);
            if (!hasCache && alive.current) setCfError(true);
          });
      }
    );
  }, []);

  const loadNextCheck = useCallback(() => {
    chrome.storage.local.get({ remindersEnabled: true, leetcodeEnabled: true }, async (s) => {
      if (!alive.current) return;
      if (!s.remindersEnabled || !s.leetcodeEnabled) return setNextCheck("off");
      const alarm = await chrome.alarms.get(LEETCODE_ALARM);
      setNextCheck(alarm ? alarm.scheduledTime - Date.now() : null);
    });
  }, []);

  useEffect(() => {
    initTheme();
    alive.current = true;
    loadLeetCode(true);
    loadCodeforces(true);
    loadNextCheck();
    getGitHubState().then((s) => alive.current && setGh(s));
    getLinkedInState().then((s) => alive.current && setLi(s));
    return () => {
      alive.current = false;
    };
  }, [loadLeetCode, loadCodeforces, loadNextCheck]);

  const refresh = async () => {
    setRefreshing(true);
    loadCodeforces(false);
    await loadLeetCode(false);
    loadNextCheck();
    getGitHubState().then((s) => alive.current && setGh(s));
    getLinkedInState().then((s) => alive.current && setLi(s));
    setRefreshing(false);
  };

  const reloadGh = () => getGitHubState().then((s) => alive.current && setGh(s));
  const reloadLi = () => getLinkedInState().then((s) => alive.current && setLi(s));

  const state = { Finish: "done", NotStart: "todo", Error: "error" }[status] || "";
  const ready = gh && isReady(gh);

  return (
    <div className="pp" data-state={state}>
      <div className="pp-bar" />
      <header className="pp-head">
        <img className="pp-wordmark" src="/Recap-wordmark.png" alt="Recap" />
        <div className="pp-spacer">
          <Button variant="ghost" icon={RefreshCw} onClick={refresh} busy={refreshing} aria-label="Refresh" title="Refresh" />
          <Button icon={SettingsIcon} onClick={openSettings}>Settings</Button>
        </div>
      </header>

      <main className="pp-body">
        {/* LeetCode */}
        <section className={`pp-card ${status === "Finish" ? "is-done" : status === "NotStart" ? "is-todo" : ""}`} aria-label="LeetCode">
          <div className="pp-row">
            <span className="pp-tile"><Code2 size={14} aria-hidden="true" /></span>
            <span className="pp-name">
              {userName ? (
                <a href={`https://leetcode.com/${userName}`} target="_blank" rel="noreferrer">{userName}</a>
              ) : (
                "LeetCode"
              )}
            </span>
            {userName && <Dot kind="ok" />}
            <span className="pp-right">
              {streak !== null && (
                <Chip kind={status === "Finish" ? "green" : status === "NotStart" ? "red" : "amber"}>
                  <Flame size={11} aria-hidden="true" /> {streak}d streak
                </Chip>
              )}
            </span>
          </div>

          {userName === "" && (
            <div className="pp-hint">
              Not signed in.{" "}
              <a href="https://leetcode.com/accounts/login/" target="_blank" rel="noreferrer">Sign in to LeetCode</a>
            </div>
          )}

          <div className="pp-inset">
            {challenge && status !== "Error" && (
              <div className="pp-problem">
                {challenge.frontendId && <span className="num">#{challenge.frontendId}</span>}
                <a className="title" href={challenge.link} target="_blank" rel="noreferrer" title={challenge.title}>
                  {challenge.title}
                </a>
                <Chip kind={challenge.difficulty.toLowerCase()}>{challenge.difficulty}</Chip>
              </div>
            )}
            <div className="pp-state">
              {status === "Loading" && <Checking text="Checking today's challenge…" />}
              {status === "Finish" && <span className="rc-ok"><Check size={13} aria-hidden="true" /> Daily solved</span>}
              {status === "NotStart" && <span className="rc-err"><Dot kind="err" /> Not solved yet</span>}
              {status === "Error" && <span className="rc-err"><Dot kind="err" /> Couldn't load today's challenge</span>}
              {nextCheck !== null && status !== "Loading" && (
                <span className="rc-muted">
                  <Clock size={12} aria-hidden="true" />
                  {nextCheck === "off" ? "Reminders off" : `Next check in ${formatIn(nextCheck)}`}
                </span>
              )}
            </div>
          </div>
          {status === "NotStart" && challenge && <TopicTags topicTags={challenge.topicTags} />}
        </section>

        {/* Codeforces */}
        <section className={`pp-card ${cfStreak ? (cfStreak.solvedToday ? "is-done" : "is-todo") : ""}`} aria-label="Codeforces">
          <div className="pp-row">
            <span className="pp-tile"><BarChart3 size={14} aria-hidden="true" /></span>
            <span className="pp-name">
              {cfHandle ? (
                <a href={`https://codeforces.com/profile/${cfHandle}`} target="_blank" rel="noreferrer">
                  {cfHandle} <ExternalLink size={11} aria-hidden="true" />
                </a>
              ) : (
                "Codeforces"
              )}
            </span>
            <span className="pp-right">
              {cfStreak && (
                <Chip kind={cfStreak.solvedToday ? "green" : "red"}>
                  <Flame size={11} aria-hidden="true" /> {cfStreak.streak}d streak
                </Chip>
              )}
            </span>
          </div>
          {cfHandle === "" && (
            <div className="pp-hint">
              Add your handle in{" "}
              <button type="button" className="pp-linkbtn" onClick={openSettings}>Settings</button>{" "}
              to track your streak.
            </div>
          )}
          {cfHandle && !cfStreak && !cfError && <div className="pp-inset"><Checking text="Checking submissions…" /></div>}
          {cfStreak && (
            <div className="pp-inset">
              <div className="pp-state">
                {cfStreak.solvedToday ? (
                  <span className="rc-ok"><Check size={13} aria-hidden="true" /> Solved today</span>
                ) : (
                  <span className="rc-err"><Dot kind="err" /> No accepted submission today</span>
                )}
              </div>
            </div>
          )}
          {cfError && (
            <div className="pp-inset">
              <span className="rc-err"><Dot kind="err" /> Codeforces unavailable. Check the handle in Settings.</span>
            </div>
          )}
        </section>

        {/* GitHub */}
        {gh && <GitHubCard state={gh} reload={reloadGh} />}

        {/* LinkedIn */}
        {li && <LinkedInCard state={li} reload={reloadLi} />}

        <div className="pp-actions">
          <a
            className="rc-btn"
            href={challenge ? challenge.link : "https://leetcode.com/problemset/"}
            target="_blank"
            rel="noreferrer"
          >
            <Play size={13} aria-hidden="true" /> {status === "Finish" ? "Open today's problem" : "Solve today's problem"}
          </a>
          {ready ? (
            <a className="rc-btn" href={`https://github.com/${gh.githubRepo}`} target="_blank" rel="noreferrer">
              <GitBranch size={13} aria-hidden="true" /> Open repository
            </a>
          ) : (
            <Button icon={SettingsIcon} onClick={openSettings}>Connect GitHub</Button>
          )}
        </div>
      </main>

      <footer className="pp-foot">
        <span>
          {ready ? (
            <>
              <Dot kind={gh.githubAutoSync ? "ok" : "warn"} /> Auto-commit {gh.githubAutoSync ? "on" : "off"}
            </>
          ) : (
            <>
              <Dot /> GitHub not connected
            </>
          )}
        </span>
        <span>{fetchedAt ? `Synced ${timeAgo(fetchedAt)} · ` : ""}v{version}</span>
      </footer>
    </div>
  );
}

render(<Popup />, document.getElementById("react-target"));
