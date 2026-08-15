#!/usr/bin/env bash
set -euo pipefail

CONTRACT_ID="${CONTRACT_ID:?Set CONTRACT_ID}"
TOKEN_CONTRACT="${TOKEN_CONTRACT:?Set TOKEN_CONTRACT}"
BENEFICIARY="${BENEFICIARY:?Set BENEFICIARY}"
PARENT="${PARENT:?Set PARENT}"
GUARDIAN="${GUARDIAN:-$PARENT}"
UNLOCK_TIMESTAMP="${UNLOCK_TIMESTAMP:?Set UNLOCK_TIMESTAMP}"
GOAL_AMOUNT="${GOAL_AMOUNT:-0}"
MONTHLY_LIMIT="${MONTHLY_LIMIT:-0}"
ACCOUNT="${STELLAR_ACCOUNT:-alice}"
NETWORK="${STELLAR_NETWORK:-testnet}"

stellar contract invoke \
  --id "$CONTRACT_ID" \
  --source "$ACCOUNT" \
  --network "$NETWORK" \
  -- initialize_with_plan \
  --token "$TOKEN_CONTRACT" \
  --beneficiary "$BENEFICIARY" \
  --parent "$PARENT" \
  --guardian "$GUARDIAN" \
  --unlock_timestamp "$UNLOCK_TIMESTAMP" \
  --goal_amount "$GOAL_AMOUNT" \
  --monthly_limit "$MONTHLY_LIMIT"
