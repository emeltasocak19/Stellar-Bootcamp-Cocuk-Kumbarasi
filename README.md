# Child PiggyBank - Stellar Soroban dApp

Time-locked family savings dApp for Stellar Soroban. Parents and donors can
deposit SAC tokens into a piggybank contract; the beneficiary can withdraw only
after the configured unlock date.

## Live Links

- Repository: `https://github.com/emeltasocak19/Stellar-Bootcamp-Cocuk-Kumbarasi`
- Live demo: `https://emeltasocak19.github.io/Stellar-Bootcamp-Cocuk-Kumbarasi/`
- Testnet contract: `CAM6ZMYRADBDNBCMITB5NP2JSE6ZPKPEBIXD73ARVMZLXQZW66DNPKPA`
- Deposit tx: `c0ebf16dbc017e6ef03a26daabfda52bd76071f40cdf3eea9be744a1fd704d2e`

## Features

- Time-locked savings with beneficiary-only withdrawal.
- Parent-managed lock extension and savings plan updates.
- Guardian emergency pause/resume controls.
- Monthly contribution cap and savings goal tracking.
- Custom Soroban error codes instead of unchecked panics.
- Contract events for initialize, deposit, goal reached, withdraw, pause/resume,
  guardian updates, and plan updates.
- React dashboard with Freighter wallet integration, loading states, errors,
  role-aware controls, responsive layout, and event polling.
- CI/CD for contract tests, frontend checks, production build, and GitHub Pages
  deployment.

## Project Structure

```text
child_piggybank/        Soroban smart contract
frontend/               React + Vite dApp
scripts/                Build, deploy, initialize, and verification helpers
.github/workflows/      CI and GitHub Pages deployment
docs/                   Architecture, deployment, testing, and submission docs
```

## Quick Start

Contract:

```bash
cd child_piggybank
cargo test
stellar contract build
```

Frontend:

```bash
cd frontend
npm ci
npm run lint
npm test
npm run build
npm run dev
```

Full local verification:

```bash
./scripts/verify-submission.sh
```

## Deployment Evidence

- WASM hash: `f1ce00ed2261028b4188ed85b4bb4548770f00c6fa50951a672cb6dcc276e4fb`
- WASM upload tx: `244cd380aea06768dd34a12d2b690f26a48c44cbdd7fbecd1b3f1aab9b9731b6`
- Contract deploy tx: `61fe2652233eddf443891c5b8b4cfcc917030c4810a6ef1a349c7da374216576`
- Initialize tx: `f5e1b89107a67fbd92474353c5efaf7232849a4508878e3390922c905f8c7814`
- Deposit tx: `c0ebf16dbc017e6ef03a26daabfda52bd76071f40cdf3eea9be744a1fd704d2e`

More detail: `docs/DEPLOYMENT.md`.

## Documentation

- `docs/ARCHITECTURE.md`
- `docs/DEPLOYMENT.md`
- `docs/TESTING.md`
- `docs/DEMO_SCRIPT.md`
- `docs/SUBMISSION_CHECKLIST.md`
