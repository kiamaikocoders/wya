#!/usr/bin/env bash
# Deploy CORS-updated Edge Functions via Supabase Management API.
# Requires a valid SUPABASE_ACCESS_TOKEN (edge_functions_write) in mcp-config.env.
set -euo pipefail
cd "$(dirname "$0")/.."
set -a
# shellcheck source=/dev/null
source mcp-config.env
set +a

FUNCS=(
  request-password-reset
  admin-get-ghost-user-ids
  admin-delete-user
  create-r2-upload-url
  create-event-media-share
  admin-system
  delete-my-account
  public-event-media-gallery
  public-event-media-zip
  marketplace-confirm-payment
  marketplace-worker
  process-ghost-actions
)

for fn in "${FUNCS[@]}"; do
  python3 scripts/deploy-edge-fn-mcp.py "$fn" > ".tmp-deploy-${fn}.json"
  node scripts/deploy-edge-via-management-api.mjs "$fn"
done

echo "Done. Spot-check CORS:"
echo "  curl -sI -X OPTIONS \"\$SUPABASE_URL/functions/v1/create-event-media-share\" \\"
echo "    -H 'Origin: https://admin.wya254.org' -H 'Access-Control-Request-Method: POST' | rg -i access-control"