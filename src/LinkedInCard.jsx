import React, { useEffect, useState } from "react";
import Alert from "react-bootstrap/Alert";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Form from "react-bootstrap/Form";

import { getLinkedInState, isConnected } from "./linkedin/store.js";

export default function LinkedInCard() {
  const [state, setState] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    getLinkedInState().then((s) => {
      setState(s);
      setText(s.linkedinDraft?.text || "");
    });
  }, []);

  const draft = state?.linkedinDraft;
  if (!draft) return null;

  const connected = isConnected(state);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setMessage({ variant: "success", text: "Copied. Paste it into the LinkedIn composer." });
  };

  const openComposer = async () => {
    await navigator.clipboard.writeText(text).catch(() => {});
    chrome.tabs.create({ url: "https://www.linkedin.com/feed/?shareActive=true" });
    setMessage({
      variant: "info",
      text: "Text copied. Paste it in the composer and attach the image (download it first).",
    });
  };

  const post = async () => {
    setBusy(true);
    setMessage(null);
    const result = await chrome.runtime.sendMessage({ type: "linkedin-post", text });
    setBusy(false);
    if (result?.ok) {
      setMessage({ variant: "success", text: result.url ? `Posted: ${result.url}` : "Posted." });
      getLinkedInState().then(setState);
    } else {
      setMessage({ variant: "danger", text: result?.error || "Posting failed." });
    }
  };

  const dismiss = async () => {
    await chrome.storage.local.set({ linkedinDraft: null });
    setState({ ...state, linkedinDraft: null });
  };

  const imageUrl = `data:image/png;base64,${draft.imageBase64}`;

  return (
    <Card className="mb-2 shadow-sm border-0">
      <Card.Body className="p-3">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div>
            <div className="fw-bold">LinkedIn draft</div>
            <small className="text-muted">{draft.title}</small>
          </div>
          {draft.posted && <span className="badge bg-success">posted</span>}
        </div>

        <img src={imageUrl} alt={draft.altText} className="img-fluid rounded border mb-2" />

        <Form.Control
          as="textarea"
          rows={9}
          size="sm"
          value={text}
          disabled={!!draft.posted}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="small text-muted mt-1">
          Add a line about your approach before posting; that's the part people read.
        </div>

        {!draft.posted && (
          <div className="d-flex flex-wrap gap-2 mt-2">
            {connected && (
              <Button size="sm" disabled={busy} onClick={post}>
                {busy ? "Posting…" : "Post to LinkedIn"}
              </Button>
            )}
            <Button size="sm" variant="outline-primary" onClick={openComposer}>
              Open LinkedIn
            </Button>
            <Button size="sm" variant="outline-secondary" onClick={copy}>
              Copy text
            </Button>
            <a className="btn btn-outline-secondary btn-sm" href={imageUrl} download={`leetcode-${draft.id}.png`}>
              Download image
            </a>
            <Button size="sm" variant="link" className="ms-auto text-muted" onClick={dismiss}>
              Dismiss
            </Button>
          </div>
        )}
        {draft.posted && (
          <Button size="sm" variant="link" className="p-0 mt-2" onClick={dismiss}>
            Clear
          </Button>
        )}

        {message && (
          <Alert variant={message.variant} className="py-1 px-2 mt-2 mb-0 small" style={{ wordBreak: "break-all" }}>
            {message.text}
          </Alert>
        )}
      </Card.Body>
    </Card>
  );
}
