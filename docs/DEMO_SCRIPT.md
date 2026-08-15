# Demo Script

Target length: 1-2 minutes.

1. Open the live demo and show the contract status cards.
2. Connect Freighter on Stellar testnet.
3. Show deployed contract ID and current balance.
4. Deposit a small amount from the parent account.
5. Point out the token transfer event and piggybank deposit event.
6. Open the savings plan controls and show parent-only actions.
7. Open the pause/resume control and explain guardian emergency access.
8. Show GitHub Actions CI and Pages deployment runs.
9. Show local test output: contract tests and frontend tests passing.
10. Close with the deployment and transaction hashes from `docs/DEPLOYMENT.md`.

Submission notes to mention:

- Advanced contract logic: guardian, pause, goal, monthly cap, typed errors.
- Inter-contract communication: SAC token transfer from the piggybank contract.
- Event streaming: frontend polls recent contract events from Soroban RPC.
- CI/CD: GitHub Actions runs checks and deploys the frontend.
