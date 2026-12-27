import test from "node:test";
import assert from "node:assert/strict";
import { GitHubService, allowed } from "../src/github.js";
import { validate } from "../src/schema.js";
import fs from "node:fs";
const sample = JSON.parse(fs.readFileSync("public/demo/index.json"));
test("content integrity", () => {
  assert.equal(validate(sample).lectures.length, 12);
  assert.throws(() => validate({ ...sample, categories: [] }));
  assert.throws(() =>
    validate({
      ...sample,
      questions: [{ ...sample.questions[0], correct: "99" }],
    }),
  );
});
test("restricted paths", () => {
  for (const p of [
    ".github/workflows/deploy.yml",
    "public/content/lectures/x/../../index.js",
    "public/data/../settings.json",
    "public/data/notallowed.json",
  ])
    assert.equal(allowed(p), false);
  assert.ok(allowed("public/content/lectures/abc-1/attachments/file-1.pdf"));
});
function service() {
  const gh = new GitHubService();
  gh.sha = "parent";
  gh.tree = "root";
  gh.branch = "main";
  return gh;
}
test("one tree, one commit, fast-forward only", async () => {
  const gh = service(),
    calls = [];
  gh.head = async () => "parent";
  gh.api = async (p, m, b) => {
    calls.push([p, m, b]);
    return { sha: "new" };
  };
  await gh.publish(
    {
      "public/data/lectures.json": [],
      "public/content/lectures/test/file.pdf": new Blob(["abc"]),
    },
    () => {},
    new AbortController().signal,
  );
  assert.deepEqual(
    calls.map((x) => x[0]),
    [
      "git/blobs",
      "git/blobs",
      "git/trees",
      "git/commits",
      "git/refs/heads/main",
    ],
  );
  assert.equal(calls[1][2].content, "YWJj");
  assert.deepEqual(calls[3][2].parents, ["parent"]);
  assert.equal(calls[4][2].force, false);
});
test("race at second check prevents ref update", async () => {
  const gh = service();
  let n = 0,
    patch = false;
  gh.head = async () => (n++ ? "changed" : "parent");
  gh.api = async (p, m) => {
    if (m === "PATCH") patch = true;
    return { sha: "new" };
  };
  await assert.rejects(
    gh.publish(
      { "public/data/lectures.json": [] },
      () => {},
      new AbortController().signal,
    ),
    /تعارض/,
  );
  assert.equal(patch, false);
});
test("401 clears credential, no redirect", async () => {
  const original = globalThis.fetch,
    gh = new GitHubService();
  try {
    globalThis.fetch = async (url, opts) => {
      assert.equal(url, "https://api.github.com/repos/owner/site");
      assert.equal(opts.redirect, "error");
      assert.equal(opts.cache, "no-store");
      return new Response("", { status: 401 });
    };
    await assert.rejects(
      gh.connect("owner", "site", "main", "test-only"),
      /401/,
    );
    await assert.rejects(gh.head(), /الجلسة/);
    assert.ok(!JSON.stringify(gh).includes("test-only"));
  } finally {
    globalThis.fetch = original;
  }
});
test("review mode creates a distinct ref without changing main", async () => {
  const gh = service(),
    calls = [];
  gh.head = async () => "parent";
  gh.api = async (p, m, b) => {
    calls.push([p, m, b]);
    return { sha: "1234567890abcdef" };
  };
  await gh.publish(
    { "public/data/lectures.json": [] },
    () => {},
    new AbortController().signal,
    true,
  );
  assert.equal(calls.at(-1)[2].ref, "refs/heads/surgora-1234567890ab");
  assert.equal(gh.sha, "parent");
  assert.equal(
    calls.some((c) => c[1] === "PATCH"),
    false,
  );
});
import { matches, latest, residents } from "../src/catalog.js";
test("Arabic search and resident deduplication", () => {
  const names = residents(["  أمل  علي ", "امل علي", " ليلى "]);
  assert.equal(names.length, 2);
  const lec = {
    titleEn: "LUQ Pain",
    titleAr: "ألم البطن",
    residents: names,
    supervisor: "Hidden",
  };
  assert.ok(
    matches(lec, "امل") && matches(lec, "luq") && matches(lec, "البطن"),
  );
  assert.equal(matches(lec, "Hidden"), false);
});
test("presentation order precedes undated entries", () => {
  const dates = ["", "2026-02-09", "2026-10-01"]
    .map((presented) => ({ presented }))
    .sort(latest);
  assert.deepEqual(
    dates.map((x) => x.presented),
    ["2026-10-01", "2026-02-09", ""],
  );
});
