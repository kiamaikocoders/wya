#!/usr/bin/env bash
# Print deploy payload path for a function (used by agent CallDynamicTool).
set -euo pipefail
fn="${1:?usage: mcp-deploy-one-fn.sh <slug>}"
for p in \
  "/home/zack/.cursor/projects/home-zack-projects-wya/agent-tools/mcp-deploy-args-${fn}.json" \
  "/home/zack/projects/wya/.tmp-deploy-${fn}.json" \
  "/tmp/ces-deploy-args.json"
do
  if [[ -f "$p" ]] && [[ "$fn" != "create-event-media-share" || "$p" == *"create-event-media-share"* || "$p" == "/tmp/ces-deploy-args.json" ]]; then
    if [[ "$fn" == "create-event-media-share" && "$p" == "/tmp/ces-deploy-args.json" ]]; then
      echo "$p"
      exit 0
    fi
    if [[ "$p" == *"${fn}"* ]] || [[ "$p" == "/tmp/ces-deploy-args.json" ]]; then
      case "$fn" in
        create-event-media-share)
          if [[ "$p" == *"create-event-media-share"* ]] || [[ "$p" == "/tmp/ces-deploy-args.json" ]]; then
            echo "$p"
            exit 0
          fi
          ;;
        *)
          if [[ "$p" == *"${fn}"* ]]; then
            echo "$p"
            exit 0
          fi
          ;;
      esac
    fi
  fi
done
echo "missing payload for $fn" >&2
exit 1