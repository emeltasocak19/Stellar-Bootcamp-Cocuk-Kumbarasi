import {
  Contract,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  type xdr,
} from '@stellar/stellar-sdk'

import { STELLAR_CONFIG } from './config'
import { signWithFreighter } from './freighter'

const BASE_FEE = '1000000'
const EVENT_LOOKBACK_LEDGERS = 4_000

const contract = new Contract(STELLAR_CONFIG.contractId)
const server = new rpc.Server(STELLAR_CONFIG.rpcUrl)

export type ContractInfo = {
  abiVersion: 'extended' | 'legacy' | 'unknown'
  initialized: boolean
  token: string
  beneficiary: string
  parent: string
  guardian: string
  unlockTimestamp: number
  timeRemaining: number
  balance: string
  goalAmount: string
  monthlyLimit: string
  totalDeposited: string
  paused: boolean
  goalReached: boolean
  tokenSymbol: string
  tokenDecimals: number
  updatedAt: string
}

export type TransactionSummary = {
  hash: string
  status: string
}

export type StreamEvent = {
  id: string
  ledger: number
  ledgerClosedAt: string
  txHash: string
  topics: string[]
  value: string
}

export const emptyContractInfo: ContractInfo = {
  abiVersion: 'unknown',
  initialized: false,
  token: '',
  beneficiary: '',
  parent: '',
  guardian: '',
  unlockTimestamp: 0,
  timeRemaining: 0,
  balance: '0',
  goalAmount: '0',
  monthlyLimit: '0',
  totalDeposited: '0',
  paused: false,
  goalReached: false,
  tokenSymbol: 'TOKEN',
  tokenDecimals: 7,
  updatedAt: '',
}

export const scAddress = (value: string): xdr.ScVal => nativeToScVal(value, { type: 'address' })
export const scI128 = (value: string): xdr.ScVal => nativeToScVal(BigInt(value), { type: 'i128' })
export const scU64 = (value: string): xdr.ScVal => nativeToScVal(BigInt(value), { type: 'u64' })
export const scBool = (value: boolean): xdr.ScVal => nativeToScVal(value)

function toDisplay(value: unknown, fallback = ''): string {
  if (typeof value === 'bigint') return value.toString()
  if (typeof value === 'number') return value.toString()
  if (typeof value === 'string') return value
  if (value === null || value === undefined) return fallback
  return String(value)
}

function toNumber(value: unknown): number {
  if (typeof value === 'bigint') return Number(value)
  if (typeof value === 'number') return value
  if (typeof value === 'string') return Number(value)
  return 0
}

function stableJson(value: unknown): string {
  if (typeof value === 'bigint') return value.toString()
  if (typeof value === 'string') return value
  if (value === null || value === undefined) return '-'
  return JSON.stringify(value, (_key, entry: unknown) =>
    typeof entry === 'bigint' ? entry.toString() : entry,
  )
}

async function buildTransaction(source: string, method: string, args: xdr.ScVal[] = []) {
  const account = await server.getAccount(source)
  return new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: STELLAR_CONFIG.networkPassphrase,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build()
}

async function readContractValue<T>(
  source: string,
  method: string,
  args: xdr.ScVal[] = [],
): Promise<T> {
  const transaction = await buildTransaction(source, method, args)
  const simulation = await server.simulateTransaction(transaction)

  if (rpc.Api.isSimulationError(simulation)) {
    throw new Error(simulation.error)
  }

  if (!rpc.Api.isSimulationSuccess(simulation) || !simulation.result) {
    throw new Error(`${method} sonucu okunamadi`)
  }

  return scValToNative(simulation.result.retval) as T
}

async function optionalRead<T>(
  source: string,
  method: string,
  fallback: T,
  args: xdr.ScVal[] = [],
): Promise<T> {
  try {
    return await readContractValue<T>(source, method, args)
  } catch {
    return fallback
  }
}

