import test from "node:test";
import assert from "node:assert/strict";

import { signInWithBrowser } from "../src/github/auth.js";
import { handleRequest } from "../worker/github-oauth-worker.js";

const EXT = "njdiohbghoielbofajcdfcpebjhfbbbl";
const env = { GITHUB_CLIENT_ID: "cid", GITHUB_CLIENT_SECRET: "shh", EXTENSION_ID: EXT };
const ORIGIN = `chrome-extension://${EXT}`;
const REDIRECT = `https://${EXT}.chromiumapp.org/`;

const post = (body, headers = { Origin: ORIGIN }) =>
  new Request("https://worker.example/", { method: "POST", headers, body: JSON.stringify(body) });

// ---------- worker ----------

test("worker: exchanges the code using the secret and returns only the token", async () => {
  let sent;
  const fakeGitHub = async (url, options) => {
    sent = { url, body: JSON.parse(options.body) };
    return new Response(JSON.stringify({ access_token: "gho_abc", scope: "repo", token_type: "bearer" }));
  };
  const res = await handleRequest(post({ code: "c1", redirect_uri: REDIRECT }), env, fakeGitHub);

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { access_token: "gho_abc", scope: "repo" });
  assert.equal(sent.url, "https://github.com/login/oauth/access_token");
  assert.deepEqual(sent.body, { client_id: "cid", client_secret: "shh", code: "c1", redirect_uri: REDIRECT });
});

test("worker: refuses other origins, other redirect URIs, bad bodies and non-POST", async () => {
  const never = async () => assert.fail("must not reach GitHub");

  assert.equal((await handleRequest(post({ code: "c", redirect_uri: REDIRECT }, { Origin: "https://evil.example" }), env, never)).status, 403);
  assert.equal((await handleRequest(post({ code: "c", redirect_uri: REDIRECT }, {}), env, never)).status, 403);
  assert.equal((await handleRequest(post({ code: "c", redirect_uri: "https://evil.example/" }), env, never)).status, 400);
  assert.equal((await handleRequest(post({ redirect_uri: REDIRECT }), env, never)).status, 400);
  assert.equal((await handleRequest(new Request("https://w/", { method: "GET" }), env, never)).status, 405);
  assert.equal((await handleRequest(post({ code: "c", redirect_uri: REDIRECT }), { ...env, GITHUB_CLIENT_SECRET: "" }, never)).status, 500);
});

test("worker: passes GitHub's error through without a token", async () => {
  const bad = async () => new Response(JSON.stringify({ error: "bad_verification_code", error_description: "expired" }));
  const res = await handleRequest(post({ code: "c", redirect_uri: REDIRECT }), env, bad);
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { error: "bad_verification_code", error_description: "expired" });
});

// ---------- extension side ----------

function chromeFake(redirectFor) {
  globalThis.chrome = {
    identity: {
      getRedirectURL: () => REDIRECT,
      launchWebAuthFlow: async ({ url }) => redirectFor(new URL(url).searchParams),
    },
  };
}

test("signInWithBrowser: authorize URL, state check, token from the worker", async () => {
  chromeFake((p) => {
    assert.equal(p.get("client_id"), "Ov23lilbF6EJEX45q9Dp");
    assert.equal(p.get("redirect_uri"), REDIRECT);
    assert.equal(p.get("scope"), "repo");
    return `${REDIRECT}?code=thecode&state=${p.get("state")}`;
  });
  let call;
  globalThis.fetch = async (url, options) => {
    call = { url, body: JSON.parse(options.body) };
    return new Response(JSON.stringify({ access_token: "gho_xyz" }));
  };

  const token = await signInWithBrowser({ workerUrl: "https://worker.example/" });
  assert.equal(token, "gho_xyz");
  assert.deepEqual(call, { url: "https://worker.example/", body: { code: "thecode", redirect_uri: REDIRECT } });
});

test("signInWithBrowser: rejects a wrong state, GitHub errors and worker failures", async () => {
  chromeFake(() => `${REDIRECT}?code=x&state=WRONG`);
  await assert.rejects(signInWithBrowser({ workerUrl: "https://w/" }), /state mismatch/);

  chromeFake(() => `${REDIRECT}?error=access_denied&error_description=You%20said%20no`);
  await assert.rejects(signInWithBrowser({ workerUrl: "https://w/" }), /You said no/);

  chromeFake((p) => `${REDIRECT}?code=x&state=${p.get("state")}`);
  globalThis.fetch = async () => new Response(JSON.stringify({ error: "forbidden_origin" }), { status: 403 });
  await assert.rejects(signInWithBrowser({ workerUrl: "https://w/" }), /forbidden_origin/);
});
