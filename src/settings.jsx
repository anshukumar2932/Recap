import React, { useCallback, useEffect, useRef, useState } from "react";
import { render } from "react-dom";
import { AlertCircle, Bell, Check, Code2, ExternalLink, Heart, Info, Trophy } from "lucide-react";

import "./settings.css";
import GitHubSection from "./GitHubSection.jsx";
import { Notice, Row, Section, Switch } from "./ui.jsx";
import { PRIVACY_URL, REPO_URL, SITE_URL, SUPPORT_URL, TERMS_URL } from "./links.js";

const DEFAULT_SETTINGS = {
  remindersEnabled: true,
  leetcodeEnabled: true,
  retryInterval: 30,
  notificationsEnabled: true,
  codeforcesEnabled: false,
  codeforcesHandle: "",
  dailyCheckHourUTC: 0, // 00:00 UTC, when LeetCode's daily challenge changes
  dailyCheckMinuteUTC: 0,
};

const USER_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;

// background.js schedules in UTC; the page shows and edits local time.
function utcToLocalTime(hourUTC, minuteUTC) {
  const d = new Date();
  d.setUTCHours(hourUTC, minuteUTC, 0, 0);
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
}

function localTimeToUTC(timeStr) {
  const [h, m] = timeStr.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return { dailyCheckHourUTC: d.getUTCHours(), dailyCheckMinuteUTC: d.getUTCMinutes() };
}

const pad = (n) => String(n).padStart(2, "0");

function useToast() {
  const [toast, setToast] = useState({ visible: false, kind: "success", text: "" });
  const timer = useRef(null);
  const notify = useCallback((kind, text) => {
    setToast({ visible: true, kind, text });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast((t) => ({ ...t, visible: false })), kind === "error" ? 5000 : 2000);
  }, []);
  return [toast, notify];
}

// Every change is saved on its own (text fields wait a moment), so there is no Save button.
function useSettings(notify) {
  const [settings, setSettings] = useState(null);
  const pending = useRef({});
  const timer = useRef(null);

  useEffect(() => {
    chrome.storage.local.get(DEFAULT_SETTINGS, (data) =>
      setSettings({
        ...data,
        retryInterval: Number(data.retryInterval),
        dailyCheckHourUTC: Number(data.dailyCheckHourUTC),
        dailyCheckMinuteUTC: Number(data.dailyCheckMinuteUTC),
        codeforcesEnabled: !!data.codeforcesEnabled,
        codeforcesHandle: data.codeforcesHandle || "",
      })
    );
  }, []);

  const flush = useCallback(() => {
    const patch = pending.current;
    pending.current = {};
    if (Object.keys(patch).length === 0) return;
    chrome.storage.local.set(patch, () => {
      if (chrome.runtime.lastError) notify("error", `Couldn't save: ${chrome.runtime.lastError.message}`);
      else notify("success", "Saved");
    });
  }, [notify]);

  const update = useCallback(
    (patch, delay = 0) => {
      setSettings((prev) => ({ ...prev, ...patch }));
      Object.assign(pending.current, patch);
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, delay);
    },
    [flush]
  );

  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      clearTimeout(timer.current);
      flush();
    };
  }, [flush]);

  return [settings, update];
}

