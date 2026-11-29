import React, { useEffect, useState } from "react";
import { Alert, Badge, Button, Card, Form } from "react-bootstrap";

import { connectLinkedIn, disconnectLinkedIn, redirectUri } from "./linkedin/auth.js";
import { getLinkedInState, isConnected } from "./linkedin/store.js";

export default function LinkedInSection() {
  const [state, setState] = useState(null);
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const reload = () =>
    getLinkedInState().then((s) => {
      setState(s);
      setClientId((current) => current || s.linkedinClientId);
      setClientSecret((current) => current || s.linkedinClientSecret);
    });

  useEffect(() => {
    reload();
  }, []);

  const set = async (values) => {
    await chrome.storage.local.set(values);
    reload();
  };

  const connect = async () => {
    setError("");
    setBusy(true);
    try {
      await chrome.storage.local.set({
        linkedinClientId: clientId.trim(),
        linkedinClientSecret: clientSecret.trim(),
      });
      await connectLinkedIn({ clientId: clientId.trim(), clientSecret: clientSecret.trim() });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      reload();
    }
  };

  if (!state) return null;

  const connected = isConnected(state);
  const expired = !connected && !!state.linkedinToken;
  const expires = state.linkedinTokenExpires ? new Date(state.linkedinTokenExpires) : null;

  return (
    <Card className="mb-3 shadow-sm border-0">
      <Card.Body>
        <div className="d-flex align-items-center mb-2">
          <span className="fs-5 me-2">💼</span>
          <Card.Title className="mb-0">LinkedIn posts</Card.Title>
        </div>
        <Card.Text className="text-muted small mb-3">
          After each accepted solution Recap prepares a post: a result summary, how many attempts it
          took, topics and a share image. You review it in the popup and post.
        </Card.Text>

        <Form.Check
          type="switch"
          id="linkedinDraftsEnabled"
          label="Prepare a LinkedIn draft after each accepted solution"
          checked={state.linkedinDraftsEnabled}
          onChange={(e) => set({ linkedinDraftsEnabled: e.target.checked })}
        />

        <details className="mt-3">
          <summary className="small fw-bold" style={{ cursor: "pointer" }}>
            Post directly from Recap (optional, needs your own LinkedIn app)
          </summary>

          <div className="small text-muted mt-2 mb-2">
            Create an app at developers.linkedin.com, add the products <b>Share on LinkedIn</b> and{" "}
            <b>Sign in with LinkedIn using OpenID Connect</b>, and add this redirect URL:
            <div className="font-monospace user-select-all mt-1">{redirectUri()}</div>
            <div className="mt-1">
              Your client secret stays in this browser only. Keep the extension ID stable (publish
              it, or pin a <code>key</code> in the manifest), or this URL changes.
            </div>
          </div>

          {error && (
            <Alert variant="danger" className="py-2 small">
              {error}
            </Alert>
          )}

          {connected ? (
            <>
              <div className="small mb-2">
                Connected as <b>{state.linkedinName || state.linkedinUrn}</b>{" "}
                {expires && <Badge bg="secondary">until {expires.toLocaleDateString()}</Badge>}
              </div>
              <Form.Check
                type="switch"
                id="linkedinAutoPost"
                label="Post automatically without review"
                checked={state.linkedinAutoPost}
                onChange={(e) => set({ linkedinAutoPost: e.target.checked })}
              />
              {state.linkedinAutoPost && (
                <div className="small text-warning mt-1">
                  Posts go live as soon as a solution is accepted, with the text exactly as drafted.
                </div>
              )}
              <Button
                size="sm"
                variant="link"
                className="p-0 mt-2 text-danger"
                onClick={() => disconnectLinkedIn().then(reload)}
              >
                Disconnect
              </Button>
            </>
          ) : (
            <>
              {expired && (
                <Alert variant="warning" className="py-2 small">
                  The LinkedIn login expired. Connect again to keep posting.
                </Alert>
              )}
              <Form.Control
                size="sm"
                className="mb-2"
                placeholder="Client ID"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
              />
              <Form.Control
                size="sm"
                type="password"
                className="mb-2"
                placeholder="Client secret"
                value={clientSecret}
                onChange={(e) => setClientSecret(e.target.value)}
              />
              <Button size="sm" disabled={busy || !clientId.trim() || !clientSecret.trim()} onClick={connect}>
                Connect LinkedIn
              </Button>
            </>
          )}
        </details>
      </Card.Body>
    </Card>
  );
}
