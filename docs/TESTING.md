# Testing

## Commands

Run everything:

```bash
./scripts/verify-submission.sh
```

Run contract tests only:

```bash
cd child_piggybank
cargo test
```

Run frontend checks only:

```bash
cd frontend
npm run lint
npm test
npm run build
```

## Latest Local Results

- Contract tests: `6 passed`
- Frontend tests: `7 passed`
- Frontend lint: passed
- Frontend production build: passed
- Contract WASM build: passed

## Covered Contract Cases

- Plan initialization and role getters.
- Token deposit with contributor and total tracking.
- Monthly limit rejection.
- Guardian pause/resume.
- Beneficiary withdrawal after unlock.
- Parent updates for guardian, plan, and lock timestamp.

## Covered Frontend Cases

- Wallet-first dashboard render.
- Address shortening.
- Date-to-timestamp conversion.
- Lock remaining time formatting.
- Positive amount validation.
- Error message normalization.
