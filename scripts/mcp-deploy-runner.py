#!/usr/bin/env python3
"""Load deploy_edge_function arguments for one slug (stdout JSON)."""
import json
import sys
from pathlib import Path


def path_for(fn: str) -> Path:
    for p in (
        Path(f"/tmp/deploy-args-{fn}.json"),
        Path("/home/zack/.cursor/projects/home-zack-projects-wya/agent-tools")
        / f"mcp-deploy-args-{fn}.json",
        Path(f"/home/zack/projects/wya/.tmp-deploy-{fn}.json"),
    ):
        if p.is_file():
            return p
    raise SystemExit(f"missing deploy args for {fn}")


def main() -> None:
    fn = sys.argv[1]
    json.dump(json.loads(path_for(fn).read_text()), sys.stdout)


if __name__ == "__main__":
    main()