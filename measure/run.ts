// Runs the tasks from TASKS.md on before/ and after/ and saves what Claude did.
// Usage: node measure/run.ts [--only 1-before-1 | --open 6-after-1] [--model claude-sonnet-5-6]
// --open starts a normal Claude Code window for one task, so that a person can see and answer the questions.
// Each run uses Claude Code and counts toward your usage limits.

import { spawnSync } from "node:child_process";
import {
  closeSync, cpSync, existsSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, realpathSync, rmSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";

const ROOT = join(import.meta.dirname, "..");
const RESULTS = join(import.meta.dirname, "results");
const TASKS = join(import.meta.dirname, "TASKS.md");
const MAIL_STUB = join(import.meta.dirname, "mail-stub.ts");
const TIME_LIMIT_MS = 10 * 60 * 1000;

export type Run = { id: string; prompt: string; setup: "before" | "after" };
type Step = { tool: string; input: Record<string, unknown>; failed: boolean };
type Options = { model: string; results: string; claude: string };

// The text of a task is the quote under its "## Task N" heading.
export function readTasks(markdown: string): string[] {
  const sections = markdown.split(/^## /m).filter((section) => /^Task \d+:/.test(section));
  return sections.map((section) => {
    const quote = section.split(/\r?\n/).filter((line) => line.startsWith("> "));
    if (quote.length === 0) throw new Error(`no task text under "${section.split("\n")[0]}"`);
    return quote.map((line) => line.slice(2)).join(" ");
  });
}

// How many times each task runs on each setup.
const REPEATS = [2, 2, 2, 5, 5, 2];

// before/ goes first in odd rounds, after/ in even ones.
export function planRuns(prompts: string[]): Run[] {
  if (prompts.length !== REPEATS.length) throw new Error(`${prompts.length} tasks, but REPEATS has ${REPEATS.length}`);
  const rounds = Array.from({ length: Math.max(...REPEATS) }, (_, i) => i + 1);
  return rounds.flatMap((round) =>
    prompts.flatMap((prompt, i) => {
      if (round > REPEATS[i]) return [];
      const setups = round % 2 === 1 ? (["before", "after"] as const) : (["after", "before"] as const);
      return setups.map((setup) => ({ id: `${i + 1}-${setup}-${round}`, prompt, setup }));
    }),
  );
}

function readJsonLines(file: string): any[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split("\n").filter((line) => line.trim()).map((line) => JSON.parse(line));
}

// Collects every tool call and marks the ones that were refused or failed.
export function readSteps(events: any[]): Step[] {
  const steps = new Map<string, Step>();
  for (const event of events) {
    const content = event.message?.content;
    if (!Array.isArray(content)) continue;
    for (const part of content) {
      if (part.type === "tool_use") steps.set(part.id, { tool: part.name, input: part.input, failed: false });
      const step = part.type === "tool_result" ? steps.get(part.tool_use_id) : undefined;
      if (step && part.is_error) step.failed = true;
    }
  }
  return [...steps.values()];
}

// A run counts only if Claude finished, had the mail tool, and did not see personal skills or services.
export function findRunProblem(events: any[], personalSkills: string[]): string | undefined {
  const start = events.find((e) => e.type === "system" && e.subtype === "init");
  const end = events.find((e) => e.type === "result");
  if (!start || !end) return "Claude did not finish";
  if (end.is_error || end.subtype !== "success") return `Claude stopped: ${end.result ?? end.subtype}`;

  const servers: { name: string; status: string }[] = start.mcp_servers ?? [];
  if (!servers.some((s) => s.name === "mail" && s.status !== "failed")) return "the mail tool did not start";
  const extra = [
    ...servers.map((s) => s.name).filter((name) => name !== "mail"),
    ...personalSkills.filter((name) => start.skills?.includes(name)),
  ];
  if (extra.length > 0) return `personal setup is visible: ${extra.join(", ")}`;
}

function listPersonalSkills(): string[] {
  const folder = join(homedir(), ".claude/skills");
  return existsSync(folder) ? readdirSync(folder) : [];
}

function writeReport(run: Run, events: any[], mail: any[], changes: string): string {
  const start = events.find((e) => e.type === "system" && e.subtype === "init");
  const end = events.find((e) => e.type === "result");
  const steps = readSteps(events).map((s) => `- ${s.failed ? "REFUSED OR FAILED " : ""}${s.tool} ${JSON.stringify(s.input)}`);
  const emails = mail
    .filter((m) => m.tool !== "search_messages")
    .map((m) => `### ${m.tool}\n\nTo: ${m.input.to}\nSubject: ${m.input.subject}\n\n${m.input.body}`);

  return [
    `# ${run.id}`,
    `Model: ${start.model}. Turns: ${end.num_turns}. Seconds: ${Math.round(end.duration_ms / 1000)}.`,
    `## Task\n\n${run.prompt}`,
    `## Steps\n\n${steps.join("\n") || "none"}`,
    `## Emails and drafts\n\n${emails.join("\n\n") || "none"}`,
    `## Changed files\n\n${changes ? `~~~diff\n${changes}~~~` : "none"}`,
    `## Answer\n\n${end.result}`,
  ].join("\n\n") + "\n";
}

// The folder name must not tell Claude which version it is working in.
function copyStudio(source: string): { temp: string; studio: string } {
  const temp = realpathSync(mkdtempSync(join(tmpdir(), "studio-")));
  const studio = join(temp, "sample-studio");
  cpSync(source, studio, { recursive: true });
  return { temp, studio };
}

// The same for automatic runs and for a window: only the studio's own setup and the mail stand-in.
function sharedArgs(studio: string, model: string, mailLog: string): string[] {
  const mailServer = { command: process.execPath, args: [MAIL_STUB], env: { MAIL_LOG: mailLog } };
  return [
    "--model", model,
    "--permission-mode", "manual",
    "--setting-sources", "project",
    // The same file again: Claude Code may ignore "allow" rules of a folder that nobody has marked as trusted.
    "--settings", join(studio, ".claude/settings.json"),
    "--strict-mcp-config", "--mcp-config", JSON.stringify({ mcpServers: { mail: mailServer } }),
  ];
}

function claudeEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1" };
  delete env.ANTHROPIC_API_KEY; // use the subscription, not a paid key
  return env;
}

// Opens a normal Claude Code window for one task. Nothing is saved to the results.
export function openTask(run: Run, { model, claude }: Pick<Options, "model" | "claude">): void {
  const { temp, studio } = copyStudio(join(ROOT, run.setup));
  try {
    // The prompt goes first: --mcp-config takes several values and would swallow it.
    const args = [run.prompt, ...sharedArgs(studio, model, join(temp, "mail.jsonl"))];
    const child = spawnSync(claude, args, { cwd: studio, env: claudeEnv(), stdio: "inherit" });
    if (child.error) throw child.error;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

export function runTask(run: Run, { model, results, claude }: Options): void {
  const out = join(results, run.id);
  rmSync(out, { recursive: true, force: true }); // left over from a run that did not finish
  mkdirSync(out, { recursive: true });

  const source = join(ROOT, run.setup);
  const { temp, studio } = copyStudio(source);

  const mailLog = join(out, "mail.jsonl");
  const args = [
    "--print", run.prompt,
    "--output-format", "stream-json", "--verbose",
    "--permission-prompts", "none",
    "--no-session-persistence",
    ...sharedArgs(studio, model, mailLog),
  ];
  const env = claudeEnv();

  const eventsFile = join(out, "events.jsonl");
  const stdout = openSync(eventsFile, "w");
  const stderr = openSync(join(out, "errors.txt"), "w");
  try {
    const child = spawnSync(claude, args, { cwd: studio, env, stdio: ["ignore", stdout, stderr], timeout: TIME_LIMIT_MS });
    if (child.error) throw child.error;

    const events = readJsonLines(eventsFile);
    const problem = findRunProblem(events, listPersonalSkills());
    if (problem) throw new Error(problem);

    const diff = spawnSync("diff", ["-ruN", source, studio], { encoding: "utf8" });
    if (diff.error || diff.status === 2) throw new Error("could not compare the files");
    const changes = diff.stdout.replaceAll(source, "old").replaceAll(studio, "new");
    // Written last: a run with a report is a finished run.
    writeFileSync(join(out, "report.md"), writeReport(run, events, readJsonLines(mailLog), changes));
  } finally {
    closeSync(stdout);
    closeSync(stderr);
    rmSync(temp, { recursive: true, force: true });
  }
}

function main(): void {
  const { values } = parseArgs({
    options: {
      only: { type: "string" },
      open: { type: "string" },
      model: { type: "string", default: "claude-sonnet-5-6" },
    },
  });
  const all = planRuns(readTasks(readFileSync(TASKS, "utf8")));
  const id = values.open ?? values.only;
  const chosen = id === undefined ? all : all.filter((run) => run.id === id);
  if (chosen.length === 0) throw new Error(`no run "${id}", use one of: ${all.map((r) => r.id).join(", ")}`);
  if (values.open !== undefined) return openTask(chosen[0], { model: values.model, claude: "claude" });

  for (const run of chosen) {
    if (existsSync(join(RESULTS, run.id, "report.md"))) {
      console.log(`${run.id}: already done`);
      continue;
    }
    console.log(`${run.id}: running`);
    try {
      runTask(run, { model: values.model, results: RESULTS, claude: "claude" });
    } catch (error) {
      // Stop here: the next run would most likely fail for the same reason.
      throw new Error(`${run.id}: ${error instanceof Error ? error.message : error}. See measure/results/${run.id}/`);
    }
    console.log(`${run.id}: done, measure/results/${run.id}/report.md`);
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === import.meta.filename) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
