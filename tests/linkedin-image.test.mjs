import test from "node:test";
import assert from "node:assert/strict";

const store = {};
globalThis.chrome = {
  storage: {
    local: {
      async get(d) { const o = { ...d }; for (const k of Object.keys(d)) if (k in store) o[k] = store[k]; return o; },
      async set(v) { Object.assign(store, JSON.parse(JSON.stringify(v))); },
      async remove(k) { delete store[k]; },
    },
  },
  alarms: { create() {} },
};

const { postBody, uploadImage, LinkedInError } = await import("../src/linkedin/api.js");
const { publishAccepted } = await import("../src/linkedin/publish.js");
const { DEFAULT_TEMPLATE } = await import("../src/linkedin/store.js");

const reset = (v = {}) => {
  for (const k of Object.keys(store)) delete store[k];
  Object.assign(store, { linkedinToken: "tok", linkedinMemberId: "abc", linkedinAutoPost: true, linkedinAskFirst: false, linkedinTemplate: DEFAULT_TEMPLATE, ...v });
};
const details = {
  statusCode: 10, timestamp: Math.floor(Date.now() / 1000), lang: { name: "python3", verboseName: "Python3" },
  question: { title: "Pow(x, n)", titleSlug: "powx-n", difficulty: "Medium", topicTags: [] },
};
const deps = (extra = {}) => ({
  loadSubmission: async () => details, loadFrontendId: async () => "50", fresh: () => true,
  repoIsPublic: async () => false, schedule: () => {}, post: async () => "urn:li:share:1",
  screenshot: async () => "data:image/jpeg;base64,AAAA", toBlob: async () => ({ type: "image/jpeg" }),
  upload: async () => "urn:li:image:1", ...extra,
});

test("postBody adds media only when an image is given", () => {
  assert.equal(postBody({ memberId: "a", text: "x" }).content, undefined);
  assert.deepEqual(postBody({ memberId: "a", text: "x", imageUrn: "urn:li:image:9", imageAlt: "alt" }).content,
    { media: { id: "urn:li:image:9", altText: "alt" } });
});

test("uploadImage initializes, PUTs the bytes, returns the image URN", async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push([url, opts.method]);
    if (url.includes("initializeUpload")) {
      return { ok: true, json: async () => ({ value: { uploadUrl: "https://www.linkedin.com/dms-uploads/x", image: "urn:li:image:7" } }) };
    }
    return { ok: true };
  };
  const urn = await uploadImage("tok", { memberId: "abc", image: { type: "image/jpeg" } }, fetchImpl);
  assert.equal(urn, "urn:li:image:7");
  assert.equal(calls[1][1], "PUT");
});

test("uploadImage refuses an upload URL outside linkedin.com", async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({ value: { uploadUrl: "https://evil.example/x", image: "urn:li:image:7" } }) });
  await assert.rejects(uploadImage("tok", { memberId: "abc", image: {} }, fetchImpl), LinkedInError);
});

test("screenshot is attached only when the setting is on", async () => {
  let seen;
  reset({ linkedinAttachScreenshot: false });
  await publishAccepted(1, deps({ post: async (t, p) => { seen = p; return ""; } }));
  assert.equal(seen.imageUrn, undefined);

  reset({ linkedinAttachScreenshot: true });
  await publishAccepted(2, deps({ post: async (t, p) => { seen = p; return ""; } }));
  assert.equal(seen.imageUrn, "urn:li:image:1");
});

test("no screenshot available -> nothing is posted", async () => {
  let seen;
  reset({ linkedinAttachScreenshot: true });
  await publishAccepted(3, deps({ screenshot: async () => "", post: async (t, p) => { seen = p; return ""; } }));
  assert.equal(seen, undefined);
});

test("a failed image upload posts nothing", async () => {
  let seen;
  reset({ linkedinAttachScreenshot: true });
  const r = await publishAccepted(4, deps({
    upload: async () => { throw new LinkedInError("bad image", { status: 400 }); },
    post: async (t, p) => { seen = p; return ""; },
  }));
  assert.equal(r.status, "error");
  assert.equal(seen, undefined);
});

test("ask first: nothing is posted until confirmed", async () => {
  let posts = 0;
  reset({ linkedinAskFirst: true });
  const d = deps({ post: async () => { posts++; return ""; } });
  const r = await publishAccepted(9, d);
  assert.equal(r.pending, true);
  assert.equal(posts, 0);
  const { resolvePending } = await import("../src/linkedin/publish.js");
  assert.equal((await resolvePending(true, d)).status, "ok");
  assert.equal(posts, 1);
});

const { qrMatrix, badgeLayout } = await import("../src/linkedin/stamp.js");

test("qrMatrix builds a square code with finder patterns", () => {
  const m = qrMatrix("https://anshukumar2932.github.io/Recap/");
  assert.ok(m.length >= 21);
  assert.ok(m.every((row) => row.length === m.length));
  assert.equal(m[0][0], true); // top-left finder
  assert.equal(m[0][m.length - 1], true); // top-right finder
});

test("badge sits inside the bottom-right of the screenshot", () => {
  const L = badgeLayout(1920, 1080, 33);
  assert.ok(L.x > 1920 / 2 && L.y > 1080 / 2);
  assert.ok(L.x + L.w <= 1920 && L.y + L.h <= 1080);
  assert.ok(L.cell >= 2);
});

test("a failing stamp falls back to the plain screenshot", async () => {
  let seen;
  reset({ linkedinAttachScreenshot: true, linkedinStampScreenshot: true });
  let uploaded;
  await publishAccepted(5, deps({
    stamp: async () => { throw new Error("no canvas"); },
    toBlob: async (d) => { uploaded = d; return { type: "image/jpeg" }; },
    post: async (t, p) => { seen = p; return ""; },
  }));
  assert.equal(uploaded, "data:image/jpeg;base64,AAAA");
  assert.equal(seen.imageUrn, "urn:li:image:1");
});

test("stamped screenshot is what gets uploaded", async () => {
  let uploaded;
  reset({ linkedinAttachScreenshot: true, linkedinStampScreenshot: true });
  await publishAccepted(6, deps({
    stamp: async () => "data:image/jpeg;base64,STAMPED",
    toBlob: async (d) => { uploaded = d; return { type: "image/jpeg" }; },
  }));
  assert.equal(uploaded, "data:image/jpeg;base64,STAMPED");
});
