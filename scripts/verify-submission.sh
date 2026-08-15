#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "== Contract tests =="
(
  cd "$ROOT_DIR/child_piggybank"
  cargo test
)

echo "== Contract WASM build =="
(
  cd "$ROOT_DIR/child_piggybank"
  stellar contract build
)

echo "== Frontend checks =="
(
  cd "$ROOT_DIR/frontend"
  npm ci
  npm run lint
  npm test
  npm run build
)
