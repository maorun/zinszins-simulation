/**
 * Three-Way (+ Private ETF) German Pension Wrapper Comparison
 *
 * Deterministic comparison of:
 * 1. Riester-Rente (allowances + Sonderausgabenabzug, 100% taxed in retirement)
 * 2. Rürup-Rente / Basisrente (tax-deductible contributions, deferred taxation)
 * 3. bAV / Betriebliche Altersvorsorge (employer match + tax/SV savings, taxed + KV/PV in retirement)
 * 4. Privater ETF-Sparplan (paid from net income, Abgeltungsteuer with 30% Teilfreistellung on gains)
 */

import { getRuerupPensionTaxablePercentage } from './ruerup-rente'
import { DEFAULT_TAX_RATES } from './tax-constants'

export type PensionWrapperId = 'riester' | 'ruerup' | 'bav' | 'etf'

export interface PensionThreeWayInput {
  /** Monthly gross contribution in EUR */
  monthlyGrossContribution: number
  /** Years until retirement */
  yearsToRetirement: number
  /** Expected duration of retirement payout phase in years */
  retirementDurationYears: number
  /** Expected annual return in percent (e.g., 6 for 6% p.a.) */
  expectedReturnPercent: number
  /** Marginal income tax rate during working years in percent (e.g., 42) */
  marginalTaxRateWorkPercent: number
  /** Marginal income tax rate in retirement in percent (e.g., 25) */
  marginalTaxRateRetirementPercent: number
  /** Riester Grundzulage in EUR per year (default: 175) */
  riesterGrundzulage: number
  /** Riester Kinderzulage in EUR per year (total for all eligible children) */
  riesterKinderzulage: number
  /** bAV employer match in percent of employee contribution (e.g., 15) */
  bavEmployerMatchPercent: number
  /** Optional current age for break-even age calculation */
  currentAge?: number
}

export interface PensionWrapperResult {
  id: PensionWrapperId
  label: string
  netOutOfPocketMonthly: number
  totalNetOutOfPocket: number
  grossRetirementCapital: number
  grossMonthlyPayout: number
  netMonthlyPayout: number
  totalNetPayout: number
  netProfit: number
  breakEvenAge: number | null
  rank: number
}

export interface PensionThreeWayComparisonResult {
  input: PensionThreeWayInput
  retirementAge: number
  wrappers: PensionWrapperResult[]
  byId: Record<PensionWrapperId, PensionWrapperResult>
  bestWrapperId: PensionWrapperId
}

const RIESTER_MAX_DEDUCTIBLE_ANNUAL = 2100
const RUERUP_MAX_DEDUCTIBLE_ANNUAL = 29344
const BAV_TAX_FREE_MONTHLY = 644 // ~8% BBG West (7,728 EUR / 12)
const BAV_SV_FREE_MONTHLY = 322 // ~4% BBG West (3,864 EUR / 12)
const BAV_EMPLOYEE_SV_RATE = 0.2
const BAV_RETIREMENT_KV_PV_RATE = 0.185
const BAV_RETIREMENT_KV_FREIBETRAG_MONTHLY = 187.25
const ETF_ABGELTUNGSTEUER_RATE = DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER
const ETF_TEILFREISTELLUNG = 0.3

function clampNonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}

function clampRatePercent(percent: number): number {
  if (!Number.isFinite(percent)) return 0
  return Math.min(100, Math.max(0, percent)) / 100
}

function calculateFutureValueMonthly(monthlyContribution: number, annualReturn: number, years: number): number {
  if (monthlyContribution <= 0 || years <= 0) return 0
  const months = Math.round(years * 12)
  if (months <= 0) return 0
  if (annualReturn === 0) {
    return monthlyContribution * months
  }
  const monthlyRate = Math.pow(1 + annualReturn, 1 / 12) - 1
  return monthlyContribution * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate)
}

function calculateBreakEvenAge(
  totalNetOutOfPocket: number,
  netMonthlyPayout: number,
  retirementAge: number,
  retirementDurationYears: number,
): number | null {
  if (totalNetOutOfPocket <= 0) return retirementAge
  if (netMonthlyPayout <= 0 || retirementDurationYears <= 0) return null
  const yearsToBreakEven = totalNetOutOfPocket / (netMonthlyPayout * 12)
  if (yearsToBreakEven > retirementDurationYears) return null
  return Math.round((retirementAge + yearsToBreakEven) * 10) / 10
}

