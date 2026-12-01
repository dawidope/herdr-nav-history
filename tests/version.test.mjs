import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("the version in main.js is the newest one in CHANGELOG.md", () => {
  const code = read("../mods/nav-history/main.js").match(/export const VERSION = "([^"]+)"/)?.[1];
  const log = read("../CHANGELOG.md").match(/^## \[([^\]]+)\] - \d{4}-\d{2}-\d{2}$/m)?.[1];
  assert.ok(code, "main.js has no VERSION");
  assert.ok(log, "CHANGELOG.md has no ## [x.y.z] - YYYY-MM-DD heading");
  assert.match(code, /^\d+\.\d+\.\d+$/);
  assert.equal(code, log);
});

test("the mod folder carries its license", () => {
  assert.equal(read("../mods/nav-history/LICENSE"), read("../LICENSE"));
});
