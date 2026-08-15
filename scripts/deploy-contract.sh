#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ACCOUNT="${STELLAR_ACCOUNT:-alice}"
NETWORK="${STELLAR_NETWORK:-testnet}"
ALIAS="${CONTRACT_ALIAS:-piggybank-level3}"
WASM_PATH="${WASM_PATH:-target/wasm32v1-none/release/child_piggybank.wasm}"

cd "$ROOT_DIR/child_piggybank"

if [[ ! -f "$WASM_PATH" ]]; then
  stellar contract build
fi

stellar contract deploy \
  --wasm "$WASM_PATH" \
  --source "$ACCOUNT" \
  --network "$NETWORK" \
  --alias "$ALIAS"
