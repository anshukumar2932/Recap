import React, { useEffect, useRef, useState } from "react";
import { Alert, Badge, Button, Card, Form } from "react-bootstrap";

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
    401: "GitHub rejected the login. Disconnect and connect again.",
    403: "GitHub says you don't have access to that repository.",
    404: `Couldn't find ${name}. Check the name (owner/repo).`,
    422: `Couldn't create ${name}; it may already exist. Try "Link existing" instead.`,
  };
  return byStatus[error.status] || error.message;
}

export default function GitHubSection() {
  const [state, setState] = useState(null);
  const [device, setDevice] = useState(null); // { user_code, verification_uri } while waiting
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [repoInput, setRepoInput] = useState("leetcode-solutions");
  const abortRef = useRef(null);

  const reload = () => getGitHubState().then(setState);

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (e) {
      /* clipboard unavailable: the code is still shown on screen */
    }
  };

  useEffect(() => {
    reload();
    return () => abortRef.current?.abort();
  }, []);

  const saveLogin = async (token) => {
    const user = await getUser(token);
    await chrome.storage.local.set({ githubToken: token, githubUser: user.login });
  };

  // One click: GitHub's authorize page opens, you press Authorize, it closes by itself.
  const signIn = async () => {
    setError("");
    setBusy(true);
    try {
      await saveLogin(await signInWithBrowser());
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      reload();
    }
  };

  // Fallback: type a short code on github.com/login/device.
  const connect = async () => {
    setError("");
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const flow = await startDeviceFlow();
      setDevice(flow);
      await copyCode(flow.user_code); // already on the clipboard when GitHub opens: just paste
      chrome.tabs.create({ url: flow.verification_uri });

      await saveLogin(await pollForToken(flow, { signal: controller.signal }));
    } catch (e) {
      if (e.message !== "cancelled") setError(e.message);
    } finally {
      setDevice(null);
      setBusy(false);
      reload();
    }
  };

  const cancelConnect = () => abortRef.current?.abort();

  const chooseRepo = async (create) => {
    const raw = repoInput.trim();
    if (!raw) return;
    setError("");
    setBusy(true);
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
    } catch (e) {
      setError(friendlyError(e, raw));
    } finally {
      setBusy(false);
      reload();
    }
  };

  const disconnect = async () => {
    await chrome.storage.local.remove(["githubToken", "githubUser", "githubRepo"]);
    setError("");
    reload();
  };

  const unlinkRepo = async () => {
    await chrome.storage.local.remove("githubRepo");
    reload();
  };

  const toggleAutoSync = async (checked) => {
    await chrome.storage.local.set({ githubAutoSync: checked });
    reload();
  };

  if (!state) return null;

  const connected = !!state.githubToken;
  const counts = countStats(state.githubStats?.problems);

  return (
    <Card className="mb-3 shadow-sm border-0">
      <Card.Body>
        <div className="d-flex align-items-center mb-2">
          <span className="fs-5 me-2">🐙</span>
          <Card.Title className="mb-0">GitHub sync</Card.Title>
        </div>
        <Card.Text className="text-muted small mb-3">
          Commit every accepted LeetCode solution to your own repository. Changes here apply
          immediately; you don't need to press Save.
        </Card.Text>

        {error && (
          <Alert variant="danger" className="py-2 small">
            {error}
          </Alert>
        )}

        {!connected && !device && (
          <>
            {!isClientIdConfigured() && (
              <Alert variant="warning" className="py-2 small">
                Add your GitHub OAuth App client ID to <code>src/github/config.js</code> and
                rebuild before connecting.
              </Alert>
            )}
            {isWebFlowConfigured() ? (
              <>
                <Button size="sm" disabled={busy} onClick={signIn}>
                  Sign in with GitHub
                </Button>
                <Button size="sm" variant="link" disabled={busy} onClick={connect}>
                  Use a code instead
                </Button>
                <details className="small text-muted mt-2">
                  <summary style={{ cursor: "pointer" }}>Redirect URL for your GitHub OAuth App</summary>
                  <div className="font-monospace user-select-all mt-1">{redirectUri()}</div>
                </details>
              </>
            ) : (
              <Button size="sm" disabled={busy || !isClientIdConfigured()} onClick={connect}>
                Connect GitHub
              </Button>
            )}
          </>
        )}

        {device && (
          <Alert variant="info" className="py-2 small mb-0">
            <div>
              Enter this code on GitHub (a tab just opened):
              <div className="d-flex align-items-center gap-2 my-1">
                <span className="fs-4 fw-bold font-monospace user-select-all">{device.user_code}</span>
                <Button
                  size="sm"
                  variant={copied ? "success" : "outline-primary"}
                  onClick={() => copyCode(device.user_code)}
                >
                  {copied ? "Copied ✓" : "Copy code"}
                </Button>
              </div>
              <div className="text-muted mb-1">The code is copied for you. Click the first box on GitHub and paste (Ctrl+V).</div>
              <a href={device.verification_uri} target="_blank" rel="noreferrer">
                {device.verification_uri}
              </a>
            </div>
            <div className="text-muted mt-1">Waiting for you to authorize…</div>
            <Button size="sm" variant="outline-secondary" className="mt-2" onClick={cancelConnect}>
              Cancel
            </Button>
          </Alert>
        )}

        {connected && !state.githubRepo && (
          <>
            <div className="small mb-2">
              Connected as <b>{state.githubUser}</b>. Pick where solutions should go:
            </div>
            <Form.Control
              size="sm"
              className="mb-2"
              placeholder="repo-name or owner/repo-name"
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
            />
            <div className="d-flex gap-2">
              <Button size="sm" disabled={busy} onClick={() => chooseRepo(true)}>
                Create private repo
              </Button>
              <Button size="sm" variant="outline-primary" disabled={busy} onClick={() => chooseRepo(false)}>
                Link existing
              </Button>
              <Button size="sm" variant="link" className="ms-auto" onClick={disconnect}>
                Disconnect
              </Button>
            </div>
          </>
        )}

        {connected && state.githubRepo && (
          <>
            <div className="small mb-2">
              <b>{state.githubUser}</b> →{" "}
              <a href={`https://github.com/${state.githubRepo}`} target="_blank" rel="noreferrer">
                {state.githubRepo}
              </a>
            </div>
            <div className="mb-2">
              <Badge bg="secondary" className="me-1">{counts.solved} solved</Badge>
              <Badge bg="success" className="me-1">{counts.easy} easy</Badge>
              <Badge bg="warning" text="dark" className="me-1">{counts.medium} medium</Badge>
              <Badge bg="danger">{counts.hard} hard</Badge>
            </div>
            <Form.Check
              type="switch"
              id="githubAutoSync"
              label="Commit accepted solutions automatically"
              checked={state.githubAutoSync}
              onChange={(e) => toggleAutoSync(e.target.checked)}
            />
            <div className="d-flex gap-3 mt-2">
              <Button size="sm" variant="link" className="p-0" onClick={unlinkRepo}>
                Change repository
              </Button>
              <Button size="sm" variant="link" className="p-0 text-danger" onClick={disconnect}>
                Disconnect
              </Button>
            </div>
          </>
        )}
      </Card.Body>
    </Card>
  );
}
