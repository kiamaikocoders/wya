#!/usr/bin/env node
/**
 * Deploy Edge Functions via Supabase Management API (multipart).
 * Requires SUPABASE_ACCESS_TOKEN with edge_functions_write.
 * Usage: node scripts/deploy-edge-via-management-api.mjs [function-name ...]
 */
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const projectRef = process.env.SUPABASE_PROJECT_REF?.trim() ?? "nnlxxbuekqlaqamczwyi";
const token = process.env.SUPABASE_ACCESS_TOKEN?.trim();
const names = process.argv.slice(2);
if (!token) {
  console.error("SUPABASE_ACCESS_TOKEN required");
  process.exit(2);
}
if (names.length === 0) {
  console.error("usage: deploy-edge-via-management-api.mjs <function-name> ...");
  process.exit(2);
}

async function deployOne(name) {
  const root = new URL("..", import.meta.url);
  const payload = JSON.parse(
    readFileSync(new URL(`.tmp-deploy-${name}.json`, root), "utf8"),
  );
  const form = new FormData();
  form.append(
    "metadata",
    JSON.stringify({
      name: payload.name,
      entrypoint_path: payload.entrypoint_path,
      verify_jwt: payload.verify_jwt,
    }),
  );
  const tmp = mkdtempSync(join(tmpdir(), "wya-edge-"));
  for (const file of payload.files) {
    const diskPath = join(tmp, file.name.replace(/\//g, "__"));
    writeFileSync(diskPath, file.content, "utf8");
    const blob = new Blob([file.content], { type: "text/plain" });
    form.append("file", blob, file.name);
  }
  const url = `https://api.supabase.com/v1/projects/${projectRef}/functions/deploy?slug=${encodeURIComponent(name)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`${name}: ${res.status} ${text}`);
  }
  const json = JSON.parse(text);
  console.log(`${name}: v${json.version} ${json.status}`);
}

for (const name of names) {
  await deployOne(name);
}