export async function loadContractInfo(source: string): Promise<ContractInfo> {
  const updatedAt = new Date().toISOString()

  let initialized = await optionalRead<boolean>(source, 'is_initialized', false)
  let abiVersion: ContractInfo['abiVersion'] = initialized ? 'extended' : 'unknown'

  if (!initialized) {
    const legacyToken = await optionalRead<string>(source, 'get_token', '')
    initialized = legacyToken.length > 0
    abiVersion = initialized ? 'legacy' : 'unknown'
  }

  if (!initialized) {
    return { ...emptyContractInfo, updatedAt }
  }

  const [
    token,
    beneficiary,
    parent,
    guardian,
    unlockTimestamp,
    balance,
    goalAmount,
    monthlyLimit,
    totalDeposited,
    paused,
    goalReached,
    timeRemaining,
    tokenSymbol,
    tokenDecimals,
  ] = await Promise.all([
    optionalRead<unknown>(source, 'get_token', ''),
    optionalRead<unknown>(source, 'get_beneficiary', ''),
    optionalRead<unknown>(source, 'get_parent', ''),
    optionalRead<unknown>(source, 'get_guardian', ''),
    optionalRead<unknown>(source, 'get_unlock_timestamp', 0),
    optionalRead<unknown>(source, 'balance', 0),
    optionalRead<unknown>(source, 'get_goal_amount', 0),
    optionalRead<unknown>(source, 'get_monthly_limit', 0),
    optionalRead<unknown>(source, 'get_total_deposited', 0),
    optionalRead<boolean>(source, 'is_paused', false),
    optionalRead<boolean>(source, 'is_goal_reached', false),
    optionalRead<unknown>(source, 'time_remaining', 0),
    optionalRead<unknown>(source, 'token_symbol', 'TOKEN'),
    optionalRead<unknown>(source, 'token_decimals', 7),
  ])

  return {
    abiVersion,
    initialized,
    token: toDisplay(token),
    beneficiary: toDisplay(beneficiary),
    parent: toDisplay(parent),
    guardian: toDisplay(guardian),
    unlockTimestamp: toNumber(unlockTimestamp),
    timeRemaining: toNumber(timeRemaining),
    balance: toDisplay(balance, '0'),
    goalAmount: toDisplay(goalAmount, '0'),
    monthlyLimit: toDisplay(monthlyLimit, '0'),
    totalDeposited: toDisplay(totalDeposited, '0'),
    paused,
    goalReached,
    tokenSymbol: toDisplay(tokenSymbol, 'TOKEN'),
    tokenDecimals: toNumber(tokenDecimals),
    updatedAt,
  }
}

export async function invokeContract(
  source: string,
  method: string,
  args: xdr.ScVal[] = [],
): Promise<TransactionSummary> {
  const transaction = await buildTransaction(source, method, args)
  const simulation = await server.simulateTransaction(
    transaction,
    undefined,
    'record_allow_nonroot',
  )

  if (rpc.Api.isSimulationError(simulation)) {
    throw new Error(simulation.error)
  }

  const prepared = rpc.assembleTransaction(transaction, simulation).build()
  const signedXdr = await signWithFreighter(prepared.toXDR(), source)
  const signedTransaction = TransactionBuilder.fromXDR(
    signedXdr,
    STELLAR_CONFIG.networkPassphrase,
  )
  const submitted = await server.sendTransaction(signedTransaction)

  if (submitted.status === 'ERROR') {
    throw new Error(submitted.errorResult?.toXDR('base64') ?? 'Transaction rejected by RPC')
  }

  return {
    hash: submitted.hash,
    status: submitted.status,
  }
}

export async function loadRecentEvents(): Promise<StreamEvent[]> {
  const latest = await server.getLatestLedger()
  const startLedger = Math.max(1, latest.sequence - EVENT_LOOKBACK_LEDGERS)
  const response = await server.getEvents({
    startLedger,
    endLedger: latest.sequence,
    filters: [{ type: 'contract', contractIds: [STELLAR_CONFIG.contractId] }],
    limit: 8,
  })

  return response.events
    .map((event) => ({
      id: event.id,
      ledger: event.ledger,
      ledgerClosedAt: event.ledgerClosedAt,
      txHash: event.txHash,
      topics: event.topic.map((topic) => toDisplay(scValToNative(topic))),
      value: stableJson(scValToNative(event.value)),
    }))
    .reverse()
}

export function txExplorerUrl(hash: string): string {
  return `${STELLAR_CONFIG.explorerBaseUrl}/tx/${hash}`
}
