import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, GitCommitHorizontal, KeyRound, Link2, LogOut } from "lucide-react";

import { Button, Chip, Switch } from "./ui.jsx";
import { GITHUB_SCOPE_PRIVATE, GITHUB_SCOPE_PUBLIC } from "./github/config.js";
import {
  isClientIdConfigured,
  isWebFlowConfigured,
  pollForToken,
  redirectUri,
  signInWithBrowser,
  startDeviceFlow,
} from "./github/auth.js";
import { createRepo, getRepo, getUser } from "./github/api.js";
import { mergeStatsWithRepo } from "./github/stats.js";
import { countStats, getGitHubState } from "./github/store.js";

function friendlyError(error, name, scope) {
  const publicOnly = scope === GITHUB_SCOPE_PUBLIC;
  const byStatus = {
    401: "GitHub rejected the login. Disconnect and sign in again.",
    403: "GitHub says you don't have access to that repository.",
    404: `Couldn't find ${name}. Check the name (owner/repo).${
      publicOnly ? " This login can only see public repositories; for a private one, reconnect with private access." : ""
    }`,
    422: `Couldn't create ${name}; it may already exist. Try "Link existing" instead.`,
  };
  return byStatus[error.status] || error.message;
}

export default function GitHubSection({ notify }) {
  const [state, setState] = useState(null);
  const [device, setDevice] = useState(null); // { user_code, verification_uri } while waiting
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [repoInput, setRepoInput] = useState("leetcode-solutions");
  const [access, setAccess] = useState("public"); // "public" = public_repo, "private" = repo
  const abortRef = useRef(null);
  const [noticeClosed, setNoticeClosed] = useState(false); // closed until Settings is reopened

  const reload = () => getGitHubState().then(setState);

  useEffect(() => {
    reload();
    return () => abortRef.current?.abort();
  }, []);

  // Copies text and says so: a toast here, plus a desktop notification because the GitHub tab
  // opens in front of this page and would hide the toast.
  const copyText = async (text, { toast, desktop } = {}) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      notify("error", "Couldn't copy. Select the text and copy it by hand.");
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
    if (toast) notify("success", toast);
    if (desktop) {
      const { notificationsEnabled = true } = await chrome.storage.local.get("notificationsEnabled");
      if (notificationsEnabled) {
        chrome.notifications.create("github-code-copied", {
          type: "basic",
          iconUrl: "icon-128.png",
          title: desktop.title,
          message: desktop.message,
          priority: 0,
        });
      }
    }
  };

  const copyCode = (code) =>
    copyText(code, {
      toast: "Code copied. Paste it on GitHub.",
      desktop: { title: "GitHub code copied", message: `Paste ${code} into the box on GitHub.` },
    });

  const scopeFor = (kind) => (kind === "private" ? GITHUB_SCOPE_PRIVATE : GITHUB_SCOPE_PUBLIC);

  const saveLogin = async (token, scope) => {
    const user = await getUser(token);
    const { githubLastSync } = await getGitHubState();
    await chrome.storage.local.set({
      githubToken: token,
      githubScope: scope,
      githubUser: user.login,
      // a fresh login clears an earlier "login rejected" error
      ...(githubLastSync?.authError ? { githubLastSync: null } : {}),
    });
    notify("success", `Signed in as ${user.login}`);
  };

  // One click: GitHub's authorize page opens, you press Authorize, and it closes by itself.
  const signIn = async (kind = access) => {
    setError("");
    setBusy("signin");
    try {
      const scope = scopeFor(kind);
      await saveLogin(await signInWithBrowser({ scope }), scope);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
      reload();
    }
  };

  // Fallback: type a short code on github.com/login/device (the code is copied for you).
  const connectWithCode = async (kind = access) => {
    setError("");
    setBusy("code");
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const scope = scopeFor(kind);
      const flow = await startDeviceFlow({ scope });
      setDevice(flow);
      await copyCode(flow.user_code);
      chrome.tabs.create({ url: flow.verification_uri });
      await saveLogin(await pollForToken(flow, { signal: controller.signal }), scope);
    } catch (e) {
      if (e.message !== "cancelled") setError(e.message);
    } finally {
      setDevice(null);
      setBusy("");
      reload();
    }
  };

  const chooseRepo = async (create) => {
    const raw = repoInput.trim();
    if (!raw) return;
    setError("");
    setBusy("repo");
    const { githubToken: token, githubUser: user } = state;
    try {
      let repo;
      if (create) {
        repo = await createRepo(token, raw.replace(/^.*\//, ""), "LeetCode solutions synced by Recap", {
          // Logins from before the scope was recorded have the full "repo" scope, so keep private.
          isPrivate: state.githubScope !== GITHUB_SCOPE_PUBLIC,
        });
      } else {
        repo = await getRepo(token, raw.includes("/") ? raw : `${user}/${raw}`);
        if (repo.permissions && !repo.permissions.push) {
          throw new Error("You don't have push access to that repository.");
        }
      }
      await chrome.storage.local.set({ githubRepo: repo.full_name });
      await mergeStatsWithRepo(token, repo.full_name, { write: false }).catch(() => {});
      notify("success", `Linked ${repo.full_name}`);
    } catch (e) {
      setError(friendlyError(e, raw, state.githubScope));
    } finally {
      setBusy("");
      reload();
    }
  };

  const disconnect = async () => {
<<<<<<< HEAD
    await chrome.storage.local.remove(["githubToken", "githubUser", "githubRepo", "githubScope", "githubScopeNoticeDismissed"]);
=======
    await chrome.storage.local.remove(["githubToken", "githubUser", "githubRepo", "githubScope"]);
>>>>>>> origin/main
    setError("");
    notify("success", "GitHub disconnected");
    reload();
  };

  // Keeps the repository and statistics; only the login is replaced.
  // `kind` ("public" | "private") picks the new access level; by default the old one is kept.
  const reconnect = async (kind) => {
    const keep = state.githubScope === GITHUB_SCOPE_PUBLIC ? "public" : "private";
    const next = typeof kind === "string" ? kind : keep;
    await chrome.storage.local.remove(["githubToken", "githubUser", "githubScope"]);
    await reload();
    if (isWebFlowConfigured()) await signIn(next);
    else await connectWithCode(next);
  };

  const setAutoSync = async (checked) => {
    await chrome.storage.local.set({ githubAutoSync: checked });
    notify("success", checked ? "Automatic commits on" : "Automatic commits off");
<<<<<<< HEAD
    reload();
  };

  const setNoticeDismissed = async (dismissed) => {
    await chrome.storage.local.set({ githubScopeNoticeDismissed: dismissed });
    setNoticeClosed(false);
=======
>>>>>>> origin/main
    reload();
  };

  if (!state) return null;

  const connected = !!state.githubToken;
  const broadAccess = connected && state.githubScope !== GITHUB_SCOPE_PUBLIC;
  const noticeHidden = noticeClosed || state.githubScopeNoticeDismissed;
  const counts = countStats(state.githubStats?.problems);
  const linked = connected && !!state.githubRepo;
  const loginRejected = connected && !!state.githubLastSync?.authError;

  return (
    <section className="db-card" id="github" aria-label="GitHub">
      <div className="db-card-head">
        <GitCommitHorizontal size={16} aria-hidden="true" />
        <h3>GitHub</h3>
        <Chip kind={loginRejected ? "red" : linked ? "green" : connected ? "amber" : ""}>
          {loginRejected ? "Login expired" : linked ? "Syncing" : connected ? "No repo" : "Not connected"}
        </Chip>
      </div>

      <div className="db-kv">
        <div>
          <span>Account</span>
          <span>
            {connected ? (
              <a href={`https://github.com/${state.githubUser}`} target="_blank" rel="noreferrer">
                <span>{state.githubUser}</span> <ExternalLink size={11} aria-hidden="true" />
              </a>
            ) : (
              "Not signed in"
            )}
          </span>
        </div>
        <div>
          <span>Repository</span>
          <span>
            {state.githubRepo ? (
              <a href={`https://github.com/${state.githubRepo}`} target="_blank" rel="noreferrer" title={state.githubRepo}>
                <span>{state.githubRepo}</span> <ExternalLink size={11} aria-hidden="true" />
              </a>
            ) : (
              "None"
            )}
          </span>
        </div>
<<<<<<< HEAD
        {connected && (
          <div>
            <span>Access</span>
            <span>
              {broadAccess ? "Public and private repos" : "Public repos only"}
              {broadAccess && noticeHidden && (
                <>
                  {" "}
                  <Button variant="ghost" onClick={() => setNoticeDismissed(false)}>Details</Button>
                </>
              )}
            </span>
          </div>
        )}
=======
>>>>>>> origin/main
        {linked && (
          <div>
            <span>Solved</span>
            <span>
              <a href={`https://github.com/${state.githubRepo}/blob/HEAD/stats.json`} target="_blank" rel="noreferrer">
                <span>{counts.solved} ({counts.easy}E {counts.medium}M {counts.hard}H)</span> <ExternalLink size={11} aria-hidden="true" />
              </a>
            </span>
          </div>
        )}
      </div>

      <div className="db-switch-row">
        <div>
          <div className="db-row-title">Automatic commits</div>
          <div className="db-row-desc">Commit when a submission is accepted.</div>
        </div>
        <Switch id="githubAutoSync" label="Automatic commits" checked={state.githubAutoSync} onChange={setAutoSync} />
      </div>

      {!connected && !isClientIdConfigured() && (
        <div className="db-note warn" style={{ margin: 0 }}>
          Add your GitHub OAuth App client ID to <code>src/github/config.js</code> and rebuild first.
        </div>
      )}

      {device && (
        <div className="db-note" style={{ margin: 0 }} role="status">
          Enter this code on GitHub (a tab just opened). It is copied: click the first box and paste.
          <div className="db-code">
            <strong>{device.user_code}</strong>
            <Button icon={copied ? Check : Copy} onClick={() => copyCode(device.user_code)}>
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
          <span className="rc-muted">Waiting for you to authorize…</span>{" "}
          <Button variant="ghost" onClick={() => abortRef.current?.abort()}>Cancel</Button>
        </div>
      )}

      {loginRejected && (
        <div className="db-note error" style={{ margin: 0 }} role="alert">
          GitHub rejected the saved login (it was revoked or it expired), so commits are paused.
          <div style={{ marginTop: 6 }}>
            <Button variant="primary" icon={Link2} busy={!!busy} onClick={() => reconnect()}>Sign in again</Button>
          </div>
        </div>
      )}

      {error && <div className="db-note error" style={{ margin: 0 }} role="alert">{error}</div>}

      {!connected && (
        <div style={{ display: "grid", gap: 4 }}>
          <label className="rc-muted" htmlFor="githubAccess" style={{ fontSize: 12 }}>Repository access</label>
          <select
            id="githubAccess"
            className="rc-input"
            value={access}
            disabled={!!busy}
            onChange={(e) => setAccess(e.target.value)}
          >
            <option value="public">Public repositories only (recommended)</option>
            <option value="private">Public and private repositories</option>
          </select>
          {access === "private" && (
            <div className="rc-muted" style={{ fontSize: 11 }}>
              GitHub only offers all-or-nothing access to private repos: this login could read and write every
              private repository on your account. Choose it only if your solutions repo is private.
            </div>
          )}
        </div>
      )}

<<<<<<< HEAD
      {broadAccess && !noticeHidden && (
        <div className="db-note warn" style={{ margin: 0 }}>
          Kindly note: this login can access all of your private repositories. If your solutions repo is public,
          switch to public-only access, then revoke the old login at{" "}
          <a href="https://github.com/settings/applications" target="_blank" rel="noreferrer">
            github.com/settings/applications
          </a>
          .
          <div style={{ marginTop: 6, display: "flex", gap: 6, flexWrap: "wrap" }}>
            <Button disabled={!!busy} onClick={() => reconnect("public")}>Switch to public-only</Button>
            <Button variant="ghost" onClick={() => setNoticeClosed(true)}>Close</Button>
            <Button variant="ghost" onClick={() => setNoticeDismissed(true)}>Don't remind me again</Button>
=======
      {connected && state.githubScope !== GITHUB_SCOPE_PUBLIC && (
        <div className="db-note warn" style={{ margin: 0 }}>
          This login can access all of your private repositories. If your solutions repo is public, switch to
          public-only access, then revoke the old login at github.com/settings/applications.
          <div style={{ marginTop: 6 }}>
            <Button disabled={!!busy} onClick={() => reconnect("public")}>Switch to public-only</Button>
>>>>>>> origin/main
          </div>
        </div>
      )}

      {connected && !state.githubRepo && (
        <div style={{ display: "grid", gap: 6 }}>
          <input
            className="rc-input"
            aria-label="Repository name"
            placeholder="repo-name or owner/repo-name"
            value={repoInput}
            onChange={(e) => setRepoInput(e.target.value)}
          />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <Button variant="primary" busy={busy === "repo"} disabled={!!busy} onClick={() => chooseRepo(true)}>
              {state.githubScope === GITHUB_SCOPE_PUBLIC ? "Create public repo" : "Create private repo"}
            </Button>
            <Button disabled={!!busy} onClick={() => chooseRepo(false)}>Link existing</Button>
          </div>
        </div>
      )}

      <div className="db-card-actions">
        {!connected &&
          (isWebFlowConfigured() ? (
            <>
              <Button variant="primary" icon={Link2} busy={busy === "signin"} disabled={!!busy} onClick={() => signIn()}>
                Sign in with GitHub
              </Button>
              <Button variant="ghost" icon={KeyRound} disabled={!!busy} onClick={() => connectWithCode()}>Use a code</Button>
            </>
          ) : (
            <Button
              variant="primary"
              icon={KeyRound}
              busy={busy === "code"}
              disabled={!!busy || !isClientIdConfigured()}
              onClick={() => connectWithCode()}
            >
              Connect with a code
            </Button>
          ))}
        {linked && (
          <Button variant="ghost" onClick={() => chrome.storage.local.remove("githubRepo").then(reload)}>
            Change repository
          </Button>
        )}
        {connected && (
          <Button variant="ghost" className="danger" icon={LogOut} onClick={disconnect}>Disconnect</Button>
        )}
      </div>

      {!connected && isWebFlowConfigured() && (
        <div className="rc-muted" style={{ fontSize: 11 }}>
          Redirect URL for your OAuth App: <code>{redirectUri()}</code>{" "}
          <Button
            variant="ghost"
            icon={Copy}
            onClick={() => copyText(redirectUri(), { toast: "Redirect URL copied." })}
          >
            Copy
          </Button>
        </div>
      )}
    </section>
  );
}
