import {
  getAddress,
  isAllowed,
  isConnected,
  requestAccess,
  signTransaction,
} from '@stellar/freighter-api'

import { STELLAR_CONFIG } from './config'

type FreighterErrorResult = {
  error?: unknown
}

function freighterMessage(result: FreighterErrorResult): string {
  const error = result.error
  if (typeof error === 'string') return error
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message?: unknown }).message
    if (typeof message === 'string') return message
  }
  return 'Freighter islemi tamamlanamadi'
}

export async function getStoredWallet(): Promise<string | null> {
  const connection = await isConnected()
  if (connection.error || !connection.isConnected) return null

  const allowed = await isAllowed()
  if (allowed.error || !allowed.isAllowed) return null

  const result = await getAddress()
  if (result.error || !result.address) return null
  return result.address
}

export async function requestWalletAccess(): Promise<string> {
  const connection = await isConnected()
  if (connection.error || !connection.isConnected) {
    throw new Error('Freighter eklentisi bulunamadi. Lutfen Freighter kurup Testnet agini acin.')
  }

  const result = await requestAccess()
  if (result.error || !result.address) {
    throw new Error(freighterMessage(result))
  }

  return result.address
}

export async function signWithFreighter(transactionXdr: string, address: string): Promise<string> {
  const result = await signTransaction(transactionXdr, {
    address,
    networkPassphrase: STELLAR_CONFIG.networkPassphrase,
  })

  if (result.error || !result.signedTxXdr) {
    throw new Error(freighterMessage(result))
  }

  return result.signedTxXdr
}
