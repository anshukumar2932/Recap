import React, { useCallback, useEffect, useRef, useState } from "react";
import { render } from "react-dom";
import {
  AlertCircle,
  BarChart3,
  Check,
  Code2,
  ExternalLink,
  Heart,
  Info,
  Palette,
  Plug,
<<<<<<< HEAD
  ScrollText,
=======
>>>>>>> origin/main
  SlidersHorizontal,
} from "lucide-react";

import "./theme.css";
import "./dashboard.css";
import { applyTheme, initTheme } from "./theme.js";
import GitHubSection from "./GitHubSection.jsx";
import LinkedInSection from "./LinkedInSection.jsx";
<<<<<<< HEAD
import LogsSection from "./LogsSection.jsx";
=======
>>>>>>> origin/main
import { Button, Chip, Dot, Segmented, Switch } from "./ui.jsx";
import { getSnapshot } from "./leetcode.js";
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
  theme: "auto",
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
    timer.current = setTimeout(() => setToast((t) => ({ ...t, visible: false })), kind === "error" ? 5000 : 1800);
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

function Row({ title, description, children }) {
  return (
    <div className="db-row">
      <div>
        <div className="db-row-title">{title}</div>
        {description && <div className="db-row-desc">{description}</div>}
      </div>
      <div className="db-ctl">{children}</div>
    </div>
  );
}

const NAV = [
  { id: "general", label: "General", icon: SlidersHorizontal },
  { id: "integrations", label: "Integrations", icon: Plug },
  { id: "appearance", label: "Appearance", icon: Palette },
<<<<<<< HEAD
  { id: "logs", label: "Logs", icon: ScrollText },
=======
>>>>>>> origin/main
  { id: "about", label: "About", icon: Info },
];

const THEMES = [
  {
    value: "light",
    name: "Warm Ivory",
    note: "Paper-like daylight palette.",
    swatch: { background: "#FBF8F1", borderColor: "#DED6C8", blocks: ["#EEE8DC", "#2E6F40", "#B45309"] },
  },
  {
    value: "dark",
    name: "Deep Charcoal",
    note: "Low-glare dark palette.",
    swatch: { background: "#121316", borderColor: "#2B2E35", blocks: ["#21242A", "#10B981", "#F59E0B"] },
  },
  {
    value: "auto",
    name: "System",
    note: "Follows your operating system.",
    swatch: { background: "linear-gradient(90deg, #FBF8F1 50%, #121316 50%)", borderColor: "#8F939D", blocks: ["#8F939D", "#8F939D", "#8F939D"] },
  },
];

