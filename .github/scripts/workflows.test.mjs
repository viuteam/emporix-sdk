// GitHub blocks `pull_request_target` in public repositories by default since
// 2026-12-02; a workflow on it fails at startup on every PR.
// https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("../workflows/", import.meta.url));

test("no workflow triggers on pull_request_target", () => {
  const offenders = readdirSync(dir)
    .filter((f) => /\.ya?ml$/.test(f))
    .filter((f) => /^\s*pull_request_target\s*:/m.test(readFileSync(dir + f, "utf8")));
  assert.deepEqual(offenders, []);
});
