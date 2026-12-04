#!/usr/bin/env python3
"""Print deploy payloads for manual MCP or pipe to a deploy hook."""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

NAMES = [
    "request-password-reset",
    "admin-get-ghost-user-ids",
    "marketplace-worker",
    "admin-delete-user",
    "create-r2-upload-url",
    "public-event-media-gallery",
    "public-event-media-zip",
    "marketplace-confirm-payment",
    "process-ghost-actions",
    "delete-my-account",
    "create-event-media-share",
    "admin-system",
]


def main() -> None:
    only = sys.argv[1:] if len(sys.argv) > 1 else NAMES
    for name in only:
        path = ROOT / f".tmp-deploy-{name}.json"
        if not path.exists():
            print(f"skip missing {path}", file=sys.stderr)
            continue
        sys.stdout.write(path.read_text(encoding="utf-8"))
        sys.stdout.write("\n---PAYLOAD---\n")


if __name__ == "__main__":
    main()