import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  Clock,
  ExternalLink,
  Lock,
  Pause,
  PiggyBank,
  Play,
  RefreshCw,
  Send,
  Settings,
  ShieldCheck,
  Unlock,
  Wallet,
} from 'lucide-react'

import './App.css'
import { MINUTE_MS, STELLAR_CONFIG } from './config'
import { getStoredWallet, requestWalletAccess } from './freighter'
import {
  emptyContractInfo,
  invokeContract,
  loadContractInfo,
  loadRecentEvents,
  scAddress,
  scBool,
  scI128,
  scU64,
  txExplorerUrl,
  type ContractInfo,
  type StreamEvent,
  type TransactionSummary,
} from './stellar'
import {
  dateInputToTimestamp,
  formatDateTime,
  formatRemainingSeconds,
  futureDateInput,
  isPositiveAmount,
  isValidStellarAddress,
  shortenAddress,
  unknownErrorMessage,
} from './format'

type BusyAction =
  | 'wallet'
  | 'refresh'
  | 'initialize'
  | 'deposit'
  | 'extend'
  | 'withdraw'
  | 'plan'
  | 'guardian'
  | 'pause'
  | null

type Notice = {
  tone: 'success' | 'error' | 'info'
  text: string
}

const defaultInitDate = futureDateInput(1)

