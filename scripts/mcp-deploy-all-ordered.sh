#!/usr/bin/env bash
# Outputs deploy argument JSON paths in user-requested order (for agent MCP deploy).
set -euo pipefail
ORDER=(
  create-event-media-share
  public-event-media-zip
  marketplace-confirm-payment
  admin-delete-user
  process-ghost-actions
  delete-my-account
  admin-system
)
for fn in "${ORDER[@]}"; do
  python3 /home/zack/projects/wya/scripts/mcp-deploy-runner.py "$fn" > "/tmp/deploy-args-${fn}.json"
  echo "$fn:/tmp/deploy-args-${fn}.json"
done