function buildWrapperResult(params: {
  id: PensionWrapperId
  label: string
  netOutOfPocketMonthly: number
  grossRetirementCapital: number
  netMonthlyPayout: number
  yearsToRetirement: number
  retirementDurationYears: number
  retirementAge: number
}): PensionWrapperResult {
  const totalMonthsContribution = Math.max(0, params.yearsToRetirement * 12)
  const totalMonthsRetirement = Math.max(0, params.retirementDurationYears * 12)
  const totalNetOutOfPocket = params.netOutOfPocketMonthly * totalMonthsContribution
  const grossMonthlyPayout = totalMonthsRetirement > 0 ? params.grossRetirementCapital / totalMonthsRetirement : 0
  const totalNetPayout = params.netMonthlyPayout * totalMonthsRetirement
  const netProfit = totalNetPayout - totalNetOutOfPocket
  const breakEvenAge = calculateBreakEvenAge(
    totalNetOutOfPocket,
    params.netMonthlyPayout,
    params.retirementAge,
    params.retirementDurationYears,
  )

  return {
    id: params.id,
    label: params.label,
    netOutOfPocketMonthly: params.netOutOfPocketMonthly,
    totalNetOutOfPocket,
    grossRetirementCapital: params.grossRetirementCapital,
    grossMonthlyPayout,
    netMonthlyPayout: params.netMonthlyPayout,
    totalNetPayout,
    netProfit,
    breakEvenAge,
    rank: 1,
  }
}

function calculateRiesterWrapper(
  input: PensionThreeWayInput,
  annualReturn: number,
  tWork: number,
  tRet: number,
  retirementAge: number,
): PensionWrapperResult {
  const monthlyGross = clampNonNegative(input.monthlyGrossContribution)
  const annualGross = monthlyGross * 12
  const allowances = clampNonNegative(input.riesterGrundzulage) + clampNonNegative(input.riesterKinderzulage)
  const taxDeductionSavings = Math.min(annualGross, RIESTER_MAX_DEDUCTIBLE_ANNUAL) * tWork
  const annualSubsidy = Math.min(annualGross, Math.max(allowances, taxDeductionSavings))
  const netOutOfPocketMonthly = Math.max(0, monthlyGross - annualSubsidy / 12)

  const grossRetirementCapital = calculateFutureValueMonthly(monthlyGross, annualReturn, input.yearsToRetirement)
  const monthsRet = Math.max(0, input.retirementDurationYears * 12)
  const grossMonthlyPayout = monthsRet > 0 ? grossRetirementCapital / monthsRet : 0
  const netMonthlyPayout = grossMonthlyPayout * (1 - tRet)

  return buildWrapperResult({
    id: 'riester',
    label: 'Riester-Rente',
    netOutOfPocketMonthly,
    grossRetirementCapital,
    netMonthlyPayout,
    yearsToRetirement: input.yearsToRetirement,
    retirementDurationYears: input.retirementDurationYears,
    retirementAge,
  })
}

function calculateRuerupWrapper(
  input: PensionThreeWayInput,
  annualReturn: number,
  tWork: number,
  tRet: number,
  retirementAge: number,
): PensionWrapperResult {
  const monthlyGross = clampNonNegative(input.monthlyGrossContribution)
  const annualGross = monthlyGross * 12
  const annualTaxSavings = Math.min(annualGross, RUERUP_MAX_DEDUCTIBLE_ANNUAL) * tWork
  const netOutOfPocketMonthly = Math.max(0, monthlyGross - annualTaxSavings / 12)

  const grossRetirementCapital = calculateFutureValueMonthly(monthlyGross, annualReturn, input.yearsToRetirement)
  const monthsRet = Math.max(0, input.retirementDurationYears * 12)
  const grossMonthlyPayout = monthsRet > 0 ? grossRetirementCapital / monthsRet : 0
  const retirementYear = 2026 + Math.max(0, Math.round(input.yearsToRetirement))
  const taxableShare = getRuerupPensionTaxablePercentage(retirementYear)
  const netMonthlyPayout = grossMonthlyPayout * (1 - taxableShare * tRet)

  return buildWrapperResult({
    id: 'ruerup',
    label: 'Rürup (Basisrente)',
    netOutOfPocketMonthly,
    grossRetirementCapital,
    netMonthlyPayout,
    yearsToRetirement: input.yearsToRetirement,
    retirementDurationYears: input.retirementDurationYears,
    retirementAge,
  })
}

