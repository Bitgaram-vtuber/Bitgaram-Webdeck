#!/bin/sh
# Bitgaram WebDeck launcher for macOS / Linux.
# Picks the bundled Node.js runtime for this OS/architecture and execs it (no wrapper process).
set -eu

BASE_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)

case "$(uname -s)" in
  Darwin) OS_KEY="darwin" ;;
  Linux)  OS_KEY="linux" ;;
  *)      OS_KEY="linux" ;;
esac

case "$(uname -m)" in
  x86_64|amd64) ARCH_KEY="x64" ;;
  arm64|aarch64) ARCH_KEY="arm64" ;;
  *) ARCH_KEY="$(uname -m)" ;;
esac

SCRIPT="$BASE_DIR/plugin.bundle.js"
if [ ! -f "$SCRIPT" ]; then SCRIPT="$BASE_DIR/plugin.js"; fi

NODE_BIN="${WEBDECK_NODE:-$BASE_DIR/runtime/${OS_KEY}-${ARCH_KEY}/bin/node}"
if [ ! -x "$NODE_BIN" ]; then
  if command -v node >/dev/null 2>&1; then
    echo "[webdeck] bundled runtime not found ($NODE_BIN); falling back to PATH node" >&2
    exec node "$SCRIPT" "$@"
  fi
  echo "[webdeck] bundled Node.js runtime not found: $NODE_BIN" >&2
  echo "[webdeck] reinstall the plugin, or install Node.js 20+ and set WEBDECK_NODE." >&2
  exit 3
fi

exec "$NODE_BIN" "$SCRIPT" "$@"