function Settings() {
  const [toast, notify] = useToast();
  const [settings, update] = useSettings(notify);

  if (!settings) return null;

  const version = chrome.runtime.getManifest().version;
  const localTime = utcToLocalTime(settings.dailyCheckHourUTC, settings.dailyCheckMinuteUTC);
  const resetLocal = utcToLocalTime(0, 0);
  const off = !settings.remindersEnabled;

  return (
    <div className="rc-page">
      <header className="rc-header">
        <img src="/Recap.png" alt="" />
        <div>
          <h1>Recap settings</h1>
          <div className="rc-sub">Changes are saved automatically.</div>
        </div>
        <span className="rc-version">v{version}</span>
      </header>

      <nav className="rc-tabs" aria-label="Settings sections">
        <a href="#general">General</a>
        <a href="#leetcode">LeetCode</a>
        <a href="#codeforces">Codeforces</a>
        <a href="#github">GitHub</a>
        <a href="#about">About</a>
      </nav>

      <Section id="general" icon={Bell} title="General" description="When and how Recap reminds you.">
        <Row htmlFor="remindersEnabled" title="Daily reminders" description="Master switch for every reminder below.">
          <Switch
            id="remindersEnabled"
            checked={settings.remindersEnabled}
            onChange={(v) => update({ remindersEnabled: v })}
          />
        </Row>
        <Row
          htmlFor="notificationsEnabled"
          title="Chrome notifications"
          description="Show a desktop notification. Turn off to keep tracking without pop-ups."
        >
          <Switch
            id="notificationsEnabled"
            checked={settings.notificationsEnabled}
            onChange={(v) => update({ notificationsEnabled: v })}
          />
        </Row>
        <Row
          htmlFor="dailyTime"
          title="First check of the day"
          description={`Your time zone: ${USER_TZ}. Stored as ${pad(settings.dailyCheckHourUTC)}:${pad(
            settings.dailyCheckMinuteUTC
          )} UTC.`}
        >
          <input
            id="dailyTime"
            className="rc-input"
            type="time"
            value={localTime}
            disabled={off}
            onChange={(e) => e.target.value && update(localTimeToUTC(e.target.value), 400)}
          />
        </Row>
        <Row
          htmlFor="retryInterval"
          title="Retry interval"
          description="While today's challenge is unsolved, check again this often. Checks stop once it's done."
        >
          <select
            id="retryInterval"
            className="rc-select"
            value={settings.retryInterval}
            disabled={off}
            onChange={(e) => update({ retryInterval: Number(e.target.value) })}
          >
            <option value={15}>Every 15 minutes</option>
            <option value={30}>Every 30 minutes</option>
            <option value={60}>Every hour</option>
            <option value={120}>Every 2 hours</option>
          </select>
        </Row>
      </Section>

      <Section
        id="leetcode"
        icon={Code2}
        title="LeetCode"
        description="Daily Challenge tracking. Sign in to leetcode.com in this browser profile."
      >
        <Row
          htmlFor="leetcodeEnabled"
          title="Daily Challenge reminders"
          description={`The challenge changes at 00:00 UTC (${resetLocal} for you). ${
            off ? "Turn on daily reminders in General first." : "Recap stops reminding once you solve it."
          }`}
        >
          <Switch
            id="leetcodeEnabled"
            checked={settings.leetcodeEnabled}
            disabled={off}
            onChange={(v) => update({ leetcodeEnabled: v })}
          />
        </Row>
      </Section>

      <Section
        id="codeforces"
        icon={Trophy}
        title="Codeforces"
        description="Track your daily solving streak from your public submissions."
      >
        <Row
          htmlFor="codeforcesEnabled"
          title="Streak tracking"
          description="Counts days with at least one accepted submission."
        >
          <Switch
            id="codeforcesEnabled"
            checked={settings.codeforcesEnabled}
            onChange={(v) => update({ codeforcesEnabled: v })}
          />
        </Row>
        <Row htmlFor="codeforcesHandle" title="Handle" description="Your Codeforces username, for example tourist.">
          <input
            id="codeforcesHandle"
            className="rc-input"
            type="text"
            placeholder="handle"
            autoComplete="off"
            spellCheck={false}
            value={settings.codeforcesHandle}
            disabled={!settings.codeforcesEnabled}
            onChange={(e) => update({ codeforcesHandle: e.target.value.trim() }, 600)}
          />
        </Row>
        {settings.codeforcesEnabled && !settings.codeforcesHandle && (
          <Notice kind="warn">Enter your handle to start tracking.</Notice>
        )}
      </Section>

      <GitHubSection notify={notify} />

      <Section id="about" icon={Info} title="About" description={`Recap v${version}`}>
        <Row title="Links">
          <div className="rc-links">
            <a href={SITE_URL} target="_blank" rel="noreferrer">
              Website <ExternalLink size={12} aria-hidden="true" />
            </a>
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              Source <ExternalLink size={12} aria-hidden="true" />
            </a>
            <a href={PRIVACY_URL} target="_blank" rel="noreferrer">
              Privacy <ExternalLink size={12} aria-hidden="true" />
            </a>
            <a href={TERMS_URL} target="_blank" rel="noreferrer">
              Terms <ExternalLink size={12} aria-hidden="true" />
            </a>
          </div>
        </Row>
        <Row
          title="Support Recap"
          description="Recap is free to use. If it helps you keep your streak, you can chip in towards its upkeep. It's entirely optional."
        >
          <a className="rc-btn" href={SUPPORT_URL} target="_blank" rel="noreferrer">
            <Heart size={15} aria-hidden="true" /> Buy me a coffee
          </a>
        </Row>
      </Section>

      <div
        className={`rc-toast${toast.visible ? " show" : ""}${toast.kind === "error" ? " error" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toast.kind === "error" ? <AlertCircle size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
        {toast.text}
      </div>
    </div>
  );
}

render(<Settings />, document.getElementById("react-target"));
