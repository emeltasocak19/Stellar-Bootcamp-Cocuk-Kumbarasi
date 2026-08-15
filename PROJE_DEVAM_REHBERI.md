# Proje Devam Rehberi

## Guncel Durum

- Level 3 kontrati testnet'e deploy edildi.
- Frontend yeni kontrat ID'sine baglandi.
- Contract ve frontend testleri eklendi.
- CI/CD ve GitHub Pages workflow'lari hazirlandi.

## Guncel Testnet Bilgileri

- Contract ID: `CAM6ZMYRADBDNBCMITB5NP2JSE6ZPKPEBIXD73ARVMZLXQZW66DNPKPA`
- Native SAC token ID: `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`
- Initialize tx: `f5e1b89107a67fbd92474353c5efaf7232849a4508878e3390922c905f8c7814`
- Deposit tx: `c0ebf16dbc017e6ef03a26daabfda52bd76071f40cdf3eea9be744a1fd704d2e`
- Live demo URL: `https://emeltasocak19.github.io/Stellar-Bootcamp-Cocuk-Kumbarasi/`

## Yerel Kontrol

```bash
./scripts/verify-submission.sh
```

Bu komut sirayla contract testlerini, contract WASM build'ini, frontend lint
kontrolunu, frontend testlerini ve frontend production build'ini calistirir.

## Yeni Deploy Akisi

```bash
./scripts/build-contract.sh
./scripts/deploy-contract.sh
```

Yeni kontrati initialize etmek icin:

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

## Submission Icin

- `docs/SUBMISSION_CHECKLIST.md` dosyasini kontrol et.
- Demo videosu icin `docs/DEMO_SCRIPT.md` akisini kullan.
- GitHub Actions ekran goruntusu icin `CI` ve `Deploy Frontend` workflow'larini ac.
- Test ciktilari icin `docs/TESTING.md` dosyasindaki komutlari kullan.
