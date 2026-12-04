#!/usr/bin/env python3
"""Build deploy_edge_function payload JSON for Supabase MCP (stdout)."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "supabase" / "functions"


def local_imports(path: Path, seen: set[Path]) -> list[Path]:
    text = path.read_text(encoding="utf-8")
    deps: list[Path] = []
    for match in re.finditer(r'from\s+["\'](\.\.?/[^"\']+)["\']', text):
        rel = (path.parent / match.group(1)).resolve()
        if not rel.suffix:
            rel = rel.with_suffix(".ts")
        if rel.exists() and rel not in seen:
            seen.add(rel)
            deps.append(rel)
            deps.extend(local_imports(rel, seen))
    return deps


def main() -> None:
    if len(sys.argv) != 2:
        print("usage: deploy-edge-fn-mcp.py <function-name>", file=sys.stderr)
        raise SystemExit(2)
    name = sys.argv[1]
    entry = ROOT / name / "index.ts"
    if not entry.exists():
        raise SystemExit(f"missing {entry}")

    seen: set[Path] = {entry.resolve()}
    all_paths = [entry.resolve(), *local_imports(entry, seen)]
    files = []
    for p in all_paths:
        if p.parent.name == "_shared":
            rel = f"../_shared/{p.name}"
        elif p.resolve() == entry.resolve():
            rel = "index.ts"
        else:
            rel = p.relative_to(ROOT / name).as_posix()
        files.append({"name": rel, "content": p.read_text(encoding="utf-8")})

    verify_jwt = True
    cfg = Path(__file__).resolve().parents[1] / "supabase" / "config.toml"
    if cfg.exists():
        block = False
        in_fn = False
        for line in cfg.read_text(encoding="utf-8").splitlines():
            if line.strip() == f"[functions.{name}]":
                in_fn = True
                continue
            if in_fn and line.startswith("[") and not line.startswith(f"[functions.{name}]"):
                break
            if in_fn and "verify_jwt" in line:
                verify_jwt = "false" not in line.lower()
                break

    payload = {
        "name": name,
        "entrypoint_path": "index.ts",
        "verify_jwt": verify_jwt,
        "files": files,
    }
    print(json.dumps(payload))


if __name__ == "__main__":
    main()