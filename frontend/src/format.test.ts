import { describe, expect, it } from 'vitest'

import {
  dateInputToTimestamp,
  formatRemainingSeconds,
  futureDateInput,
  isPositiveAmount,
  shortenAddress,
  unknownErrorMessage,
} from './format'

describe('format helpers', () => {
  it('shortens long Stellar identifiers', () => {
    expect(shortenAddress('GABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890', 4)).toBe('GABC...7890')
  })

  it('converts date input to a unix timestamp string', () => {
    expect(dateInputToTimestamp('2026-12-31')).toMatch(/^[0-9]+$/)
  })

  it('formats remaining lock time with useful units', () => {
    expect(formatRemainingSeconds(90_000)).toBe('1 gun 1 saat')
    expect(formatRemainingSeconds(0)).toBe('Kilit acildi')
  })

  it('validates positive numeric amounts', () => {
    expect(isPositiveAmount('12')).toBe(true)
    expect(isPositiveAmount('0')).toBe(false)
    expect(isPositiveAmount('abc')).toBe(false)
  })

  it('normalizes unknown errors into user-facing text', () => {
    expect(unknownErrorMessage(new Error('boom'))).toBe('boom')
  })

  it('creates browser-safe future date input values', () => {
    expect(futureDateInput(1)).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
