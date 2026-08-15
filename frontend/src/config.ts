import { Networks } from '@stellar/stellar-sdk'

export const STELLAR_CONFIG = {
  contractId:
    import.meta.env.VITE_CONTRACT_ID ??
    'CAM6ZMYRADBDNBCMITB5NP2JSE6ZPKPEBIXD73ARVMZLXQZW66DNPKPA',
  networkPassphrase: Networks.TESTNET,
  networkName: 'testnet',
  rpcUrl: import.meta.env.VITE_RPC_URL ?? 'https://soroban-testnet.stellar.org',
  explorerBaseUrl: 'https://stellar.expert/explorer/testnet',
}

export const MINUTE_MS = 60_000
