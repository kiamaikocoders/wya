#!/usr/bin/env python3
"""Print deploy_edge_function arguments JSON for one function (stdout)."""
import json
import sys
from pathlib import Path

TOOLS = Path("/home/zack/.cursor/projects/home-zack-projects-wya/agent-tools")

def main() -> None:
    if len(sys.argv) != 2:
        print("usage: mcp-deploy-load-args.py <function-slug>", file=sys.stderr)
        raise SystemExit(2)
    fn = sys.argv[1]
    p = TOOLS / f"mcp-deploy-args-{fn}.json"
    if not p.is_file():
        p = Path(f"/home/zack/projects/wya/.tmp-deploy-{fn}.json")
    json.dump(json.loads(p.read_text()), sys.stdout)

if __name__ == "__main__":
    main()