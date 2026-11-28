#!/usr/bin/env bash
set -euo pipefail

[ "${CLAUDE_CODE_REMOTE:-}" = true ] || exit 0

NODE_26=/opt/node26/bin

echo "export PATH=\"$NODE_26:\$PATH\"" >> "$CLAUDE_ENV_FILE"
export PATH="$NODE_26:$PATH"

exec "$CLAUDE_PROJECT_DIR/.devcontainer/setup.sh"
