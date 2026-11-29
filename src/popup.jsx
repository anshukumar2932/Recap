import React, { useState, useEffect } from "react";
import { render } from "react-dom";
import Alert from "react-bootstrap/Alert";
import Container from "react-bootstrap/Container";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Badge from "react-bootstrap/Badge";
import Spinner from "react-bootstrap/Spinner";
import Chevron from "react-chevron";

import "bootstrap/dist/css/bootstrap.min.css";

import { fetchCodeforcesStreak } from "./codeforces";
import GitHubCard from "./GitHubCard";
import LinkedInCard from "./LinkedInCard";
import {
  fetchLeetCodeSnapshot,
  getSnapshot,
  isSnapshotCurrent,
} from "./leetcode";

const CF_CACHE_MS = 6 * 60 * 60 * 1000; // show cached Codeforces data up to 6h old while refreshing

function ExternalLink({ href, className, children }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  );
}

function QuestionDifficulty({ difficulty }) {
  const bg =
    { Easy: "success", Medium: "warning", Hard: "danger" }[difficulty] ||
    "secondary";

  return (
    <Badge bg={bg} className="ms-2">
      {difficulty}
    </Badge>
  );
}

function TopicTags({ topicTags }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mt-2">
      <div
        className="small"
        onClick={() => setExpanded(!expanded)}
        style={{ cursor: "pointer" }}
      >
        <Chevron direction={expanded ? "down" : "right"} /> Topic tags
      </div>

      {expanded && (
        <div className="mt-1 d-flex flex-wrap gap-1">
          {topicTags.map((topic) => (
            <Badge key={topic} bg="light" text="dark" className="border">
              {topic}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

// One reusable card shell for every platform
function PlatformCard({ title, subtitle, badge, children }) {
  return (
    <Card className="mb-2 shadow-sm border-0">
      <Card.Body className="p-3">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div>
            <div className="fw-bold">{title}</div>
            <small className="text-muted">{subtitle}</small>
          </div>
          {badge}
        </div>
        {children}
      </Card.Body>
    </Card>
  );
}

function Checking({ text }) {
  return (
    <div className="text-muted small">
      <Spinner animation="border" size="sm" className="me-2" />
      {text}
    </div>
  );
}

function Popup() {
  const [status, setStatus] = useState("Loading");
  const [problem, setProblem] = useState("");
  const [problemDifficulty, setProblemDifficulty] = useState("");
  const [topicTags, setTopicTags] = useState([]);
  const [problemLink, setProblemLink] = useState("");
  // null while loading, "" when signed out, username when signed in
  const [userName, setUserName] = useState(null);
  const [profileLink, setProfileLink] = useState("");
  const [streak, setStreak] = useState(null);

  // Codeforces: cfHandle is null while settings load, "" when not
  // configured OR when the feature toggle is off
  const [cfHandle, setCfHandle] = useState(null);
  const [cfStreak, setCfStreak] = useState(null);
  const [cfError, setCfError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const applySnapshot = (snap) => {
      const c = snap.challenge;
      setStatus(c.userStatus);
      setProblem(c.title);
      setProblemLink("https://leetcode.com" + c.link);
      setProblemDifficulty(c.difficulty);
      setTopicTags(c.topicTags);
      setUserName(snap.userName);
      setProfileLink(snap.userName ? "https://leetcode.com/" + snap.userName : "");
      setStreak(snap.streak);
    };

    // ----- LeetCode: show the prefetched snapshot instantly, then refresh -----
    (async () => {
      const cached = await getSnapshot();
      const hasCurrentCache = isSnapshotCurrent(cached);
      if (hasCurrentCache && !cancelled) applySnapshot(cached);

      try {
        const fresh = await fetchLeetCodeSnapshot();
        if (!cancelled) applySnapshot(fresh);
      } catch (error) {
        console.error("LeetCode refresh failed:", error);
        if (!hasCurrentCache && !cancelled) setStatus("Error");
      }
    })();

    // ----- Codeforces: same idea -----
    chrome.storage.local.get(
      { codeforcesEnabled: false, codeforcesHandle: "", codeforcesSnapshot: null },
      ({ codeforcesEnabled, codeforcesHandle, codeforcesSnapshot }) => {
        if (cancelled) return;
        setCfHandle(codeforcesEnabled ? codeforcesHandle : "");

        if (!codeforcesEnabled || !codeforcesHandle) {
          return;
        }

        const hasCache =
          codeforcesSnapshot &&
          codeforcesSnapshot.handle === codeforcesHandle &&
          Date.now() - codeforcesSnapshot.fetchedAt < CF_CACHE_MS;
        if (hasCache) setCfStreak(codeforcesSnapshot.data);

        fetchCodeforcesStreak(codeforcesHandle)
          .then((data) => {
            if (cancelled) return;
            setCfStreak(data);
            chrome.storage.local.set({
              codeforcesSnapshot: { handle: codeforcesHandle, data, fetchedAt: Date.now() },
            });
          })
          .catch((error) => {
            console.error("Codeforces request failed:", error);
            if (!hasCache && !cancelled) setCfError(true);
          });
      }
    );

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Container fluid className="px-3 py-3">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div className="d-flex align-items-center">
          <img
            src="/Recap.png"
            width="32"
            height="32"
            alt="Recap logo"
            className="me-2"
          />
          <div className="fw-bold fs-5">Recap</div>
        </div>
        <Button
          variant="outline-secondary"
          size="sm"
          onClick={() => chrome.runtime.openOptionsPage()}
        >
          ⚙ Settings
        </Button>
      </div>

      {/* LeetCode */}
      <PlatformCard
        title="LeetCode"
        subtitle={
          userName ? (
            <>
              Signed in as{" "}
              <ExternalLink href={profileLink} className="text-decoration-none">
                {userName}
              </ExternalLink>
            </>
          ) : (
            "Daily Challenge"
          )
        }
        badge={
          streak !== null && (
            <Badge bg="warning" text="dark" className="fs-6">
              🔥 {streak} day{streak === 1 ? "" : "s"}
            </Badge>
          )
        }
      >
        {userName === "" && (
          <Alert variant="warning" className="py-2 mb-2 small">
            Not signed in.{" "}
            <ExternalLink href="https://leetcode.com/accounts/login/">
              Sign in here
            </ExternalLink>
          </Alert>
        )}

        {status === "Loading" && (
          <Checking text="Checking today's challenge..." />
        )}

        {status === "NotStart" && (
          <Alert variant="danger" className="mb-0 py-2">
            <div className="fw-bold small mb-1">
              Today's challenge isn't done yet.
            </div>
            <ExternalLink
              href={problemLink}
              className="fw-bold text-decoration-none"
            >
              {problem}
            </ExternalLink>
            <QuestionDifficulty difficulty={problemDifficulty} />
            <TopicTags topicTags={topicTags} />
          </Alert>
        )}

        {status === "Finish" && (
          <Alert variant="success" className="mb-0 py-2">
            <div className="fw-bold small">✓ Challenge completed!</div>
            <small>Come back tomorrow for the next one.</small>
          </Alert>
        )}

        {status === "Error" && (
          <Alert variant="danger" className="mb-0 py-2">
            <div className="fw-bold small">Something went wrong.</div>
            <small>Couldn't fetch today's challenge status.</small>
          </Alert>
        )}
      </PlatformCard>

      {/* Codeforces */}
      <PlatformCard
        title="Codeforces"
        subtitle={
          cfHandle ? (
            <ExternalLink
              href={`https://codeforces.com/profile/${cfHandle}`}
              className="text-decoration-none"
            >
              {cfHandle}
            </ExternalLink>
          ) : (
            "Daily solving streak"
          )
        }
        badge={
          cfStreak && (
            <Badge
              bg={cfStreak.solvedToday ? "success" : "secondary"}
              className="fs-6"
            >
              {cfStreak.solvedToday ? "🔥" : "⏳"} {cfStreak.streak} day
              {cfStreak.streak === 1 ? "" : "s"}
            </Badge>
          )
        }
      >
        {cfHandle === "" && (
          <div className="text-muted small">
            Add your handle in{" "}
            <button
              type="button"
              className="btn btn-link btn-sm p-0 align-baseline"
              onClick={() => chrome.runtime.openOptionsPage()}
            >
              Settings
            </button>{" "}
            to track your streak.
          </div>
        )}

        {cfHandle && !cfStreak && !cfError && (
          <Checking text="Checking submissions..." />
        )}

        {cfStreak && (
          <Alert
            variant={cfStreak.solvedToday ? "success" : "warning"}
            className="mb-0 py-2"
          >
            <div className="fw-bold small">
              {cfStreak.solvedToday
                ? "✓ Solved something today!"
                : "⏳ No accepted submission today."}
            </div>
            <small>
              {cfStreak.solvedToday
                ? "Keep the streak going tomorrow."
                : "Solve one problem to keep your streak alive."}
            </small>
          </Alert>
        )}

        {cfError && (
          <Alert variant="danger" className="mb-0 py-2">
            <div className="fw-bold small">Codeforces unavailable.</div>
            <small>Check the handle in Settings, or try again later.</small>
          </Alert>
        )}
      </PlatformCard>

      {/* GitHub */}
      <GitHubCard />

      {/* LinkedIn draft */}
      <LinkedInCard />
    </Container>
  );
}

render(<Popup />, document.getElementById("react-target"));
