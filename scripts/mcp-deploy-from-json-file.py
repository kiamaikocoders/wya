#!/usr/bin/env python3
"""Emit deploy_edge_function arguments JSON (stdout) for one function slug."""
import json
import subprocess
import sys

def main() -> None:
    if len(sys.argv) != 2:
        print("usage: mcp-deploy-from-json-file.py <function-slug>", file=sys.stderr)
        raise SystemExit(2)
    slug = sys.argv[1]
    subprocess.run(
        [
            sys.executable,
            "/home/zack/projects/wya/scripts/mcp-deploy-runner.py",
            slug,
        ],
        check=True,
        stdout=sys.stdout,
    )


if __name__ == "__main__":
    main()