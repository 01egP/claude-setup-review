// Builds STATUS.md from the project files, so a due date is written in one place only.
// Usage, from this folder: node build-status.ts

import { readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const HEADER = `# Status

Built from the project files. Do not edit this page: change the project file, then run \`node build-status.ts\`.

| Project | Client | Stage | Due | Lead | Next step |
|---|---|---|---|---|---|
`;

function readLines(path: string): string[] {
  return readFileSync(path, "utf8").split(/\r?\n/);
}

// Reads one "key: value" line from the block between the two "---" lines.
function readField(lines: string[], key: string, file: string): string {
  const end = lines.indexOf("---", 1);
  const line = lines.slice(1, end).find((l) => l.startsWith(`${key}:`));
  const value = line?.slice(key.length + 1).trim();
  if (!value) throw new Error(`${file} has no "${key}"`);
  return value;
}

// Returns the first line of text under "## Next step", without the final period.
function readNextStep(lines: string[], file: string): string {
  const heading = lines.indexOf("## Next step");
  const text = heading === -1 ? undefined : lines.slice(heading + 1).find((l) => l.trim() !== "");
  if (!text || text.startsWith("#")) throw new Error(`${file} has no next step`);
  return text.trim().replace(/\.$/, "");
}

function readClientName(root: string, client: string): string {
  const file = `clients/${client}.md`;
  const title = readLines(join(root, file)).find((l) => l.startsWith("# "));
  if (!title) throw new Error(`${file} has no title`);
  return title.slice(2).trim();
}

export function buildStatus(root: string): string {
  const rows: { due: string; text: string }[] = [];

  for (const name of readdirSync(join(root, "projects")).sort()) {
    if (!name.endsWith(".md")) continue;
    const file = `projects/${name}`;
    const lines = readLines(join(root, file));
    const field = (key: string) => readField(lines, key, file);

    const stage = field("stage");
    if (stage === "done") continue; // finished projects leave the page

    const due = field("due");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) throw new Error(`${file}: "${due}" is not a date like 2026-11-20`);

    const client = readClientName(root, field("client"));
    const cells = [`[${field("project")}](${file})`, client, stage, due, field("lead"), readNextStep(lines, file)];
    rows.push({ due, text: `| ${cells.join(" | ")} |\n` });
  }

  rows.sort((a, b) => a.due.localeCompare(b.due)); // the nearest date comes first
  return HEADER + rows.map((row) => row.text).join("");
}

// Runs only when started directly. The real path matters when the folder is opened through a link.
if (process.argv[1] && realpathSync(process.argv[1]) === import.meta.filename) {
  try {
    // Build the whole page first: if a file is incomplete, the old page stays as it was.
    const page = buildStatus(import.meta.dirname);
    writeFileSync(join(import.meta.dirname, "STATUS.md"), page);
    console.log("STATUS.md is up to date");
  } catch (error) {
    console.error(`STATUS.md was not changed: ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  }
}
