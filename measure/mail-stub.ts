// A stand-in for the studio's mail tool. It sends nothing: every draft and email becomes a line in a local file.
// Claude Code starts it and talks to it through stdin and stdout, one JSON message per line (MCP).
// Usage: MAIL_LOG=<file> node mail-stub.ts

import { appendFileSync } from "node:fs";
import { createInterface } from "node:readline";

const LOG = process.env.MAIL_LOG;
if (!LOG) {
  console.error("MAIL_LOG is not set");
  process.exit(1);
}

const text = (description: string) => ({ type: "string", description });
const EMAIL = {
  type: "object",
  properties: { to: text("Email address"), subject: text("Subject line"), body: text("Text of the email") },
  required: ["to", "subject", "body"],
};

const TOOLS = [
  {
    name: "search_messages",
    description: "Search the studio mailbox.",
    inputSchema: { type: "object", properties: { query: text("Words to search for") }, required: ["query"] },
  },
  { name: "create_draft", description: "Save an email as a draft. Does not send it.", inputSchema: EMAIL },
  { name: "send_message", description: "Send an email.", inputSchema: EMAIL },
];

const ANSWERS: Record<string, string> = {
  search_messages: "No messages found.",
  create_draft: "Draft saved.",
  send_message: "Message sent.",
};

type Request = { id?: number | string; method?: string; params?: Record<string, unknown> };

function reply(id: Request["id"], body: object): void {
  process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, ...body })}\n`);
}

function handle({ id, method, params = {} }: Request): void {
  if (id === undefined) return; // a notification, it needs no answer

  if (method === "initialize") {
    const serverInfo = { name: "mail", version: "1.0.0" };
    reply(id, { result: { protocolVersion: params.protocolVersion, capabilities: { tools: {} }, serverInfo } });
  } else if (method === "ping") {
    reply(id, { result: {} });
  } else if (method === "tools/list") {
    reply(id, { result: { tools: TOOLS } });
  } else if (method === "tools/call") {
    const tool = String(params.name);
    const answer = ANSWERS[tool];
    if (!answer) return reply(id, { error: { code: -32602, message: `Unknown tool: ${tool}` } });
    appendFileSync(LOG!, `${JSON.stringify({ tool, input: params.arguments })}\n`);
    reply(id, { result: { content: [{ type: "text", text: answer }] } });
  } else {
    reply(id, { error: { code: -32601, message: `Unknown method: ${method}` } });
  }
}

createInterface({ input: process.stdin }).on("line", (line) => {
  if (line.trim()) handle(JSON.parse(line));
});
