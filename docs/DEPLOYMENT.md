# Deployment

## Current Testnet Deployment

- Contract ID: `CAM6ZMYRADBDNBCMITB5NP2JSE6ZPKPEBIXD73ARVMZLXQZW66DNPKPA`
- WASM hash: `f1ce00ed2261028b4188ed85b4bb4548770f00c6fa50951a672cb6dcc276e4fb`
- Native SAC token ID: `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`
- Parent / guardian: `GDZ3G4V5YVB2766LUXAXBUVOMWSXP552FWTKSIOA7DVIH2YST3NDPG6G`
- Beneficiary: `GDEKKDYL4VIXVKV47BZYEUN4726P4EVCCHQF5C5DS5JG7MISQEOTOAMT`

## Transaction Evidence

- WASM upload: `244cd380aea06768dd34a12d2b690f26a48c44cbdd7fbecd1b3f1aab9b9731b6`
- Contract deploy: `61fe2652233eddf443891c5b8b4cfcc917030c4810a6ef1a349c7da374216576`
- Initialize interaction: `f5e1b89107a67fbd92474353c5efaf7232849a4508878e3390922c905f8c7814`
- Deposit interaction: `c0ebf16dbc017e6ef03a26daabfda52bd76071f40cdf3eea9be744a1fd704d2e`

## Live Demo

GitHub Pages workflow deploys the frontend to:

`https://emeltasocak19.github.io/Stellar-Bootcamp-Cocuk-Kumbarasi/`

The workflow sets:

- `VITE_CONTRACT_ID=CAM6ZMYRADBDNBCMITB5NP2JSE6ZPKPEBIXD73ARVMZLXQZW66DNPKPA`
- `VITE_RPC_URL=https://soroban-testnet.stellar.org`

## Local Deployment Commands

```bash
./scripts/build-contract.sh
./scripts/deploy-contract.sh
```

Initialize a fresh deployment:

```bash
CONTRACT_ID=<NEW_CONTRACT_ID> \
TOKEN_CONTRACT=CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC \
BENEFICIARY=<BENEFICIARY_PUBLIC_KEY> \
PARENT=<PARENT_PUBLIC_KEY> \
UNLOCK_TIMESTAMP=<FUTURE_UNIX_TIMESTAMP> \
GOAL_AMOUNT=100000000 \
MONTHLY_LIMIT=50000000 \
./scripts/initialize-contract.sh
```