function App() {
  const [walletAddress, setWalletAddress] = useState('')
  const [busyAction, setBusyAction] = useState<BusyAction>('wallet')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [contractInfo, setContractInfo] = useState<ContractInfo>(emptyContractInfo)
  const [events, setEvents] = useState<StreamEvent[]>([])
  const [lastTx, setLastTx] = useState<TransactionSummary | null>(null)

  const [initToken, setInitToken] = useState('')
  const [initBeneficiary, setInitBeneficiary] = useState('')
  const [initParent, setInitParent] = useState('')
  const [initGuardian, setInitGuardian] = useState('')
  const [initUnlockDate, setInitUnlockDate] = useState(defaultInitDate)
  const [initGoalAmount, setInitGoalAmount] = useState('1000')
  const [initMonthlyLimit, setInitMonthlyLimit] = useState('250')

  const [depositAmount, setDepositAmount] = useState('')
  const [newUnlockDate, setNewUnlockDate] = useState(futureDateInput(2))
  const [planGoalAmount, setPlanGoalAmount] = useState('1000')
  const [planMonthlyLimit, setPlanMonthlyLimit] = useState('250')
  const [nextGuardian, setNextGuardian] = useState('')

  const isBusy = busyAction !== null
  const connected = walletAddress.length > 0

  const remainingSeconds = useMemo(() => {
    if (contractInfo.timeRemaining > 0) return contractInfo.timeRemaining
    if (!contractInfo.unlockTimestamp) return 0
    return Math.max(0, contractInfo.unlockTimestamp - Math.floor(Date.now() / 1000))
  }, [contractInfo.timeRemaining, contractInfo.unlockTimestamp])

  const unlocked = contractInfo.initialized && remainingSeconds <= 0
  const isParent = connected && walletAddress === contractInfo.parent
  const isGuardian =
    connected && contractInfo.guardian.length > 0 && walletAddress === contractInfo.guardian
  const isBeneficiary = connected && walletAddress === contractInfo.beneficiary
  const canOperatePause = isParent || isGuardian
  const goalNumber = Number(contractInfo.goalAmount)
  const totalNumber = Number(contractInfo.totalDeposited)
  const progress = goalNumber > 0 ? Math.min(100, (totalNumber / goalNumber) * 100) : 0

  const refreshContract = useCallback(
    async (silent = false) => {
      if (!walletAddress) return

      try {
        if (!silent) setBusyAction('refresh')
        const [info, recentEvents] = await Promise.all([
          loadContractInfo(walletAddress),
          loadRecentEvents().catch(() => []),
        ])
        setContractInfo(info)
        setEvents(recentEvents)
        if (!silent) setNotice({ tone: 'success', text: 'Kontrat bilgileri guncellendi' })
      } catch (error) {
        setNotice({ tone: 'error', text: unknownErrorMessage(error) })
      } finally {
        if (!silent) setBusyAction(null)
      }
    },
    [walletAddress],
  )

  useEffect(() => {
    let alive = true

    getStoredWallet()
      .then((storedWallet) => {
        if (!alive) return
        if (storedWallet) {
          setWalletAddress(storedWallet)
          setInitParent(storedWallet)
          setInitGuardian(storedWallet)
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setBusyAction(null)
      })

    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!walletAddress) return undefined

    refreshContract(true)
    const timer = window.setInterval(() => {
      refreshContract(true)
    }, MINUTE_MS / 4)

    return () => window.clearInterval(timer)
  }, [refreshContract, walletAddress])

  const connectWallet = async () => {
    try {
      setBusyAction('wallet')
      setNotice(null)
      const address = await requestWalletAccess()
      setWalletAddress(address)
      setInitParent(address)
      setInitGuardian(address)
      setNotice({ tone: 'success', text: 'Freighter cüzdani baglandi' })
    } catch (error) {
      setNotice({ tone: 'error', text: unknownErrorMessage(error) })
    } finally {
      setBusyAction(null)
    }
  }

  const disconnectWallet = () => {
    setWalletAddress('')
    setContractInfo(emptyContractInfo)
    setEvents([])
    setLastTx(null)
    setNotice({ tone: 'info', text: 'Cüzdan baglantisi kapatildi' })
  }

  const runTransaction = async (
    action: Exclude<BusyAction, null | 'wallet' | 'refresh'>,
    method: string,
    args: Parameters<typeof invokeContract>[2],
    successMessage: string,
  ) => {
    if (!walletAddress) {
      setNotice({ tone: 'error', text: 'Once cüzdan baglayin' })
      return
    }

    try {
      setBusyAction(action)
      setNotice(null)
      const result = await invokeContract(walletAddress, method, args)
      setLastTx(result)
      setNotice({ tone: 'success', text: successMessage })
      await refreshContract(true)
    } catch (error) {
      setNotice({ tone: 'error', text: unknownErrorMessage(error) })
    } finally {
      setBusyAction(null)
    }
  }

  const initializeContract = () => {
    const unlockTimestamp = dateInputToTimestamp(initUnlockDate)
    runTransaction(
      'initialize',
      'initialize_with_plan',
      [
        scAddress(initToken),
        scAddress(initBeneficiary),
        scAddress(initParent),
        scAddress(initGuardian),
        scU64(unlockTimestamp),
        scI128(initGoalAmount || '0'),
        scI128(initMonthlyLimit || '0'),
      ],
      'Kumbara initialize islemi gonderildi',
    )
  }

  const deposit = () => {
    runTransaction(
      'deposit',
      'deposit',
      [scAddress(walletAddress), scI128(depositAmount)],
      'Para yatirma islemi gonderildi',
    )
    setDepositAmount('')
  }

  const extendLock = () => {
    runTransaction(
      'extend',
      'extend_lock',
      [scU64(dateInputToTimestamp(newUnlockDate))],
      'Kilit uzatma islemi gonderildi',
    )
  }

  const withdraw = () => {
    runTransaction(
      'withdraw',
      'withdraw',
      [scAddress(walletAddress)],
      'Para cekme islemi gonderildi',
    )
  }

  const updatePlan = () => {
    runTransaction(
      'plan',
      'configure_plan',
      [scI128(planGoalAmount || '0'), scI128(planMonthlyLimit || '0')],
      'Tasarruf plani guncellendi',
    )
  }

  const updateGuardian = () => {
    runTransaction(
      'guardian',
      'set_guardian',
      [scAddress(nextGuardian)],
      'Guardian adresi guncellendi',
    )
  }

  const setPaused = (paused: boolean) => {
    runTransaction(
      'pause',
      'set_paused',
      [scAddress(walletAddress), scBool(paused)],
      paused ? 'Kontrat duraklatildi' : 'Kontrat devam ettirildi',
    )
  }

  const initFormReady =
    isValidStellarAddress(initToken) &&
    isValidStellarAddress(initBeneficiary) &&
    isValidStellarAddress(initParent) &&
    isValidStellarAddress(initGuardian) &&
    dateInputToTimestamp(initUnlockDate).length > 0 &&
    Number(initGoalAmount || '0') >= 0 &&
    Number(initMonthlyLimit || '0') >= 0

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark">
            <PiggyBank size={24} aria-hidden="true" />
          </div>
          <div>
            <h1>Cocuk Kumbarasi</h1>
            <p>Stellar Soroban {STELLAR_CONFIG.networkName}</p>
          </div>
        </div>

        <div className="wallet-actions">
          {connected && <span className="wallet-pill">{shortenAddress(walletAddress)}</span>}
          {connected ? (
            <button className="icon-button secondary" onClick={disconnectWallet} type="button">
              <Wallet size={18} aria-hidden="true" />
              Baglantiyi Kes
            </button>
          ) : (
            <button
              className="icon-button primary"
              disabled={busyAction === 'wallet'}
              onClick={connectWallet}
              type="button"
            >
              <Wallet size={18} aria-hidden="true" />
              {busyAction === 'wallet' ? 'Baglaniyor' : 'Freighter Bagla'}
            </button>
          )}
        </div>
      </header>

      <main className="workspace">
        {notice && (
          <div className={`notice ${notice.tone}`} role="status">
            {notice.tone === 'error' ? (
              <AlertTriangle size={18} aria-hidden="true" />
            ) : (
              <BadgeCheck size={18} aria-hidden="true" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        <section className="summary-grid" aria-label="Kontrat ozeti">
          <article className="metric-tile">
            <span>Kontrat</span>
            <strong>{contractInfo.initialized ? 'Hazir' : 'Bekliyor'}</strong>
            <small>{contractInfo.abiVersion === 'legacy' ? 'Legacy ABI' : 'Extended ABI'}</small>
          </article>
          <article className="metric-tile">
            <span>Bakiye</span>
            <strong>{contractInfo.balance}</strong>
            <small>{contractInfo.tokenSymbol}</small>
          </article>
          <article className="metric-tile">
            <span>Hedef</span>
            <strong>{contractInfo.goalReached ? 'Tamam' : `${Math.round(progress)}%`}</strong>
            <small>{contractInfo.totalDeposited} / {contractInfo.goalAmount}</small>
          </article>
          <article className="metric-tile">
            <span>Kilit</span>
            <strong>{unlocked ? 'Acik' : 'Kilitli'}</strong>
            <small>{formatRemainingSeconds(remainingSeconds)}</small>
          </article>
        </section>

        <section className="contract-panel">
          <div className="panel-heading">
            <div>
              <h2>Kontrat Durumu</h2>
              <p>{shortenAddress(STELLAR_CONFIG.contractId, 8)}</p>
            </div>
            <button
              className="icon-button secondary"
              disabled={!connected || isBusy}
              onClick={() => refreshContract()}
              type="button"
            >
              <RefreshCw size={18} aria-hidden="true" />
              Yenile
            </button>
          </div>

          <div className="detail-grid">
            <div>
              <span>Token</span>
              <strong>{shortenAddress(contractInfo.token, 8)}</strong>
            </div>
            <div>
              <span>Parent</span>
              <strong>{shortenAddress(contractInfo.parent, 8)}</strong>
            </div>
            <div>
              <span>Beneficiary</span>
              <strong>{shortenAddress(contractInfo.beneficiary, 8)}</strong>
            </div>
            <div>
              <span>Guardian</span>
              <strong>{shortenAddress(contractInfo.guardian, 8)}</strong>
            </div>
            <div>
              <span>Acil Durum</span>
              <strong>{contractInfo.paused ? 'Duraklatildi' : 'Aktif'}</strong>
            </div>
            <div>
              <span>Kilit Tarihi</span>
              <strong>{formatDateTime(contractInfo.unlockTimestamp)}</strong>
            </div>
          </div>
        </section>

        {!connected && (
          <section className="connect-panel">
            <Wallet size={32} aria-hidden="true" />
            <h2>Freighter cüzdani gerekli</h2>
            <button
              className="icon-button primary"
              disabled={busyAction === 'wallet'}
              onClick={connectWallet}
              type="button"
            >
              <Wallet size={18} aria-hidden="true" />
              Freighter Bagla
            </button>
          </section>
        )}

        {connected && !contractInfo.initialized && (
          <section className="form-panel wide">
            <div className="panel-heading compact">
              <div>
                <h2>Initialize</h2>
                <p>Planli kumbara kurulumu</p>
              </div>
              <Lock size={22} aria-hidden="true" />
            </div>

            <div className="form-grid">
              <label>
                Token Contract
                <input value={initToken} onChange={(event) => setInitToken(event.target.value)} />
              </label>
              <label>
                Beneficiary
                <input
                  value={initBeneficiary}
                  onChange={(event) => setInitBeneficiary(event.target.value)}
                />
              </label>
              <label>
                Parent
                <input value={initParent} onChange={(event) => setInitParent(event.target.value)} />
              </label>
              <label>
                Guardian
                <input
                  value={initGuardian}
                  onChange={(event) => setInitGuardian(event.target.value)}
                />
              </label>
              <label>
                Unlock Date
                <input
                  type="date"
                  value={initUnlockDate}
                  onChange={(event) => setInitUnlockDate(event.target.value)}
                />
              </label>
              <label>
                Goal Amount
                <input
                  min="0"
                  type="number"
                  value={initGoalAmount}
                  onChange={(event) => setInitGoalAmount(event.target.value)}
                />
              </label>
              <label>
                Monthly Limit
                <input
                  min="0"
                  type="number"
                  value={initMonthlyLimit}
                  onChange={(event) => setInitMonthlyLimit(event.target.value)}
                />
              </label>
            </div>

            <button
              className="icon-button primary full-width"
              disabled={!initFormReady || isBusy}
              onClick={initializeContract}
              type="button"
            >
              <ShieldCheck size={18} aria-hidden="true" />
              Initialize
            </button>
          </section>
        )}

        {connected && contractInfo.initialized && (
          <section className="operations-grid">
            <article className="form-panel">
              <div className="panel-heading compact">
                <h2>Deposit</h2>
                <Send size={20} aria-hidden="true" />
              </div>
              <label>
                Amount
                <input
                  min="1"
                  type="number"
                  value={depositAmount}
                  onChange={(event) => setDepositAmount(event.target.value)}
                />
              </label>
              <button
                className="icon-button primary full-width"
                disabled={!isPositiveAmount(depositAmount) || contractInfo.paused || isBusy}
                onClick={deposit}
                type="button"
              >
                <Send size={18} aria-hidden="true" />
                Deposit
              </button>
            </article>

            <article className="form-panel">
              <div className="panel-heading compact">
                <h2>Withdraw</h2>
                {unlocked ? <Unlock size={20} aria-hidden="true" /> : <Lock size={20} aria-hidden="true" />}
              </div>
              <p className="role-line">
                {isBeneficiary ? 'Beneficiary cüzdani bagli' : 'Beneficiary yetkisi bekleniyor'}
              </p>
              <button
                className="icon-button success full-width"
                disabled={!isBeneficiary || !unlocked || isBusy}
                onClick={withdraw}
                type="button"
              >
                <Unlock size={18} aria-hidden="true" />
                Withdraw
              </button>
            </article>

            <article className="form-panel">
              <div className="panel-heading compact">
                <h2>Extend Lock</h2>
                <Clock size={20} aria-hidden="true" />
              </div>
              <label>
                New Unlock Date
                <input
                  type="date"
                  value={newUnlockDate}
                  onChange={(event) => setNewUnlockDate(event.target.value)}
                />
              </label>
              <button
                className="icon-button secondary full-width"
                disabled={!isParent || !dateInputToTimestamp(newUnlockDate) || isBusy}
                onClick={extendLock}
                type="button"
              >
                <Clock size={18} aria-hidden="true" />
                Extend
              </button>
            </article>

            <article className="form-panel">
              <div className="panel-heading compact">
                <h2>Savings Plan</h2>
                <Settings size={20} aria-hidden="true" />
              </div>
              <label>
                Goal Amount
                <input
                  min="0"
                  type="number"
                  value={planGoalAmount}
                  onChange={(event) => setPlanGoalAmount(event.target.value)}
                />
              </label>
              <label>
                Monthly Limit
                <input
                  min="0"
                  type="number"
                  value={planMonthlyLimit}
                  onChange={(event) => setPlanMonthlyLimit(event.target.value)}
                />
              </label>
              <button
                className="icon-button secondary full-width"
                disabled={!isParent || isBusy}
                onClick={updatePlan}
                type="button"
              >
                <Settings size={18} aria-hidden="true" />
                Update Plan
              </button>
            </article>

            <article className="form-panel">
              <div className="panel-heading compact">
                <h2>Guardian</h2>
                <ShieldCheck size={20} aria-hidden="true" />
              </div>
              <label>
                New Guardian
                <input
                  value={nextGuardian}
                  onChange={(event) => setNextGuardian(event.target.value)}
                />
              </label>
              <button
                className="icon-button secondary full-width"
                disabled={!isParent || !isValidStellarAddress(nextGuardian) || isBusy}
                onClick={updateGuardian}
                type="button"
              >
                <ShieldCheck size={18} aria-hidden="true" />
                Set Guardian
              </button>
            </article>

            <article className="form-panel">
              <div className="panel-heading compact">
                <h2>Pause Control</h2>
                <Activity size={20} aria-hidden="true" />
              </div>
              <p className="role-line">
                {canOperatePause ? 'Operator cüzdani bagli' : 'Parent veya guardian bekleniyor'}
              </p>
              <div className="split-actions">
                <button
                  className="icon-button danger"
                  disabled={!canOperatePause || contractInfo.paused || isBusy}
                  onClick={() => setPaused(true)}
                  type="button"
                >
                  <Pause size={18} aria-hidden="true" />
                  Pause
                </button>
                <button
                  className="icon-button success"
                  disabled={!canOperatePause || !contractInfo.paused || isBusy}
                  onClick={() => setPaused(false)}
                  type="button"
                >
                  <Play size={18} aria-hidden="true" />
                  Resume
                </button>
              </div>
            </article>
          </section>
        )}

        <section className="activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Event Stream</h2>
              <p>{contractInfo.updatedAt ? new Date(contractInfo.updatedAt).toLocaleTimeString('tr-TR') : '-'}</p>
            </div>
            <Activity size={22} aria-hidden="true" />
          </div>

          {events.length > 0 ? (
            <div className="event-list">
              {events.map((event) => (
                <article className="event-row" key={event.id}>
                  <div>
                    <strong>{event.topics.join(' / ') || 'contract'}</strong>
                    <span>{event.value}</span>
                  </div>
                  <a href={txExplorerUrl(event.txHash)} rel="noreferrer" target="_blank">
                    <ExternalLink size={16} aria-hidden="true" />
                    {event.ledger}
                  </a>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-state">Event kaydi bekleniyor</p>
          )}
        </section>

        {lastTx && (
          <aside className="tx-toast">
            <div>
              <span>Son islem</span>
              <strong>{lastTx.status}</strong>
            </div>
            <a href={txExplorerUrl(lastTx.hash)} rel="noreferrer" target="_blank">
              <ExternalLink size={16} aria-hidden="true" />
              {shortenAddress(lastTx.hash, 10)}
            </a>
          </aside>
        )}
      </main>
    </div>
  )
}

export default App
