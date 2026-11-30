import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, GitBranch, KeyRound, Link2, LogOut } from "lucide-react";

import { Button, Notice, Row, Section, Switch } from "./ui.jsx";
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

function friendlyError(error, name) {
  const byStatus = {
    401: "GitHub rejected the login. Disconnect and sign in again.",
    403: "GitHub says you don't have access to that repository.",
    404: `Couldn't find ${name}. Check the name (owner/repo).`,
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
  const abortRef = useRef(null);

  const reload = () => getGitHubState().then(setState);

  useEffect(() => {
    reload();
    return () => abortRef.current?.abort();
  }, []);

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (e) {
      /* clipboard unavailable: the code is still on screen */
    }
  };

  const saveLogin = async (token) => {
    const user = await getUser(token);
    await chrome.storage.local.set({ githubToken: token, githubUser: user.login });
    notify("success", `Signed in as ${user.login}`);
  };

  // One click: GitHub's authorize page opens, you press Authorize, and it closes by itself.
  const signIn = async () => {
    setError("");
    setBusy("signin");
    try {
      await saveLogin(await signInWithBrowser());
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
      reload();
    }
  };

  // Fallback: type a short code on github.com/login/device (the code is copied for you).
  const connectWithCode = async () => {
    setError("");
    setBusy("code");
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const flow = await startDeviceFlow();
      setDevice(flow);
      await copyCode(flow.user_code);
      chrome.tabs.create({ url: flow.verification_uri });
      await saveLogin(await pollForToken(flow, { signal: controller.signal }));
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
        repo = await createRepo(token, raw.replace(/^.*\//, ""), "LeetCode solutions synced by Recap");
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
      setError(friendlyError(e, raw));
    } finally {
      setBusy("");
      reload();
    }
  };

  const disconnect = async () => {
    await chrome.storage.local.remove(["githubToken", "githubUser", "githubRepo"]);
    setError("");
    notify("success", "GitHub disconnected");
    reload();
  };

  const setAutoSync = async (checked) => {
    await chrome.storage.local.set({ githubAutoSync: checked });
    notify("success", checked ? "Automatic commits on" : "Automatic commits off");
    reload();
  };

  if (!state) return null;

  const connected = !!state.githubToken;
  const counts = countStats(state.githubStats?.problems);

  return (
    <Section
      id="github"
      icon={GitBranch}
      title="GitHub"
      description="Commit every accepted LeetCode solution to a repository you own."
    >
      <Row
        htmlFor="githubAutoSync"
        title="Automatic commits"
        description="Commit as soon as a submission is accepted. Needs a connected account and a linked repository."
      >
        <Switch id="githubAutoSync" checked={state.githubAutoSync} onChange={setAutoSync} />
      </Row>

      <Row
        title="Account"
        description={
          connected
            ? `Signed in as ${state.githubUser}.`
            : "Sign in so Recap can write to your repository. Access can be revoked any time on GitHub."
        }
      >
        {connected ? (
          <Button icon={LogOut} variant="danger" onClick={disconnect}>
            Disconnect
          </Button>
        ) : isWebFlowConfigured() ? (
          <>
            <Button variant="primary" icon={Link2} busy={busy === "signin"} disabled={!!busy} onClick={signIn}>
              Sign in with GitHub
            </Button>
            <Button variant="ghost" icon={KeyRound} disabled={!!busy} onClick={connectWithCode}>
              Use a code
            </Button>
          </>
        ) : (
          <Button
            variant="primary"
            icon={KeyRound}
            busy={busy === "code"}
            disabled={!!busy || !isClientIdConfigured()}
            onClick={connectWithCode}
          >
            Connect with a code
          </Button>
        )}
      </Row>

      {!connected && !isClientIdConfigured() && (
        <Notice kind="warn">
          Add your GitHub OAuth App client ID to <code>src/github/config.js</code> and rebuild first.
        </Notice>
      )}

      {device && (
        <Notice kind="info">
          Enter this code on GitHub (a tab just opened). It is already copied: click the first box and paste.
          <div className="rc-code">
            <strong>{device.user_code}</strong>
            <Button icon={copied ? Check : Copy} variant={copied ? "success" : ""} onClick={() => copyCode(device.user_code)}>
              {copied ? "Copied" : "Copy"}
            </Button>
            <a href={device.verification_uri} target="_blank" rel="noreferrer">
              github.com/login/device
            </a>
          </div>
          <span className="rc-muted">Waiting for you to authorize…</span>{" "}
          <Button variant="ghost" onClick={() => abortRef.current?.abort()}>
            Cancel
          </Button>
        </Notice>
      )}

      {error && <Notice kind="error">{error}</Notice>}

      {connected && (
        <Row
          stack={!state.githubRepo}
          title="Repository"
          description={
            state.githubRepo ? (
              <a href={`https://github.com/${state.githubRepo}`} target="_blank" rel="noreferrer">
                {state.githubRepo}
              </a>
            ) : (
              "Create a private repository, or link one you already have."
            )
          }
        >
          {state.githubRepo ? (
            <Button variant="ghost" onClick={() => chrome.storage.local.remove("githubRepo").then(reload)}>
              Change
            </Button>
          ) : (
            <>
              <input
                className="rc-input grow"
                aria-label="Repository name"
                placeholder="repo-name or owner/repo-name"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
              />
              <Button variant="primary" busy={busy === "repo"} disabled={!!busy} onClick={() => chooseRepo(true)}>
                Create private repo
              </Button>
              <Button disabled={!!busy} onClick={() => chooseRepo(false)}>
                Link existing
              </Button>
            </>
          )}
        </Row>
      )}

      {connected && state.githubRepo && (
        <Row title="Solved" description="Counted from your commits; also saved as stats.json in the repository.">
          <div className="rc-pills">
            <span className="rc-pill">{counts.solved} total</span>
            <span className="rc-pill easy">{counts.easy} easy</span>
            <span className="rc-pill medium">{counts.medium} medium</span>
            <span className="rc-pill hard">{counts.hard} hard</span>
          </div>
        </Row>
      )}

      {!connected && isWebFlowConfigured() && (
        <Row title="Redirect URL" description="Add this to your GitHub OAuth App's redirect URIs for one-click sign-in.">
          <code>{redirectUri()}</code>
        </Row>
      )}
    </Section>
  );
}
