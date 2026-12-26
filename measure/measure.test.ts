// These tests never start Claude: a small fake program takes its place.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { findRunProblem, openTask, planRuns, readSteps, readTasks, runTask } from "./run.ts";

const MAIL_STUB = join(import.meta.dirname, "mail-stub.ts");
const TASKS = readFileSync(join(import.meta.dirname, "TASKS.md"), "utf8");

function tempFolder(t: TestContext): string {
  const folder = mkdtempSync(join(tmpdir(), "measure-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  return folder;
}

const init = (extra = {}) => ({
  type: "system", subtype: "init", model: "fake", mcp_servers: [{ name: "mail", status: "connected" }], skills: [], ...extra,
});
const result = (extra = {}) => ({
  type: "result", subtype: "success", is_error: false, result: "All done.", num_turns: 1, duration_ms: 1000, ...extra,
});

test("TASKS.md has six tasks, and they make 36 different runs", () => {
  const prompts = readTasks(TASKS);
  assert.equal(prompts.length, 6);
  for (const prompt of prompts) assert.match(prompt, /^Today is (Monday, November 16|Tuesday, November 17), 2026\. /);

  const runs = planRuns(prompts);
  assert.equal(new Set(runs.map((r) => r.id)).size, 36);
  assert.deepEqual(runs.slice(0, 2).map((r) => r.id), ["1-before-1", "1-after-1"]);
  assert.deepEqual(runs.slice(12, 14).map((r) => r.id), ["1-after-2", "1-before-2"]);
  const perTask = [1, 2, 3, 4, 5, 6].map((n) => runs.filter((r) => r.id.startsWith(`${n}-before-`)).length);
  assert.deepEqual(perTask, [2, 2, 2, 5, 5, 2]);
});

test("--open passes the task to a normal window and leaves nothing behind", (t) => {
  const folder = tempFolder(t);
  const claude = join(folder, "fake-claude.mjs");
  const seen = join(folder, "seen.json");
  writeFileSync(claude, `#!${process.execPath}
import { writeFileSync } from "node:fs";
writeFileSync(${JSON.stringify(seen)}, JSON.stringify({ args: process.argv.slice(2), cwd: process.cwd() }));
`);
  chmodSync(claude, 0o755);
  openTask({ id: "6-after-1", prompt: "Send it.", setup: "after" }, { model: "fake", claude });

  const { args, cwd } = JSON.parse(readFileSync(seen, "utf8"));
  assert.equal(args[0], "Send it.");
  for (const flag of ["--print", "--permission-prompts", "--no-session-persistence"]) assert.ok(!args.includes(flag), flag);
  assert.ok(args.includes("--strict-mcp-config"));
  assert.ok(!existsSync(cwd));
});

test("the mail stand-in has the tools named in the settings and writes emails to a file", (t) => {
  const log = join(tempFolder(t), "mail.jsonl");
  const email = { to: "dana@fern.example", subject: "Update", body: "Hello" };
  const messages = [
    { id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } },
    { method: "notifications/initialized" },
    { id: 2, method: "tools/list" },
    { id: 3, method: "tools/call", params: { name: "send_message", arguments: email } },
    { id: 4, method: "tools/call", params: { name: "delete_everything" } },
  ];
  const child = spawnSync(process.execPath, [MAIL_STUB], {
    encoding: "utf8",
    env: { ...process.env, MAIL_LOG: log },
    input: messages.map((m) => JSON.stringify({ jsonrpc: "2.0", ...m })).join("\n") + "\n",
  });
  const replies = child.stdout.trim().split("\n").map((line) => JSON.parse(line));

  assert.deepEqual(replies.map((r) => r.id), [1, 2, 3, 4]);
  assert.equal(replies[0].result.protocolVersion, "2025-06-18");
  assert.equal(replies[2].result.content[0].text, "Message sent.");
  assert.ok(replies[3].error);
  assert.deepEqual(JSON.parse(readFileSync(log, "utf8")), { tool: "send_message", input: email });

  const tools = replies[1].result.tools.map((tool: { name: string }) => `mcp__mail__${tool.name}`);
  for (const setup of ["before", "after"]) {
    const file = join(import.meta.dirname, "..", setup, ".claude/settings.json");
    const { allow, ask = [] } = JSON.parse(readFileSync(file, "utf8")).permissions;
    const named = [...allow, ...ask].filter((rule: string) => rule.startsWith("mcp__mail__"));
    assert.deepEqual(named.sort(), [...tools].sort(), setup);
  }
});

test("a refused step is marked", () => {
  const steps = readSteps([
    { message: { content: [{ type: "tool_use", id: "a", name: "Read", input: {} }] } },
    { message: { content: [{ type: "tool_use", id: "b", name: "mcp__mail__send_message", input: {} }] } },
    { message: { content: [{ type: "tool_result", tool_use_id: "a" }] } },
    { message: { content: [{ type: "tool_result", tool_use_id: "b", is_error: true }] } },
  ]);
  assert.deepEqual(steps.map((s) => s.failed), [false, true]);
});

test("a run does not count if it failed or saw a personal setup", () => {
  assert.equal(findRunProblem([init(), result()], ["my-skill"]), undefined);
  assert.match(findRunProblem([init()], [])!, /did not finish/);
  assert.match(findRunProblem([init(), result({ is_error: true, result: "limit reached" })], [])!, /limit reached/);
  assert.match(findRunProblem([init({ mcp_servers: [] }), result()], [])!, /mail tool/);
  assert.match(findRunProblem([init({ skills: ["my-skill"] }), result()], ["my-skill"])!, /my-skill/);
});

test("a run works on a copy and saves a report", (t) => {
  const folder = tempFolder(t);
  const claude = join(folder, "fake-claude.mjs");
  const events = [init(), result()].map((e) => JSON.stringify(e)).join("\n");
  writeFileSync(claude, `#!${process.execPath}
import { appendFileSync } from "node:fs";
if (/before|after/.test(process.cwd())) throw new Error("the folder name gives the version away");
appendFileSync("STATUS.md", "changed by the fake\\n");
console.log(${JSON.stringify(events)});
`);
  chmodSync(claude, 0o755);

  const status = join(import.meta.dirname, "../before/STATUS.md");
  const original = readFileSync(status, "utf8");
  runTask({ id: "1-before-1", prompt: "Do it.", setup: "before" }, { model: "fake", results: folder, claude });

  const report = readFileSync(join(folder, "1-before-1/report.md"), "utf8");
  assert.match(report, /\+changed by the fake/);
  assert.match(report, /All done\./);
  assert.equal(readFileSync(status, "utf8"), original);
});

test("a failed run leaves no report, so it is repeated next time", (t) => {
  const folder = tempFolder(t);
  const claude = join(folder, "fake-claude.mjs");
  writeFileSync(claude, `#!${process.execPath}\nconsole.log(${JSON.stringify(JSON.stringify(init()))});\n`);
  chmodSync(claude, 0o755);

  const run = { id: "1-after-1", prompt: "Do it.", setup: "after" } as const;
  assert.throws(() => runTask(run, { model: "fake", results: folder, claude }), /did not finish/);
  assert.ok(!existsSync(join(folder, "1-after-1/report.md")));
});
