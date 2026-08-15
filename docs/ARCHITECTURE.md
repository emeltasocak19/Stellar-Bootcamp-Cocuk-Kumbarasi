# Architecture

## Overview

Child PiggyBank is a Stellar Soroban dApp for time-locked family savings. The
contract owns deposited SAC tokens until the beneficiary can withdraw after the
unlock timestamp.

```mermaid
flowchart LR
  Parent["Parent / Guardian"] --> UI["React + Vite Frontend"]
  Beneficiary["Beneficiary"] --> UI
  Donor["Donor"] --> UI
  UI --> Freighter["Freighter Wallet"]
  Freighter --> RPC["Stellar Soroban RPC"]
  RPC --> Contract["ChildPiggybank Contract"]
  Contract --> Token["Stellar Asset Contract"]
  RPC --> Events["Contract Events"]
  Events --> UI
```

## Smart Contract

- `initialize_with_plan` stores token, beneficiary, parent, guardian, unlock,
  goal, and monthly contribution cap.
- `deposit` transfers tokens through the Stellar Asset Contract and records
  contributor totals.
- `withdraw` lets only the beneficiary move the full balance after unlock.
- `extend_lock`, `configure_plan`, and `set_guardian` are parent-controlled.
- `set_paused` can be called by parent or guardian for emergency controls.
- Contract events are emitted for initialize, deposit, goal reached, withdraw,
  lock extension, guardian changes, plan updates, and pause/resume.

## Frontend

- `src/stellar.ts` isolates Soroban RPC reads, transaction preparation,
  Freighter signing, submission, and event polling.
- `src/freighter.ts` wraps the current Freighter API.
- `src/format.ts` keeps validation and date/address formatting testable.
- `src/App.tsx` renders a role-aware dashboard with loading, disabled, success,
  and error states.

## Production Practices

- Generated build artifacts are ignored and removed from the repository.
- Contract release builds enable Rust overflow checks.
- CI runs contract tests, frontend linting, frontend tests, and production
  frontend build.
- GitHub Pages workflow builds the Vite app with the deployed testnet contract
  ID.
