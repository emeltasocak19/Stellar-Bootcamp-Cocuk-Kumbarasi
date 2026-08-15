import { StrKey } from '@stellar/stellar-sdk'

export function shortenAddress(address: string, visible = 6): string {
  if (!address) return '-'
  if (address.length <= visible * 2 + 3) return address
  return `${address.slice(0, visible)}...${address.slice(-visible)}`
}

export function formatDateTime(timestamp: number): string {
  if (!timestamp) return 'Ayarlanmadi'
  return new Intl.DateTimeFormat('tr-TR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp * 1000))
}

export function formatRemainingSeconds(seconds: number): string {
  if (seconds <= 0) return 'Kilit acildi'

  const days = Math.floor(seconds / 86_400)
  const hours = Math.floor((seconds % 86_400) / 3_600)
  const minutes = Math.floor((seconds % 3_600) / 60)

  if (days > 0) return `${days} gun ${hours} saat`
  if (hours > 0) return `${hours} saat ${minutes} dk`
  return `${minutes} dk`
}

export function dateInputToTimestamp(value: string): string {
  if (!value) return ''
  const date = new Date(`${value}T12:00:00`)
  if (Number.isNaN(date.getTime())) return ''
  return Math.floor(date.getTime() / 1000).toString()
}

export function futureDateInput(years: number): string {
  const date = new Date()
  date.setFullYear(date.getFullYear() + years)
  return date.toISOString().slice(0, 10)
}

export function isPositiveAmount(value: string): boolean {
  const amount = Number(value)
  return Number.isFinite(amount) && amount > 0
}

export function isValidStellarAddress(value: string): boolean {
  return StrKey.isValidEd25519PublicKey(value) || StrKey.isValidContract(value)
}

export function unknownErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message?: unknown }).message
    if (typeof message === 'string') return message
  }
  return 'Bilinmeyen hata'
}
