/**
 * Early retirement bridge-phase calculator (Vorruhestand / Überbrückungsphase).
 *
 * Models two distinct withdrawal phases:
 * 1. Bridge phase (earlyRetirementAge <= age < pensionOnsetAge):
 *    Higher portfolio withdrawal covering net living expenses plus voluntary
 *    GKV/PV health & long-term care insurance premiums.
 * 2. Post-pension phase (pensionOnsetAge <= age < endAge):
 *    Lower portfolio withdrawal covering only the remaining gap after
 *    expected net statutory pension income.
 *
 * All calculations are deterministic and pure.
 */

const roundCents = (value: number): number => Math.round(value * 100) / 100

export type BridgePhaseType = 'bridge' | 'post_pension'

export interface BridgePhaseInput {
  /** Starting portfolio value at early retirement age in EUR */
  startingPortfolio: number
  /** Age at early retirement (e.g. 58) */
  earlyRetirementAge: number
  /** Age when statutory pension begins (e.g. 67) */
  pensionOnsetAge: number
  /** Planning horizon end age (e.g. 90) */
  endAge: number
  /** Expected annual portfolio return in percent p.a. (e.g. 5.0) */
  expectedReturnPercent: number
  /** Monthly net spending need in EUR */
  monthlyNetSpending: number
  /** Monthly voluntary GKV/PV premium during bridge phase in EUR */
  monthlyVoluntaryGkvPv: number
  /** Expected monthly net statutory pension from pension onset in EUR */
  monthlyNetStatutoryPension: number
  /** Effective tax rate on positive portfolio gains in percent (0..100) */
  gainsTaxRatePercent: number
}

export interface BridgePhaseYearEntry {
  age: number
  phase: BridgePhaseType
  startPortfolio: number
  grossReturn: number
  taxAmount: number
  netReturn: number
  targetWithdrawal: number
  actualWithdrawal: number
  shortfall: number
  pensionIncome: number
  gkvPvCost: number
  endPortfolio: number
}

export interface BridgePhaseResult {
  bridgeYears: number
  bridgeAnnualWithdrawal: number
  postPensionAnnualWithdrawal: number
  portfolioAtPensionOnset: number
  finalPortfolioAtEndAge: number
  survivedFullHorizon: boolean
  depletionAge: number | null
  yearlyBreakdown: BridgePhaseYearEntry[]
}

function assertNonNegativeFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a finite number of at least 0`)
  }
}

function validateAges(input: BridgePhaseInput): void {
  const { earlyRetirementAge, pensionOnsetAge, endAge } = input
  if (!Number.isInteger(earlyRetirementAge) || earlyRetirementAge < 18) {
    throw new Error('earlyRetirementAge must be an integer of at least 18')
  }
  if (!Number.isInteger(pensionOnsetAge) || pensionOnsetAge < earlyRetirementAge) {
    throw new Error('pensionOnsetAge must be an integer >= earlyRetirementAge')
  }
  if (!Number.isInteger(endAge) || endAge < pensionOnsetAge) {
    throw new Error('endAge must be an integer >= pensionOnsetAge')
  }
}

function validateInput(input: BridgePhaseInput): void {
  assertNonNegativeFinite(input.startingPortfolio, 'startingPortfolio')
  assertNonNegativeFinite(input.monthlyNetSpending, 'monthlyNetSpending')
  assertNonNegativeFinite(input.monthlyVoluntaryGkvPv, 'monthlyVoluntaryGkvPv')
  assertNonNegativeFinite(input.monthlyNetStatutoryPension, 'monthlyNetStatutoryPension')
  validateAges(input)

  if (!Number.isFinite(input.expectedReturnPercent) || input.expectedReturnPercent < -100) {
    throw new Error('expectedReturnPercent must be a finite number >= -100')
  }
  if (!Number.isFinite(input.gainsTaxRatePercent) || input.gainsTaxRatePercent < 0 || input.gainsTaxRatePercent > 100) {
    throw new Error('gainsTaxRatePercent must be between 0 and 100')
  }
}

function simulateSingleYear(
  age: number,
  startPortfolio: number,
  input: BridgePhaseInput,
  bridgeAnnualWithdrawal: number,
  postPensionAnnualWithdrawal: number,
): BridgePhaseYearEntry {
  const isBridge = age < input.pensionOnsetAge
  const phase: BridgePhaseType = isBridge ? 'bridge' : 'post_pension'
  const targetWithdrawal = isBridge ? bridgeAnnualWithdrawal : postPensionAnnualWithdrawal
  const pensionIncome = isBridge ? 0 : roundCents(input.monthlyNetStatutoryPension * 12)
  const gkvPvCost = isBridge ? roundCents(input.monthlyVoluntaryGkvPv * 12) : 0

  const grossReturn = roundCents(startPortfolio * (input.expectedReturnPercent / 100))
  const taxAmount = grossReturn > 0 ? roundCents(grossReturn * (input.gainsTaxRatePercent / 100)) : 0
  const netReturn = roundCents(grossReturn - taxAmount)
  const available = Math.max(0, roundCents(startPortfolio + netReturn))
  const actualWithdrawal = roundCents(Math.min(available, targetWithdrawal))
  const shortfall = roundCents(Math.max(0, targetWithdrawal - available))
  const endPortfolio = roundCents(Math.max(0, available - actualWithdrawal))

  return {
    age,
    phase,
    startPortfolio,
    grossReturn,
    taxAmount,
    netReturn,
    targetWithdrawal,
    actualWithdrawal,
    shortfall,
    pensionIncome,
    gkvPvCost,
    endPortfolio,
  }
}

/**
 * Simulates early retirement bridge-phase and post-pension portfolio withdrawals.
 */
export function simulateBridgePhase(input: BridgePhaseInput): BridgePhaseResult {
  validateInput(input)

  const bridgeYears = input.pensionOnsetAge - input.earlyRetirementAge
  const bridgeAnnualWithdrawal = roundCents((input.monthlyNetSpending + input.monthlyVoluntaryGkvPv) * 12)
  const postPensionMonthlyGap = Math.max(0, input.monthlyNetSpending - input.monthlyNetStatutoryPension)
  const postPensionAnnualWithdrawal = roundCents(postPensionMonthlyGap * 12)

  const yearlyBreakdown: BridgePhaseYearEntry[] = []
  let currentPortfolio = roundCents(input.startingPortfolio)
  let portfolioAtPensionOnset = currentPortfolio
  let depletionAge: number | null = null

  for (let age = input.earlyRetirementAge; age < input.endAge; age += 1) {
    if (age === input.pensionOnsetAge) {
      portfolioAtPensionOnset = currentPortfolio
    }

    const entry = simulateSingleYear(
      age,
      currentPortfolio,
      input,
      bridgeAnnualWithdrawal,
      postPensionAnnualWithdrawal,
    )
    yearlyBreakdown.push(entry)
    currentPortfolio = entry.endPortfolio

    if (depletionAge === null && entry.endPortfolio === 0 && entry.targetWithdrawal > 0) {
      depletionAge = age
    }
  }

  if (input.pensionOnsetAge === input.endAge) {
    portfolioAtPensionOnset = currentPortfolio
  }

  return {
    bridgeYears,
    bridgeAnnualWithdrawal,
    postPensionAnnualWithdrawal,
    portfolioAtPensionOnset,
    finalPortfolioAtEndAge: currentPortfolio,
    survivedFullHorizon: depletionAge === null,
    depletionAge,
    yearlyBreakdown,
  }
}
