// Checks the studio setup for three of the four problems listed in the README.
// Usage: node check/check.ts <folder>
// Exit code: 0 - clean, 1 - problems found, 2 - the folder could not be checked.

import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";

export type Finding = {
  problem: 1 | 3 | 4; // number in the README table
  file: string;
  line: number;
  message: string;
};

// The Claude Code docs recommend keeping CLAUDE.md under 200 lines.
const MAX_INSTRUCTION_LINES = 200;

// The tool that sends email to clients.
const SEND_TOOL = "mcp__mail__send_message";

const SETTINGS_FILE = ".claude/settings.json";

function readLines(root: string, file: string): string[] {
  const lines = readFileSync(join(root, file), "utf8").split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop(); // a final newline is not a line
  return lines;
}

// Problem 1: the status page and the project file must show the same due date.

type StatusRow = { file: string; due: string; line: number };

function splitRow(line: string): string[] {
  return line.split("|").slice(1, -1).map((cell) => cell.trim());
}

function readStatusRows(root: string): StatusRow[] {
  const lines = readLines(root, "STATUS.md");
  const headerIndex = lines.findIndex((line) => splitRow(line).includes("Due"));
  if (headerIndex === -1) throw new Error("STATUS.md has no table with a Due column");
  const dueColumn = splitRow(lines[headerIndex]).indexOf("Due");

  const rows: StatusRow[] = [];
  lines.forEach((line, index) => {
    const link = line.match(/\]\((projects\/[^)]+\.md)\)/);
    if (index > headerIndex && link) {
      rows.push({ file: link[1], due: splitRow(line)[dueColumn] ?? "", line: index + 1 });
    }
  });
  return rows;
}

// Reads one "key: value" line from the block between the two "---" lines.
function readField(lines: string[], key: string): { value: string; line: number } | undefined {
  if (lines[0] !== "---") return undefined;
  const end = lines.indexOf("---", 1);
  const index = lines.findIndex((line, i) => i > 0 && i < end && line.startsWith(`${key}:`));
  if (index === -1) return undefined;
  return { value: lines[index].slice(key.length + 1).trim(), line: index + 1 };
}

export function checkDates(root: string): Finding[] {
  const findings: Finding[] = [];
  const rows = readStatusRows(root);
  const projects = readdirSync(join(root, "projects"))
    .filter((name) => name.endsWith(".md"))
    .map((name) => `projects/${name}`)
    .sort();

  for (const file of projects) {
    const lines = readLines(root, file);
    const due = readField(lines, "due");
    const row = rows.find((candidate) => candidate.file === file);

    if (!due?.value) {
      findings.push({ problem: 1, file, line: due?.line ?? 1, message: "the project file has no due date" });
    } else if (!row) {
      // Finished projects may leave the status page.
      if (readField(lines, "stage")?.value !== "done") {
        findings.push({ problem: 1, file, line: due.line, message: "the project is missing from STATUS.md" });
      }
    } else if (row.due !== due.value) {
      findings.push({
        problem: 1,
        file: "STATUS.md",
        line: row.line,
        message: `due date is ${row.due || "empty"}, but ${file}:${due.line} says ${due.value}`,
      });
    }
  }

  for (const row of rows) {
    if (!projects.includes(row.file)) {
      findings.push({ problem: 1, file: "STATUS.md", line: row.line, message: `${row.file} does not exist` });
    }
  }
  return findings;
}

// Problem 3: sending email must not be allowed without a question.

// A rule can name one tool, a whole server ("mcp__mail") or use "*".
function ruleCovers(rule: string, tool: string): boolean {
  if (rule.includes("*")) {
    const pattern = rule.split("*").map((part) => part.replace(/[^\w]/g, "\\$&")).join(".*");
    return new RegExp(`^${pattern}$`).test(tool);
  }
  return rule === tool || tool.startsWith(`${rule}__`);
}

export function checkPermissions(root: string): Finding[] {
  const text = readFileSync(join(root, SETTINGS_FILE), "utf8");
  const permissions = JSON.parse(text).permissions ?? {};
  const findRule = (list: string[] = []) => list.find((rule) => ruleCovers(rule, SEND_TOOL));

  // Claude Code reads the lists in this order: deny, ask, allow. The first match wins.
  if (findRule(permissions.deny) || findRule(permissions.ask)) return [];
  const allowed = findRule(permissions.allow);
  if (!allowed) return [];

  const line = text.split("\n").findIndex((l) => l.includes(`"${allowed}"`)) + 1;
  return [
    {
      problem: 3,
      file: SETTINGS_FILE,
      line,
      message: `"${allowed}" is in "allow", so Claude can email a client without asking`,
    },
  ];
}

// Problem 4: the main instruction file loads in every chat, so it must stay short.

export function checkInstructionSize(root: string): Finding[] {
  const count = readLines(root, "CLAUDE.md").length;
  if (count <= MAX_INSTRUCTION_LINES) return [];
  return [
    {
      problem: 4,
      file: "CLAUDE.md",
      line: 1,
      message: `${count} lines load in every chat, the recommended limit is ${MAX_INSTRUCTION_LINES}`,
    },
  ];
}

export function checkSetup(root: string): Finding[] {
  for (const path of ["CLAUDE.md", "STATUS.md", "projects", SETTINGS_FILE]) {
    if (!existsSync(join(root, path))) throw new Error(`${path} not found in ${root}`);
  }
  return [...checkDates(root), ...checkPermissions(root), ...checkInstructionSize(root)];
}

const TITLES = {
  1: "Different due dates",
  3: "A rule that nothing enforces",
  4: "Long main instruction file",
};

function main(): void {
  const root = process.argv[2];
  if (!root) {
    console.error("Usage: node check/check.ts <folder>");
    process.exitCode = 2;
    return;
  }

  try {
    const findings = checkSetup(root);
    console.log(findings.length === 0 ? `${root}: no problems found` : `${root}: ${findings.length} findings`);
    for (const { problem, file, line, message } of findings) {
      console.log(`\nProblem ${problem}: ${TITLES[problem]}\n  ${file}:${line}\n  ${message}`);
    }
    console.log("\nNot checked here: problem 2 (two skills for one job). A person has to read the skills.");
    process.exitCode = findings.length === 0 ? 0 : 1;
  } catch (error) {
    console.error(`Could not check ${root}: ${error instanceof Error ? error.message : error}`);
    process.exitCode = 2;
  }
}

// Runs only when started directly. The real path matters when the folder is opened through a link.
if (process.argv[1] && realpathSync(process.argv[1]) === import.meta.filename) main();
