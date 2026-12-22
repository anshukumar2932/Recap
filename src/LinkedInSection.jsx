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

  const toggleScreenshot = async (on) => {
    try {
      if (on && !(await chrome.permissions.request({ origins: ["<all_urls>"] }))) {
        notify("error", "Screenshots need that permission, so they stay off.");
        return;
      }
      await save({ linkedinAttachScreenshot: on }, on ? "Screenshots on" : "Screenshots off");
    } catch (e) {
      notify("error", `Couldn't change the screenshot setting: ${e.message}`);
    }
  };

  const disconnect = async () => {
    await chrome.storage.local.remove([
      "linkedinToken",
      "linkedinExpiresAt",
      "linkedinMemberId",
      "linkedinName",
      "linkedinQueue",
      "linkedinPending",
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
    <section className="db-card db-card-featured" id="linkedin" aria-label="LinkedIn">
      <div className="db-card-head">
        <Megaphone size={16} aria-hidden="true" />
        <h3>LinkedIn</h3>
        <Chip kind={chip[0]}>{chip[1]}</Chip>
      </div>

      <div className="db-card-body">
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

        <div style={{ display: "grid", gap: 12 }}>
          <div className="db-switch-row">
            <div>
              <div className="db-row-title">Auto-post to LinkedIn</div>
              <div className="db-row-desc">
                Share solved daily challenges to your feed.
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
              <div className="db-row-title">Ask before posting</div>
              <div className="db-row-desc">Shows a Post or Skip notification first.</div>
            </div>
            <Switch
              id="linkedinAskFirst"
              label="Ask for confirmation before posting to LinkedIn"
              checked={state.linkedinAskFirst}
              onChange={(v) => save({ linkedinAskFirst: v })}
            />
          </div>

          <div className="db-switch-row">
            <div>
              <div className="db-row-title">Post visibility</div>
              <div className="db-row-desc">Who sees your posts on LinkedIn.</div>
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
              <div className="db-row-title">Attach a screenshot</div>
              <div className="db-row-desc">
                Adds a picture of your LeetCode tab. It may show your username and avatar, and is only taken
                when LeetCode is the tab you're looking at.
              </div>
            </div>
            <Switch
              id="linkedinAttachScreenshot"
              label="Attach a screenshot of the LeetCode tab to the post"
              checked={state.linkedinAttachScreenshot}
              onChange={toggleScreenshot}
            />
          </div>


        </div>

        <details className="linkedin-drop">
          <summary>Edit post</summary>
        <div className="linkedin-composer">
          {/* LEFT: TEMPLATE EDITOR */}
          <div className="linkedin-editor">
            <div className="linkedin-panel-heading">
              <div>
                <div className="db-row-title">Post template</div>
                <div className="db-row-desc">
                  Customize how your solved challenges are shared.
                </div>
              </div>
              <Chip kind="plain">Editor</Chip>
            </div>

            <textarea
              id="linkedinTemplate"
              className="rc-textarea linkedin-template-input"
              rows={10}
              value={template}
              spellCheck={false}
              onChange={(e) => setTemplate(e.target.value)}
              onBlur={() =>
                template !== state.linkedinTemplate &&
                save(
                  { linkedinTemplate: template },
                  "Template saved"
                )
              }
            />

            <div className="linkedin-fields">
              <div className="linkedin-fields-heading">
                Available variables
              </div>

              <div className="linkedin-field-list">
                {[
                  "{{number}}",
                  "{{title}}",
                  "{{difficulty}}",
                  "{{topics}}",
                  "{{language}}",
                  "{{problemUrl}}",
                  "{{repoUrl}}",
                ].map((field) => (
                  <code key={field} className="linkedin-field-chip">
                    {field}
                  </code>
                ))}
              </div>

              <div className="rc-muted linkedin-hint">
                Use these variables in your template.
                They are replaced automatically when posting.
              </div>
            </div>
          </div>

          {/* RIGHT: LIVE OUTPUT */}
          <div className="linkedin-preview-panel">
            <div className="linkedin-panel-heading">
              <div>
                <div className="db-row-title">Output preview</div>
                <div className="db-row-desc">
                  Example of your LinkedIn post.
                </div>
              </div>
              <Chip kind="green">Live preview</Chip>
            </div>

            <div className="linkedin-preview-content">
              <div className="linkedin-preview-label">
                POST CONTENT
              </div>

              <div
                className="linkedin-preview-text"
                aria-label="Post preview"
                aria-live="polite"
              >
                {preview || "Your post preview will appear here..."}
              </div>
            </div>

            <div className="linkedin-preview-footer">
              <span>
                <span className="linkedin-status-dot" />
                Updates as you type
              </span>
              <span>Sample data</span>
            </div>
          </div>
        </div>
        </details>

        <details className="linkedin-drop">
          <summary>Advanced</summary>
          <div className="db-switch-row">
            <div>
              <div className="db-row-title">Add a Recap QR mark</div>
              <div className="db-row-desc">
                Puts a small "Posted by Recap" badge with a QR code to the website on the screenshot.
              </div>
            </div>
            <Switch
              id="linkedinStampScreenshot"
              label="Add a Posted by Recap badge with a QR code to the screenshot"
              checked={state.linkedinStampScreenshot}
              disabled={!state.linkedinAttachScreenshot}
              onChange={(v) => save({ linkedinStampScreenshot: v })}
            />
          </div>
          <div className="db-switch-row">
            <div>
              <div className="db-row-title">Include GitHub link</div>
              <div className="db-row-desc">Link to your public repository in posts.</div>
            </div>
            <Switch
              id="linkedinIncludeRepo"
              label="Include a link to the public GitHub repository"
              checked={state.linkedinIncludeRepo}
              onChange={(v) => save({ linkedinIncludeRepo: v })}
            />
          </div>
          <div className="db-switch-row">
            <div>
              <div className="db-row-title">Post history</div>
              <div className="db-row-desc">Clear it to post a deleted problem again.</div>
            </div>
            <Button variant="ghost" className="danger" onClick={async () => {
              await chrome.storage.local.remove(["linkedinPosted", "linkedinQueue", "linkedinPending", "linkedinLastPost"]);
              notify("success", "Post history cleared");
              reload();
            }}>Clear history</Button>
          </div>
      {isClientIdConfigured() && (
        <div className="rc-muted" style={{ fontSize: 11 }}>
          Redirect: <code>{redirectUri()}</code>{" "}
          <Button variant="ghost" icon={Copy} onClick={copyRedirect}>Copy</Button>
        </div>
      )}
        </details>
      </div>

      {!connected && !isConfigured() && (
        <div className="db-note warn" style={{ margin: 0 }}>
          <strong>Setup required:</strong> Create a LinkedIn app at <a href="https://www.linkedin.com/developers/apps" target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'underline' }}>linkedin.com/developers/apps</a>, then add your Client ID and Worker URL to <code>src/linkedin/config.js</code>. See the <code>worker/README.md</code> for complete steps.
        </div>
      )}

      {(expired || last?.authError) && (
        <div className="db-note error" style={{ margin: 0 }} role="alert">
          LinkedIn session expired. Sign in again to resume.
        </div>
      )}

      {last?.status === "error" && !last.authError && (
        <div className="db-note error" style={{ margin: 0 }} role="alert">{last.error}</div>
      )}

      {error && <div className="db-note error" style={{ margin: 0 }} role="alert">{error}</div>}

      <div className="db-card-actions">
        {(!connected || expired || last?.authError) && (
          <Button variant="primary" icon={Link2} busy={busy} disabled={busy || !isConfigured()} onClick={signIn}>
            {connected ? "Re-authenticate" : "Connect with LinkedIn"}
          </Button>
        )}
        {connected && (
          <Button variant="ghost" className="danger" icon={LogOut} onClick={disconnect}>Disconnect</Button>
        )}
      </div>

    </section>
  );
}