function calculateBavWrapper(
  input: PensionThreeWayInput,
  annualReturn: number,
  tWork: number,
  tRet: number,
  retirementAge: number,
): PensionWrapperResult {
  const monthlyGross = clampNonNegative(input.monthlyGrossContribution)
  const employerMatch = monthlyGross * (clampNonNegative(input.bavEmployerMatchPercent) / 100)
  const taxSavingsMonthly = Math.min(monthlyGross, BAV_TAX_FREE_MONTHLY) * tWork
  const svSavingsMonthly = Math.min(monthlyGross, BAV_SV_FREE_MONTHLY) * BAV_EMPLOYEE_SV_RATE
  const netOutOfPocketMonthly = Math.max(0, monthlyGross - taxSavingsMonthly - svSavingsMonthly)

  const totalMonthlyContribution = monthlyGross + employerMatch
  const grossRetirementCapital = calculateFutureValueMonthly(
    totalMonthlyContribution,
    annualReturn,
    input.yearsToRetirement,
  )
  const monthsRet = Math.max(0, input.retirementDurationYears * 12)
  const grossMonthlyPayout = monthsRet > 0 ? grossRetirementCapital / monthsRet : 0
  const incomeTaxMonthly = grossMonthlyPayout * tRet
  const kvPvMonthly = Math.max(0, grossMonthlyPayout - BAV_RETIREMENT_KV_FREIBETRAG_MONTHLY) * BAV_RETIREMENT_KV_PV_RATE
  const netMonthlyPayout = Math.max(0, grossMonthlyPayout - incomeTaxMonthly - kvPvMonthly)

  return buildWrapperResult({
    id: 'bav',
    label: 'bAV (Betriebsrente)',
    netOutOfPocketMonthly,
    grossRetirementCapital,
    netMonthlyPayout,
    yearsToRetirement: input.yearsToRetirement,
    retirementDurationYears: input.retirementDurationYears,
    retirementAge,
  })
}

function calculateEtfWrapper(
  input: PensionThreeWayInput,
  annualReturn: number,
  retirementAge: number,
): PensionWrapperResult {
  const monthlyGross = clampNonNegative(input.monthlyGrossContribution)
  const netOutOfPocketMonthly = monthlyGross
  const totalPaid = monthlyGross * Math.max(0, input.yearsToRetirement * 12)
  const grossRetirementCapital = calculateFutureValueMonthly(monthlyGross, annualReturn, input.yearsToRetirement)

  const monthsRet = Math.max(0, input.retirementDurationYears * 12)
  const grossMonthlyPayout = monthsRet > 0 ? grossRetirementCapital / monthsRet : 0
  const gainsRatio = grossRetirementCapital > 0 ? Math.max(0, (grossRetirementCapital - totalPaid) / grossRetirementCapital) : 0
  const effectiveTaxRateOnPayout = gainsRatio * ETF_ABGELTUNGSTEUER_RATE * (1 - ETF_TEILFREISTELLUNG)
  const netMonthlyPayout = grossMonthlyPayout * (1 - effectiveTaxRateOnPayout)

  return buildWrapperResult({
    id: 'etf',
    label: 'Privater ETF-Sparplan',
    netOutOfPocketMonthly,
    grossRetirementCapital,
    netMonthlyPayout,
    yearsToRetirement: input.yearsToRetirement,
    retirementDurationYears: input.retirementDurationYears,
    retirementAge,
  })
}

function assignRanks(wrappers: PensionWrapperResult[]): PensionWrapperId {
  const sorted = [...wrappers].sort((a, b) => b.netProfit - a.netProfit)
  sorted.forEach((wrapper, index) => {
    wrapper.rank = index + 1
  })
  return sorted[0].id
}

/**
 * Compare Riester, Rürup (Basisrente), bAV, and Private ETF savings side by side.
 */
export function comparePensionWrappers(input: PensionThreeWayInput): PensionThreeWayComparisonResult {
  const annualReturn = clampRatePercent(input.expectedReturnPercent)
  const tWork = clampRatePercent(input.marginalTaxRateWorkPercent)
  const tRet = clampRatePercent(input.marginalTaxRateRetirementPercent)
  const yearsToRetirement = clampNonNegative(input.yearsToRetirement)
  const currentAge = input.currentAge ?? Math.max(18, 67 - Math.round(yearsToRetirement))
  const retirementAge = Math.round(currentAge + yearsToRetirement)

  const riester = calculateRiesterWrapper(input, annualReturn, tWork, tRet, retirementAge)
  const ruerup = calculateRuerupWrapper(input, annualReturn, tWork, tRet, retirementAge)
  const bav = calculateBavWrapper(input, annualReturn, tWork, tRet, retirementAge)
  const etf = calculateEtfWrapper(input, annualReturn, retirementAge)

  const wrappers = [riester, ruerup, bav, etf]
  const bestWrapperId = assignRanks(wrappers)

  return {
    input,
    retirementAge,
    wrappers,
    byId: { riester, ruerup, bav, etf },
    bestWrapperId,
  }
}

export function getDefaultPensionThreeWayInput(): PensionThreeWayInput {
  return {
    monthlyGrossContribution: 300,
    yearsToRetirement: 30,
    retirementDurationYears: 25,
    expectedReturnPercent: 6,
    marginalTaxRateWorkPercent: 42,
    marginalTaxRateRetirementPercent: 25,
    riesterGrundzulage: 175,
    riesterKinderzulage: 300,
    bavEmployerMatchPercent: 15,
  }
}
