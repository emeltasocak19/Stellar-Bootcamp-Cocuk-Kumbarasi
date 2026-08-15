import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import App from './App'

vi.mock('./freighter', () => ({
  getStoredWallet: vi.fn(() => Promise.resolve(null)),
  requestWalletAccess: vi.fn(),
}))

vi.mock('./stellar', () => ({
  emptyContractInfo: {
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
  },
  invokeContract: vi.fn(),
  loadContractInfo: vi.fn(),
  loadRecentEvents: vi.fn(() => Promise.resolve([])),
  scAddress: vi.fn(),
  scBool: vi.fn(),
  scI128: vi.fn(),
  scU64: vi.fn(),
  txExplorerUrl: (hash: string) => `https://example.test/${hash}`,
}))

describe('App', () => {
  it('renders the wallet-first dashboard shell', async () => {
    render(<App />)

    expect(await screen.findByText('Freighter cüzdani gerekli')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Cocuk Kumbarasi' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Freighter Bagla/ })).toHaveLength(2)
  })
})
