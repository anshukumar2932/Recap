import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { LINKEDIN_AUTH_WORKER_URL } from "../src/linkedin/config.js";

const manifest = JSON.parse(readFileSync(new URL("../public/manifest.json", import.meta.url), "utf8"));

// Chrome match-pattern, simplified to what this manifest uses: https://host/path*
const matches = (pattern, url) =>
  new RegExp("^" + pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$").test(url);
const covered = (url) => manifest.host_permissions.some((p) => matches(p, url));

test("manifest: only the permissions Recap really uses", () => {
  assert.deepEqual(
    [...manifest.permissions].sort(),
    ["activeTab", "alarms", "clipboardWrite", "cookies", "notifications", "storage", "webNavigation", "webRequest"]
  );
});

test("manifest: no broad host access", () => {
  for (const pattern of manifest.host_permissions) {
    assert.ok(pattern.startsWith("https://"), `${pattern} must be https`);
    assert.ok(!pattern.includes("<all_urls>") && !pattern.includes("*://"), `${pattern} is too broad`);
    assert.ok(!/^https:\/\/\*\./.test(pattern), `${pattern}: no wildcard subdomains`);
  }
  // Pages where the user is logged in: the extension must not be able to address them.
  for (const url of [
    "https://github.com/",
    "https://github.com/settings/tokens",
    "https://www.linkedin.com/",
    "https://www.linkedin.com/feed/",
    "https://example.workers.dev/",
    "https://codeforces.com/settings/general",
  ]) {
    assert.ok(!covered(url), `${url} must NOT be covered by host_permissions`);
  }
});

test("manifest: every endpoint the extension calls is still covered", () => {
  for (const url of [
    "https://leetcode.com/graphql",
    "https://codeforces.com/api/user.status?handle=x&from=1&count=1000",
    "https://github.com/login/device/code",
    "https://github.com/login/oauth/access_token",
    "https://api.github.com/graphql",
    "https://api.github.com/repos/me/repo/contents/a%2Fb",
    "https://api.linkedin.com/v2/userinfo",
    "https://api.linkedin.com/rest/posts",
    "https://www.linkedin.com/dms-uploads/sp/abc/uploaded-image/0?x=1",
    `${LINKEDIN_AUTH_WORKER_URL}/redeem`,
  ]) {
    assert.ok(covered(url), `${url} must be covered by host_permissions`);
  }
});

test("manifest: the LinkedIn worker host matches src/linkedin/config.js", () => {
  assert.ok(manifest.host_permissions.includes(`${new URL(LINKEDIN_AUTH_WORKER_URL).origin}/*`));
});
