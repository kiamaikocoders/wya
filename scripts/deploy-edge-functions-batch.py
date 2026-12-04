#!/usr/bin/env python3
"""Deploy edge function payloads via Supabase MCP-compatible bundling (local)."""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> int:
    names = sys.argv[1:] or sorted(
        p.name.replace(".tmp-deploy-", "").replace(".json", "")
        for p in ROOT.glob(".tmp-deploy-*.json")
        if p.name != ".tmp-deploy-rpr.json"
    )
    for name in names:
        payload_path = ROOT / f".tmp-deploy-{name}.json"
        if not payload_path.exists():
            print(f"skip missing payload: {name}", file=sys.stderr)
            continue
        payload = json.loads(payload_path.read_text(encoding="utf-8"))
        # supabase CLI deploy reads from disk; MCP auth may still 403.
        proc = subprocess.run(
            [
                "supabase",
                "functions",
                "deploy",
                name,
                "--project-ref",
                "nnlxxbuekqlaqamczwyi",
            ],
            cwd=str(ROOT),
            capture_output=True,
            text=True,
        )
        if proc.returncode != 0:
            print(f"FAILED {name}: {proc.stderr.strip() or proc.stdout.strip()}", file=sys.stderr)
        else:
            print(f"OK {name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())