import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { buildStatus } from "../after/build-status.ts";
import { checkDates, checkInstructionSize, checkPermissions, checkSetup } from "./check.ts";

const BEFORE = join(import.meta.dirname, "../before");
const AFTER = join(import.meta.dirname, "../after");
const SCRIPT = join(import.meta.dirname, "check.ts");

const SERUM = "projects/fern-serum-launch.md";
const SETTINGS = ".claude/settings.json";

// Tests change a temporary copy, never the example itself.
function copySetup(t: TestContext, source = BEFORE): string {
  const root = mkdtempSync(join(tmpdir(), "setup-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  cpSync(source, root, { recursive: true });
  return root;
}

function replace(root: string, file: string, from: string, to: string): void {
  const text = readFileSync(join(root, file), "utf8");
  assert.ok(text.includes(from), `${file} does not contain "${from}"`);
  writeFileSync(join(root, file), text.replace(from, to));
}

function fixDates(root: string): void {
  replace(root, "STATUS.md", "2026-11-25", "2026-12-02");
  replace(root, "STATUS.md", "2026-12-04", "2026-11-27");
}

function setPermissions(root: string, permissions: object): void {
  writeFileSync(join(root, SETTINGS), JSON.stringify({ permissions }, null, 2));
}

function setInstructionLines(root: string, count: number): void {
  writeFileSync(join(root, "CLAUDE.md"), "line\n".repeat(count));
}

function run(...args: string[]) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
}

test("before/ has exactly the expected problems", () => {
  const places = checkSetup(BEFORE).map(({ problem, file, line }) => `${problem} ${file}:${line}`);
  assert.deepEqual(places, [
    "1 STATUS.md:9",
    "1 STATUS.md:8",
    "3 .claude/settings.json:11",
    "4 CLAUDE.md:1",
  ]);
});

test("a date finding shows both dates and both places", () => {
  assert.equal(
    checkDates(BEFORE)[0].message,
    "due date is 2026-12-04, but projects/fern-serum-launch.md:5 says 2026-11-27",
  );
});

test("a fixed copy is clean", (t) => {
  const root = copySetup(t);
  fixDates(root);
  setPermissions(root, { ask: ["mcp__mail__send_message"] });
  setInstructionLines(root, 60);
  assert.deepEqual(checkSetup(root), []);
});

test("dates: a project file without a due date is reported", (t) => {
  const root = copySetup(t);
  fixDates(root);
  replace(root, SERUM, "due: 2026-11-27\n", "");
  assert.deepEqual(checkDates(root).map((f) => f.message), ["the project file has no due date"]);
});

test("dates: an active project must be on the status page, a finished one may leave it", (t) => {
  const root = copySetup(t);
  fixDates(root);
  const status = readFileSync(join(root, "STATUS.md"), "utf8").split("\n");
  writeFileSync(join(root, "STATUS.md"), status.filter((line) => !line.includes(SERUM)).join("\n"));
  assert.deepEqual(checkDates(root).map((f) => f.message), ["the project is missing from STATUS.md"]);

  replace(root, SERUM, "stage: editing", "stage: done");
  assert.deepEqual(checkDates(root), []);
});

test("dates: a status row without a project file is reported", (t) => {
  const root = copySetup(t);
  fixDates(root);
  rmSync(join(root, SERUM));
  assert.deepEqual(checkDates(root).map((f) => f.message), [`${SERUM} does not exist`]);
});

test("permissions: ask and deny win over allow", (t) => {
  const root = copySetup(t);
  const allow = ["mcp__mail__send_message"];
  setPermissions(root, { allow, ask: allow });
  assert.deepEqual(checkPermissions(root), []);
  setPermissions(root, { allow, deny: allow });
  assert.deepEqual(checkPermissions(root), []);
});

test("permissions: a rule for the whole mail server also allows sending", (t) => {
  const root = copySetup(t);
  for (const rule of ["mcp__mail", "mcp__mail__*"]) {
    setPermissions(root, { allow: [rule] });
    assert.equal(checkPermissions(root).length, 1, rule);
  }
  setPermissions(root, { allow: ["mcp__mail__create_draft", "mcp__mailing"] });
  assert.deepEqual(checkPermissions(root), []);
});

test("instruction size: 200 lines pass, 201 do not", (t) => {
  const root = copySetup(t);
  setInstructionLines(root, 200);
  assert.deepEqual(checkInstructionSize(root), []);
  setInstructionLines(root, 201);
  assert.equal(checkInstructionSize(root).length, 1);
});

test("exit codes: 1 for problems, 0 for a clean setup, 2 when it cannot check", (t) => {
  assert.equal(run(BEFORE).status, 1);

  const root = copySetup(t);
  fixDates(root);
  setPermissions(root, {});
  setInstructionLines(root, 60);
  assert.equal(run(root).status, 0);

  assert.equal(run().status, 2);
  assert.equal(run(join(root, "missing")).status, 2);
  replace(root, "STATUS.md", "| Due |", "| Deadline |");
  assert.equal(run(root).status, 2);
});

test("the script also runs when the folder is opened through a link", (t) => {
  const folder = mkdtempSync(join(tmpdir(), "link-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const link = join(folder, "repo");
  symlinkSync(join(import.meta.dirname, ".."), link);

  const result = spawnSync(process.execPath, [join(link, "check/check.ts"), BEFORE], { encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /4 findings/);
});

test("after/ is clean", () => {
  assert.deepEqual(checkSetup(AFTER), []);
});

test("after/: STATUS.md is exactly what the build script writes", () => {
  assert.equal(readFileSync(join(AFTER, "STATUS.md"), "utf8"), buildStatus(AFTER));
});

test("after/: a new date in the project file reaches the status page after a build", (t) => {
  const root = copySetup(t, AFTER);
  replace(root, SERUM, "due: 2026-11-27", "due: 2026-11-24");
  assert.equal(checkDates(root).length, 1);

  const build = spawnSync(process.execPath, [join(root, "build-status.ts")], { encoding: "utf8" });
  assert.equal(build.status, 0, build.stderr);
  assert.deepEqual(checkDates(root), []);
});

test("after/: finished projects leave the status page", (t) => {
  const root = copySetup(t, AFTER);
  replace(root, SERUM, "stage: editing", "stage: done");
  assert.ok(!buildStatus(root).includes(SERUM));
});

test("after/: an incomplete project file stops the build and keeps the old page", (t) => {
  const root = copySetup(t, AFTER);
  const page = readFileSync(join(root, "STATUS.md"), "utf8");
  replace(root, SERUM, "due: 2026-11-27", "due: next Friday");

  const build = spawnSync(process.execPath, [join(root, "build-status.ts")], { encoding: "utf8" });
  assert.equal(build.status, 1);
  assert.match(build.stderr, /fern-serum-launch\.md: "next Friday" is not a date/);
  assert.equal(readFileSync(join(root, "STATUS.md"), "utf8"), page);
});
