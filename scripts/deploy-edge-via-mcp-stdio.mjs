#!/usr/bin/env node
/**
 * Deploy one Edge Function via Supabase MCP (stdio). Requires valid SUPABASE_ACCESS_TOKEN.
 * Usage: SUPABASE_ACCESS_TOKEN=... node scripts/deploy-edge-via-mcp-stdio.mjs <function-name>
 */
import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const fn = process.argv[2];
if (!fn) {
  console.error("usage: deploy-edge-via-mcp-stdio.mjs <function-name>");
  process.exit(2);
}

const token = process.env.SUPABASE_ACCESS_TOKEN?.trim();
const projectRef = process.env.SUPABASE_PROJECT_REF?.trim() ?? "nnlxxbuekqlaqamczwyi";
if (!token) {
  console.error("SUPABASE_ACCESS_TOKEN is required");
  process.exit(2);
}

const payloadPath = new URL(`../.tmp-deploy-${fn}.json`, import.meta.url);
const payload = JSON.parse(readFileSync(payloadPath, "utf8"));

const transport = new StdioClientTransport({
  command: "npx",
  args: [
    "-y",
    "@supabase/mcp-server-supabase@latest",
    "--access-token",
    token,
    "--project-ref",
    projectRef,
  ],
});

const client = new Client({ name: "wya-edge-deploy", version: "1.0.0" }, { capabilities: {} });
await client.connect(transport);
const result = await client.callTool({ name: "deploy_edge_function", arguments: payload });
console.log(JSON.stringify(result, null, 2));
await client.close();