function Settings() {
  const [toast, notify] = useToast();
  const [settings, update] = useSettings(notify);
  const [leetcodeUser, setLeetcodeUser] = useState(null);
  const [active, setActive] = useState("general");

  useEffect(() => {
    initTheme();
    getSnapshot().then((snap) => setLeetcodeUser(snap?.userName ?? null));
  }, []);

  // highlight the section that is on screen
  useEffect(() => {
    if (!settings) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-10% 0px -70% 0px" }
    );
    NAV.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [settings]);

  if (!settings) return null;

  const version = chrome.runtime.getManifest().version;
  const localTime = utcToLocalTime(settings.dailyCheckHourUTC, settings.dailyCheckMinuteUTC);
  const resetLocal = utcToLocalTime(0, 0);
  const off = !settings.remindersEnabled;

  const chooseTheme = (value) => {
    applyTheme(value);
    update({ theme: value });
  };

  return (
    <div className="db">
      <aside className="db-side">
        <div className="db-brand">
          <img src="/Recap-wordmark.png" alt="Recap" />
        </div>
        <div className="rc-label db-nav-label">Settings</div>
        <nav className="db-nav" aria-label="Settings sections">
          {NAV.map(({ id, label, icon: Icon }) => (
            <a key={id} href={`#${id}`} aria-current={active === id} onClick={() => setActive(id)}>
              <Icon size={14} aria-hidden="true" /> {label}
            </a>
          ))}
        </nav>
        <div className="db-side-foot">
          <span><Dot kind="ok" /> Saved automatically</span>
          <span>v{version}</span>
        </div>
      </aside>

      <main className="db-main">
        <div className="db-crumbs">
          <span>Recap / Settings</span>
          <span className="db-saved"><Dot kind="ok" /> Changes apply immediately</span>
        </div>
        <h1 className="db-title">Settings</h1>
        <p className="db-sub">Reminders, connected accounts and appearance. Everything is stored in this browser only.</p>

        <section className="db-section" id="general" aria-labelledby="general-t">
          <div className="db-section-head">
            <h2 id="general-t"><span>01</span> General</h2>
            <span className="rc-label">Reminders</span>
          </div>
          <div className="db-panel">
            <Row title="Daily reminders" description="Master switch for every reminder.">
              <Switch id="remindersEnabled" label="Daily reminders" checked={settings.remindersEnabled} onChange={(v) => update({ remindersEnabled: v })} />
            </Row>
            <Row title="Desktop notifications" description="Show a Chrome notification. Turn off to keep tracking without pop-ups.">
              <Switch id="notificationsEnabled" label="Desktop notifications" checked={settings.notificationsEnabled} onChange={(v) => update({ notificationsEnabled: v })} />
            </Row>
            <Row title="First check of the day" description={`Your time zone: ${USER_TZ}. Stored as UTC.`}>
              <input
                id="dailyTime"
                className="rc-input"
                type="time"
                aria-label="First check of the day"
                value={localTime}
                disabled={off}
                onChange={(e) => e.target.value && update(localTimeToUTC(e.target.value), 400)}
              />
              <Chip kind="plain">= {pad(settings.dailyCheckHourUTC)}:{pad(settings.dailyCheckMinuteUTC)} UTC</Chip>
            </Row>
            <Row title="Retry interval" description="While today's challenge is unsolved, check again this often. Checks stop once it's done.">
              <Segmented
                label="Retry interval"
                value={settings.retryInterval}
                disabled={off}
                onChange={(v) => update({ retryInterval: v })}
                options={[
                  { value: 15, label: "15m" },
                  { value: 30, label: "30m" },
                  { value: 60, label: "1h" },
                  { value: 120, label: "2h" },
                ]}
              />
            </Row>
          </div>
        </section>

        <section className="db-section" id="integrations" aria-labelledby="integrations-t">
          <div className="db-section-head">
            <h2 id="integrations-t"><span>02</span> Integrations</h2>
            <span className="rc-label">Platforms</span>
          </div>
          <div className="db-grid">
            <section className="db-card" aria-label="LeetCode">
              <div className="db-card-head">
                <Code2 size={16} aria-hidden="true" />
                <h3>LeetCode</h3>
                <Chip kind={leetcodeUser ? "green" : leetcodeUser === "" ? "amber" : ""}>
                  {leetcodeUser ? "Signed in" : leetcodeUser === "" ? "Signed out" : "Unknown"}
                </Chip>
              </div>
              <div className="db-kv">
                <div>
                  <span>Account</span>
                  <span>
                    {leetcodeUser ? (
                      <a href={`https://leetcode.com/${leetcodeUser}`} target="_blank" rel="noreferrer">
                        <span>{leetcodeUser}</span> <ExternalLink size={11} aria-hidden="true" />
                      </a>
                    ) : (
                      "Open the popup to detect"
                    )}
                  </span>
                </div>
                <div><span>Challenge resets</span><span>{pad(0)}:{pad(0)} UTC ({resetLocal} local)</span></div>
              </div>
              <div className="db-switch-row">
                <div>
                  <div className="db-row-title">Daily Challenge reminders</div>
                  <div className="db-row-desc">{off ? "Turn on daily reminders first." : "Reminds you until it's solved."}</div>
                </div>
                <Switch id="leetcodeEnabled" label="Daily Challenge reminders" checked={settings.leetcodeEnabled} disabled={off} onChange={(v) => update({ leetcodeEnabled: v })} />
              </div>
              <div className="db-card-actions">
                {!leetcodeUser && (
                  <a className="rc-btn" href="https://leetcode.com/accounts/login/" target="_blank" rel="noreferrer">
                    Sign in to LeetCode
                  </a>
                )}
              </div>
            </section>

            <section className="db-card" aria-label="Codeforces">
              <div className="db-card-head">
                <BarChart3 size={16} aria-hidden="true" />
                <h3>Codeforces</h3>
                <Chip kind={settings.codeforcesEnabled && settings.codeforcesHandle ? "green" : ""}>
                  {settings.codeforcesEnabled ? (settings.codeforcesHandle ? "Tracking" : "Needs handle") : "Off"}
                </Chip>
              </div>
              <div className="db-field">
                <label className="rc-label" htmlFor="codeforcesHandle">Handle</label>
                <input
                  id="codeforcesHandle"
                  className="rc-input"
                  type="text"
                  placeholder="tourist"
                  autoComplete="off"
                  spellCheck={false}
                  value={settings.codeforcesHandle}
                  disabled={!settings.codeforcesEnabled}
                  onChange={(e) => update({ codeforcesHandle: e.target.value.trim() }, 600)}
                />
              </div>
              <div className="db-switch-row">
                <div>
                  <div className="db-row-title">Streak tracking</div>
                  <div className="db-row-desc">Days with an accepted submission.</div>
                </div>
                <Switch id="codeforcesEnabled" label="Codeforces streak tracking" checked={settings.codeforcesEnabled} onChange={(v) => update({ codeforcesEnabled: v })} />
              </div>
              {settings.codeforcesEnabled && !settings.codeforcesHandle && (
                <div className="db-note warn" style={{ margin: 0 }}>Enter your handle to start tracking.</div>
              )}
            </section>

            <GitHubSection notify={notify} />
            <div className="db-linkedin-wide">
              <LinkedInSection notify={notify} />
            </div>
          </div>
        </section>

        <section className="db-section" id="appearance" aria-labelledby="appearance-t">
          <div className="db-section-head">
            <h2 id="appearance-t"><span>03</span> Appearance</h2>
            <span className="rc-label">Theme</span>
          </div>
          <div className="db-panel">
            <div className="db-themes">
              {THEMES.map((t) => (
                <button key={t.value} type="button" className="db-theme" aria-pressed={settings.theme === t.value} onClick={() => chooseTheme(t.value)}>
                  <span className="db-theme-top">
                    {t.name} {settings.theme === t.value && <Check size={14} aria-hidden="true" />}
                  </span>
                  <span className="db-swatch" style={{ background: t.swatch.background, borderColor: t.swatch.borderColor }}>
                    {t.swatch.blocks.map((c, i) => <i key={i} style={{ background: c }} />)}
                  </span>
                  <small>{t.note}</small>
                </button>
              ))}
            </div>
          </div>
        </section>

<<<<<<< HEAD
        <section className="db-section" id="logs" aria-labelledby="logs-t">
          <div className="db-section-head">
            <h2 id="logs-t"><span>04</span> Logs</h2>
            <span className="rc-label">Activity</span>
          </div>
          <LogsSection notify={notify} />
        </section>

        <section className="db-section" id="about" aria-labelledby="about-t">
          <div className="db-section-head">
            <h2 id="about-t"><span>05</span> About</h2>
=======
        <section className="db-section" id="about" aria-labelledby="about-t">
          <div className="db-section-head">
            <h2 id="about-t"><span>04</span> About</h2>
>>>>>>> origin/main
            <span className="rc-label">v{version}</span>
          </div>
          <div className="db-about">
            <div className="db-panel">
              <Row title="Recap" description="LeetCode and Codeforces reminders, streaks and GitHub sync. Free and open source (MIT).">
                <Chip>v{version}</Chip>
              </Row>
              <div className="db-links">
                <a href={SITE_URL} target="_blank" rel="noreferrer">Website <ExternalLink size={11} aria-hidden="true" /></a>
                <a href={REPO_URL} target="_blank" rel="noreferrer">Source <ExternalLink size={11} aria-hidden="true" /></a>
                <a href={PRIVACY_URL} target="_blank" rel="noreferrer">Privacy <ExternalLink size={11} aria-hidden="true" /></a>
                <a href={TERMS_URL} target="_blank" rel="noreferrer">Terms <ExternalLink size={11} aria-hidden="true" /></a>
              </div>
            </div>
            <div className="db-panel">
              <Row title="Support Recap" description="Recap is free and ad-free. If it helps keep your streak alive, consider chipping in toward its upkeep.">
                <a className="rc-btn" href={SUPPORT_URL} target="_blank"rel="noreferrer" style={{ background: "#FFDD00", color: "#000000",Color: "#000000", fontWeight: 600 }}>
                  <Heart size={13} fill="#000000" aria-hidden="true" /> Buy me a coffee
                </a>
              </Row>
            </div>
          </div>
        </section>
      </main>

      <div className={`db-toast ${toast.kind}${toast.visible ? " show" : ""}`} role="status" aria-live="polite">
        {toast.kind === "error" ? <AlertCircle size={14} aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}
        {toast.text}
      </div>
    </div>
  );
}

render(<Settings />, document.getElementById("react-target"));
