#!/usr/bin/env node
/**
 * Deploy one edge function via Supabase hosted MCP (Streamable HTTP).
 * Usage: node scripts/mcp-deploy-json-http.mjs /tmp/deploy-args-<slug>.json
 */
import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const path = process.argv[2];
if (!path) {
  console.error("usage: mcp-deploy-json-http.mjs <args.json>");
  process.exit(2);
}
const payload = JSON.parse(readFileSync(path, "utf8"));
const projectRef = process.env.SUPABASE_PROJECT_REF?.trim() ?? "nnlxxbuekqlaqamczwyi";
const url = `https://mcp.supabase.com/mcp?project_ref=${projectRef}&features=functions`;

const transport = new StreamableHTTPClientTransport(new URL(url));
const client = new Client({ name: "wya-deploy", version: "1.0.0" }, { capabilities: {} });
await client.connect(transport);
const result = await client.callTool({
  name: "deploy_edge_function",
  arguments: payload,
});
console.log(JSON.stringify(result, null, 2));
await client.close();