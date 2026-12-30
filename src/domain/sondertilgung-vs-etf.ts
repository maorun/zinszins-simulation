import { DEFAULT_TAX_RATES } from './tax-constants'

export interface SondertilgungVsEtfInput {
  /** Remaining mortgage principal in EUR */
  loanPrincipal: number
  /** Annual mortgage interest rate (Sollzinssatz) in percent, e.g. 3.5 */
  loanInterestRatePercent: number
  /** Regular monthly mortgage payment in EUR */
  monthlyRegularPayment: number
  /** Annual surplus cash available for Sondertilgung or ETF in EUR */
  annualSurplusCash: number
  /** Annual Sondertilgung limit as % of initial loanPrincipal, e.g. 5 */
  annualSondertilgungLimitPercent: number
  /** Expected annual gross ETF return in percent, e.g. 7.0 */
  etfGrossReturnPercent: number
  /** Comparison horizon in years, e.g. 10 */
  horizonYears: number
}

export interface SondertilgungVsEtfYearEntry {
  year: number
  baselineRemainingDebt: number
  sondertilgungRemainingDebt: number
  sondertilgungPaid: number
  cumulativeSavedInterest: number
  etfAfterTaxValue: number
  netAdvantageEuros: number
}

export type SondertilgungVsEtfWinner = 'sondertilgung' | 'etf' | 'tie'

export interface SondertilgungVsEtfResult {
  savedLoanInterest: number
  remainingDebtBaseline: number
  remainingDebtWithSondertilgung: number
  remainingDebtReduction: number
  totalSondertilgungPaid: number
  etfGrossTerminalValue: number
  etfTaxAmount: number
  etfAfterTaxTerminalValue: number
  netAdvantageEuros: number
  winner: SondertilgungVsEtfWinner
  breakEvenEtfGrossReturnPercent: number
  yearlyBreakdown: SondertilgungVsEtfYearEntry[]
}

const EFFECTIVE_ETF_TAX_RATE =
  DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER * (1 - DEFAULT_TAX_RATES.TEILFREISTELLUNGSQUOTE_AKTIEN)

const TIE_THRESHOLD_EUR = 0.01

interface LoanYearStepResult {
  endingBalance: number
  interestPaid: number
  regularPaymentsPaid: number
}

function simulateLoanYear(
  startingBalance: number,
  monthlyRate: number,
  monthlyPayment: number,
): LoanYearStepResult {
  let balance = startingBalance
  let interestPaid = 0
  let regularPaymentsPaid = 0

  for (let month = 0; month < 12; month++) {
    if (balance <= 0) break
    const interest = balance * monthlyRate
    const maxDue = balance + interest
    const actualPayment = Math.min(maxDue, Math.max(0, monthlyPayment))
    const principalPaid = actualPayment - interest
    balance = Math.max(0, balance - principalPaid)
    interestPaid += interest
    regularPaymentsPaid += actualPayment
  }

  return { endingBalance: balance, interestPaid, regularPaymentsPaid }
}

function calculateEtfTaxAndNet(grossValue: number, totalContributions: number): {
  taxAmount: number
  afterTaxValue: number
} {
  const gain = Math.max(0, grossValue - totalContributions)
  const taxAmount = gain * EFFECTIVE_ETF_TAX_RATE
  return {
    taxAmount,
    afterTaxValue: grossValue - taxAmount,
  }
}

function simulateEtfValue(annualContributions: number[], grossReturnPercent: number): {
  grossValue: number
  taxAmount: number
  afterTaxValue: number
} {
  const rate = grossReturnPercent / 100
  let grossValue = 0
  let totalContributions = 0

  for (const contribution of annualContributions) {
    grossValue = grossValue * (1 + rate) + contribution
    totalContributions += contribution
  }

  const { taxAmount, afterTaxValue } = calculateEtfTaxAndNet(grossValue, totalContributions)
  return { grossValue, taxAmount, afterTaxValue }
}

function findBreakEvenEtfReturn(
  annualContributions: number[],
  targetSondertilgungBenefit: number,
): number {
  const totalContributed = annualContributions.reduce((sum, c) => sum + c, 0)
  if (totalContributed <= 0 || targetSondertilgungBenefit <= totalContributed) {
    return 0
  }

  let low = 0
  let high = 50
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2
    const { afterTaxValue } = simulateEtfValue(annualContributions, mid)
    if (afterTaxValue < targetSondertilgungBenefit) {
      low = mid
    } else {
      high = mid
    }
  }

  return (low + high) / 2
}

function determineWinner(netAdvantageEuros: number): SondertilgungVsEtfWinner {
  if (Math.abs(netAdvantageEuros) <= TIE_THRESHOLD_EUR) return 'tie'
  return netAdvantageEuros > 0 ? 'etf' : 'sondertilgung'
}

interface SimulationAccumulator {
  baselineBalance: number
  sonderBalance: number
  baselineInterestTotal: number
  sonderInterestTotal: number
  baselinePaymentsTotal: number
  sonderPaymentsTotal: number
  totalSondertilgungPaid: number
  etfGrossValue: number
  annualContributions: number[]
  yearlyBreakdown: SondertilgungVsEtfYearEntry[]
}

