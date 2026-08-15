# Orange Belt Submission Checklist

## Required Evidence

- Public repository: `https://github.com/emeltasocak19/Stellar-Bootcamp-Cocuk-Kumbarasi`
- Live demo: `https://emeltasocak19.github.io/Stellar-Bootcamp-Cocuk-Kumbarasi/`
- Contract deployment address: `CAM6ZMYRADBDNBCMITB5NP2JSE6ZPKPEBIXD73ARVMZLXQZW66DNPKPA`
- Contract interaction hash: `c0ebf16dbc017e6ef03a26daabfda52bd76071f40cdf3eea9be744a1fd704d2e`
- Initialize hash: `f5e1b89107a67fbd92474353c5efaf7232849a4508878e3390922c905f8c7814`
- Demo video script: `docs/DEMO_SCRIPT.md`

## Requirement Mapping

- Advanced smart contract development: custom error codes, typed storage,
  guardian role, pause/resume, goal and monthly contribution cap.
- Inter-contract communication: `deposit` and `withdraw` call the Stellar Asset
  Contract token interface.
- Event streaming and real-time updates: contract emits events; frontend polls
  Soroban RPC for recent events.
- CI/CD pipeline setup: `.github/workflows/ci.yml`.
- Smart contract deployment workflow: `scripts/build-contract.sh`,
  `scripts/deploy-contract.sh`, and `scripts/initialize-contract.sh`.
- Mobile responsive frontend: dashboard CSS includes tablet and mobile layouts.
- Error handling and loading states: transaction runner centralizes success,
  error, disabled, and busy states.
- Contract tests: `cargo test` includes 6 passing tests.
- Frontend tests: `npm test` includes 7 passing tests.
- Production-ready practices: build artifacts ignored, overflow checks enabled,
  env example, deployment docs, and verification script.

## Screenshots To Attach

- Mobile responsive UI at the live demo URL.
- GitHub Actions CI run for `CI`.
- GitHub Actions deployment run for `Deploy Frontend`.
- Local or CI test output showing contract and frontend tests passing.
