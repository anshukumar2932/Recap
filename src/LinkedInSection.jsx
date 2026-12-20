import React, { useEffect, useState } from "react";
import { Copy, Link2, LogOut, Megaphone } from "lucide-react";

import { Button, Chip, Switch } from "./ui.jsx";
import { isClientIdConfigured, isConfigured, redirectUri, signInWithLinkedIn } from "./linkedin/auth.js";
import { DEFAULT_TEMPLATE, getLinkedInState, isExpired } from "./linkedin/store.js";
import { renderTemplate, SAMPLE_VARIABLES } from "./linkedin/post.js";

const DAY_MS = 24 * 60 * 60 * 1000;

export default function LinkedInSection({ notify }) {
  const [state, setState] = useState(null);
  const [template, setTemplate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const reload = () =>
    getLinkedInState().then((s) => {
      setState(s);
      setTemplate((current) => current || s.linkedinTemplate);
    });

  useEffect(() => {
    reload();
  }, []);

  const save = async (values, message) => {
    await chrome.storage.local.set(values);
    if (message) notify("success", message);
    reload();
  };

  const signIn = async () => {
    setError("");
    setBusy(true);
    try {
      const login = await signInWithLinkedIn();
      await chrome.storage.local.set({
        linkedinToken: login.token,
        linkedinExpiresAt: login.expiresAt,
        linkedinMemberId: login.memberId,
        linkedinName: login.name,
        linkedinLastPost: null,
      });
      notify("success", `Signed in to LinkedIn as ${login.name || "your account"}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      reload();
    }
  };

  const disconnect = async () => {
    await chrome.storage.local.remove([
      "linkedinToken",
      "linkedinExpiresAt",
      "linkedinMemberId",
      "linkedinName",
      "linkedinQueue",
    ]);
    await chrome.storage.local.set({ linkedinAutoPost: false });
    notify("success", "LinkedIn disconnected");
    reload();
  };

  const copyRedirect = async () => {
    try {
      await navigator.clipboard.writeText(redirectUri());
      notify("success", "Redirect URL copied.");
    } catch (e) {
      notify("error", "Couldn't copy. Select the text and copy it by hand.");
    }
  };

  if (!state) return null;

  const connected = !!(state.linkedinToken && state.linkedinMemberId);
  const expired = connected && isExpired(state);
  const daysLeft = state.linkedinExpiresAt ? Math.ceil((state.linkedinExpiresAt - Date.now()) / DAY_MS) : null;
  const last = state.linkedinLastPost;
  const preview = renderTemplate(template, SAMPLE_VARIABLES, { plain: true });

  const chip = expired || last?.authError
    ? ["red", "Login expired"]
    : connected && state.linkedinAutoPost
    ? ["green", "Posting"]
    : connected
    ? ["amber", "Auto-post off"]
    : ["", "Not connected"];

  return (
    <section className="db-card" id="linkedin" aria-label="LinkedIn">
      <div className="db-card-head">
        <Megaphone size={16} aria-hidden="true" />
        <h3>LinkedIn</h3>
        <Chip kind={chip[0]}>{chip[1]}</Chip>
      </div>

      <div className="db-kv">
        <div>
          <span>Account</span>
          <span>{connected ? state.linkedinName || "Signed in" : "Not signed in"}</span>
        </div>
        {connected && daysLeft !== null && !expired && (
          <div>
            <span>Login valid for</span>
            <span>{daysLeft} day{daysLeft === 1 ? "" : "s"}</span>
          </div>
        )}
        {last && (
          <div>
            <span>Last post</span>
            <span title={last.error || ""}>
              {last.status === "ok" ? last.problem : last.status === "queued" ? "Retrying" : "Failed"}
            </span>
          </div>
        )}
      </div>

      <div className="db-switch-row">
        <div>
          <div className="db-row-title">Post after each Accepted submission</div>
          <div className="db-row-desc">
            Publishes to your LinkedIn feed automatically, once per problem per day.
          </div>
        </div>
        <Switch
          id="linkedinAutoPost"
          label="Post to LinkedIn after each accepted submission"
          checked={state.linkedinAutoPost}
          disabled={!connected || expired}
          onChange={(v) => save({ linkedinAutoPost: v }, v ? "LinkedIn posting on" : "LinkedIn posting off")}
        />
      </div>

      <div className="db-switch-row">
        <div>
          <div className="db-row-title">Who can see posts</div>
          <div className="db-row-desc">Your connections, or anyone on LinkedIn.</div>
        </div>
        <select
          className="rc-select"
          aria-label="Post visibility"
          value={state.linkedinVisibility}
          onChange={(e) => save({ linkedinVisibility: e.target.value })}
        >
          <option value="CONNECTIONS">Connections</option>
          <option value="PUBLIC">Public</option>
        </select>
      </div>

      <div className="db-switch-row">
        <div>
          <div className="db-row-title">Link to your solutions</div>
          <div className="db-row-desc">Added only when your GitHub repository is public.</div>
        </div>
        <Switch
          id="linkedinIncludeRepo"
          label="Include a link to the public GitHub repository"
          checked={state.linkedinIncludeRepo}
          onChange={(v) => save({ linkedinIncludeRepo: v })}
        />
      </div>

      <div style={{ display: "grid", gap: 6 }}>
        <label className="db-row-title" htmlFor="linkedinTemplate">Post template</label>
        <textarea
          id="linkedinTemplate"
          className="rc-textarea"
          rows={6}
          value={template}
          onChange={(e) => setTemplate(e.target.value)}
          onBlur={() => template !== state.linkedinTemplate && save({ linkedinTemplate: template }, "Template saved")}
        />
        <div className="rc-muted" style={{ fontSize: 11 }}>
          Fields: <code>{"{{number}} {{title}} {{difficulty}} {{topics}} {{language}} {{problemUrl}} {{repoUrl}} {{siteUrl}}"}</code>.
          A line with an empty field is left out. Words starting with # become hashtags. Your code is never included.
        </div>
        <div className="db-note" style={{ margin: 0, whiteSpace: "pre-wrap" }} aria-label="Post preview">{preview}</div>
        <div>
          <Button
            variant="ghost"
            onClick={() => {
              setTemplate(DEFAULT_TEMPLATE);
              save({ linkedinTemplate: DEFAULT_TEMPLATE }, "Template reset");
            }}
          >
            Reset template
          </Button>
        </div>
      </div>

      {!connected && !isConfigured() && (
        <div className="db-note warn" style={{ margin: 0 }}>
          Create a LinkedIn app, deploy <code>worker/linkedin-oauth-worker.js</code>, then add the client ID and worker URL
          to <code>src/linkedin/config.js</code> and rebuild. Steps are in <code>worker/README.md</code>.
        </div>
      )}

      {(expired || last?.authError) && (
        <div className="db-note error" style={{ margin: 0 }} role="alert">
          LinkedIn logins last about 60 days. Sign in again to resume posting.
        </div>
      )}

      {last?.status === "error" && !last.authError && (
        <div className="db-note error" style={{ margin: 0 }} role="alert">{last.error}</div>
      )}

      {error && <div className="db-note error" style={{ margin: 0 }} role="alert">{error}</div>}

      <div className="db-card-actions">
        {(!connected || expired || last?.authError) && (
          <Button variant="primary" icon={Link2} busy={busy} disabled={busy || !isConfigured()} onClick={signIn}>
            {connected ? "Sign in again" : "Sign in with LinkedIn"}
          </Button>
        )}
        {connected && (
          <Button variant="ghost" className="danger" icon={LogOut} onClick={disconnect}>Disconnect</Button>
        )}
      </div>

      {isClientIdConfigured() && (
        <div className="rc-muted" style={{ fontSize: 11 }}>
          Redirect URL for your LinkedIn app: <code>{redirectUri()}</code>{" "}
          <Button variant="ghost" icon={Copy} onClick={copyRedirect}>Copy</Button>
        </div>
      )}
    </section>
  );
}