function createInitialAccumulator(principal: number): SimulationAccumulator {
  return {
    baselineBalance: principal,
    sonderBalance: principal,
    baselineInterestTotal: 0,
    sonderInterestTotal: 0,
    baselinePaymentsTotal: 0,
    sonderPaymentsTotal: 0,
    totalSondertilgungPaid: 0,
    etfGrossValue: 0,
    annualContributions: [],
    yearlyBreakdown: [],
  }
}

function stepComparisonYear(
  acc: SimulationAccumulator,
  year: number,
  input: SondertilgungVsEtfInput,
  monthlyRate: number,
  maxAnnualSondertilgung: number,
): void {
  const baseYear = simulateLoanYear(acc.baselineBalance, monthlyRate, input.monthlyRegularPayment)
  const sonderYear = simulateLoanYear(acc.sonderBalance, monthlyRate, input.monthlyRegularPayment)

  acc.baselineBalance = baseYear.endingBalance
  acc.baselineInterestTotal += baseYear.interestPaid
  acc.baselinePaymentsTotal += baseYear.regularPaymentsPaid

  const sondertilgungPaid = Math.min(
    Math.max(0, input.annualSurplusCash),
    maxAnnualSondertilgung,
    sonderYear.endingBalance,
  )
  acc.sonderBalance = Math.max(0, sonderYear.endingBalance - sondertilgungPaid)
  acc.sonderInterestTotal += sonderYear.interestPaid
  acc.sonderPaymentsTotal += sonderYear.regularPaymentsPaid
  acc.totalSondertilgungPaid += sondertilgungPaid

  acc.annualContributions.push(sondertilgungPaid)
  acc.etfGrossValue = acc.etfGrossValue * (1 + input.etfGrossReturnPercent / 100) + sondertilgungPaid
  const { afterTaxValue } = calculateEtfTaxAndNet(acc.etfGrossValue, acc.totalSondertilgungPaid)

  const debtReduction = acc.baselineBalance - acc.sonderBalance
  const savedPayments = acc.baselinePaymentsTotal - acc.sonderPaymentsTotal
  const sonderBenefit = debtReduction + savedPayments

  acc.yearlyBreakdown.push({
    year,
    baselineRemainingDebt: acc.baselineBalance,
    sondertilgungRemainingDebt: acc.sonderBalance,
    sondertilgungPaid,
    cumulativeSavedInterest: acc.baselineInterestTotal - acc.sonderInterestTotal,
    etfAfterTaxValue: afterTaxValue,
    netAdvantageEuros: afterTaxValue - sonderBenefit,
  })
}

function createEmptyResult(): SondertilgungVsEtfResult {
  return {
    savedLoanInterest: 0,
    remainingDebtBaseline: 0,
    remainingDebtWithSondertilgung: 0,
    remainingDebtReduction: 0,
    totalSondertilgungPaid: 0,
    etfGrossTerminalValue: 0,
    etfTaxAmount: 0,
    etfAfterTaxTerminalValue: 0,
    netAdvantageEuros: 0,
    winner: 'tie',
    breakEvenEtfGrossReturnPercent: 0,
    yearlyBreakdown: [],
  }
}

/**
 * Deterministic comparison of using annual surplus cash for mortgage Sondertilgung
 * vs. investing the same cash into an ETF portfolio under German capital gains tax
 * (26.375% Abgeltungsteuer incl. SolZ and 30% Aktienfonds Teilfreistellung).
 */
export function compareSondertilgungVsEtf(input: SondertilgungVsEtfInput): SondertilgungVsEtfResult {
  const principal = Math.max(0, input.loanPrincipal)
  const years = Math.max(0, Math.floor(input.horizonYears))
  if (principal <= 0 || years <= 0) {
    return createEmptyResult()
  }

  const monthlyRate = Math.max(0, input.loanInterestRatePercent) / 100 / 12
  const maxAnnualSondertilgung = principal * (Math.max(0, input.annualSondertilgungLimitPercent) / 100)
  const acc = createInitialAccumulator(principal)

  for (let year = 1; year <= years; year++) {
    stepComparisonYear(acc, year, input, monthlyRate, maxAnnualSondertilgung)
  }

  const { taxAmount, afterTaxValue } = calculateEtfTaxAndNet(acc.etfGrossValue, acc.totalSondertilgungPaid)
  const remainingDebtReduction = acc.baselineBalance - acc.sonderBalance
  const savedPayments = acc.baselinePaymentsTotal - acc.sonderPaymentsTotal
  const sonderBenefit = remainingDebtReduction + savedPayments
  const netAdvantageEuros = afterTaxValue - sonderBenefit

  return {
    savedLoanInterest: acc.baselineInterestTotal - acc.sonderInterestTotal,
    remainingDebtBaseline: acc.baselineBalance,
    remainingDebtWithSondertilgung: acc.sonderBalance,
    remainingDebtReduction,
    totalSondertilgungPaid: acc.totalSondertilgungPaid,
    etfGrossTerminalValue: acc.etfGrossValue,
    etfTaxAmount: taxAmount,
    etfAfterTaxTerminalValue: afterTaxValue,
    netAdvantageEuros,
    winner: determineWinner(netAdvantageEuros),
    breakEvenEtfGrossReturnPercent: findBreakEvenEtfReturn(acc.annualContributions, sonderBenefit),
    yearlyBreakdown: acc.yearlyBreakdown,
  }
}
