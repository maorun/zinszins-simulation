/**
 * Donation optimization under German tax law (§ 10b EStG).
 *
 * - Annual deduction limit: up to 20% of Gesamtbetrag der Einkünfte (GdE).
 * - Spendenvortrag (§ 10b Abs. 1 Satz 9 EStG): excess donations carry forward
 *   into subsequent assessment periods without time limit.
 * - Tax effect: calculated deterministically with the § 32a EStG tariff
 *   (Grundtarif or Splittingtarif for couples), optional Solidaritätszuschlag
 *   and church tax.
 */

import { calculateIncomeTax } from './income-tax-tariff'
import { calculateSolidaritaetszuschlag } from './solidaritaetszuschlag'
import { getMaxDonationDeduction } from './tax-constants'

const roundCents = (value: number): number => Math.round(value * 100) / 100

export type DonationPlanningMode = 'individual' | 'couple'

export interface DonationTaxOptions {
  /** Individual (Grundtarif) or couple (Splittingtarif). Default: 'individual' */
  planningMode?: DonationPlanningMode
  /** Include Solidaritätszuschlag on the income tax difference. Default: false */
  includeSolidaritaetszuschlag?: boolean
  /** Church tax rate as fraction (e.g. 0.08 or 0.09). Default: 0 */
  churchTaxRate?: number
}

export interface DonationYearInput extends DonationTaxOptions {
  /** Tax year for the § 32a EStG tariff (defaults to latest known tariff) */
  year?: number
  /** Gesamtbetrag der Einkünfte (GdE) in EUR */
  totalIncome: number
  /** Donations made in this calendar year in EUR */
  donationAmount: number
  /** Unused donations carried forward from prior years in EUR (default: 0) */
  carryForwardIn?: number
  /** Taxable income before donation deduction in EUR (defaults to totalIncome) */
  taxableIncomeBeforeDonation?: number
}

export interface YearlyDonationResult {
  year: number | undefined
  totalIncome: number
  donationAmount: number
  carryForwardIn: number
  totalAvailableDonation: number
  maxDeduction: number
  deductibleAmount: number
  carryForwardOut: number
  limitExceeded: boolean
  taxableIncomeBeforeDonation: number
  taxableIncomeAfterDonation: number
  taxBeforeDonation: number
  taxAfterDonation: number
  taxSavings: number
  netDonationCost: number
  effectiveTaxReliefRate: number
}

export interface MultiYearDonationYear {
  year?: number
  totalIncome: number
  donationAmount: number
  taxableIncomeBeforeDonation?: number
}

export interface MultiYearDonationInput extends DonationTaxOptions {
  years: MultiYearDonationYear[]
  initialCarryForward?: number
}

export interface MultiYearDonationResult {
  years: YearlyDonationResult[]
  totalDonated: number
  totalDeducted: number
  remainingCarryForward: number
  totalTaxSavings: number
  netDonationCost: number
  averageTaxReliefRate: number
}

export interface DonationComparisonYear {
  year?: number
  totalIncome: number
  taxableIncomeBeforeDonation?: number
}

export interface DonationComparisonInput extends DonationTaxOptions {
  totalDonation: number
  years: DonationComparisonYear[]
}

export interface DonationStrategyComparisonResult {
  lumpSum: MultiYearDonationResult
  spread: MultiYearDonationResult
  recommendedStrategy: 'lump-sum' | 'spread' | 'equal'
  /** Positive means spreading saves more tax; negative means lump-sum saves more */
  taxSavingsDifference: number
  absoluteAdvantage: number
  summary: string
}

const COMPARISON_EPSILON = 0.01

function assertNonNegativeFinite(value: number, name: string): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a finite number of at least 0`)
  }
  return value
}

function validateTaxOptions(options: DonationTaxOptions): Required<DonationTaxOptions> {
  const churchTaxRate = options.churchTaxRate ?? 0
  if (!Number.isFinite(churchTaxRate) || churchTaxRate < 0 || churchTaxRate > 1) {
    throw new Error('churchTaxRate must be a fraction between 0 and 1')
  }
  return {
    planningMode: options.planningMode ?? 'individual',
    includeSolidaritaetszuschlag: options.includeSolidaritaetszuschlag ?? false,
    churchTaxRate,
  }
}

function computeTotalTax(taxableIncome: number, year: number | undefined, options: Required<DonationTaxOptions>): number {
  const safeIncome = Math.max(0, taxableIncome)
  const incomeTax =
    options.planningMode === 'couple'
      ? 2 * calculateIncomeTax(safeIncome / 2, year)
      : calculateIncomeTax(safeIncome, year)

  const soli = options.includeSolidaritaetszuschlag
    ? calculateSolidaritaetszuschlag(incomeTax, options.planningMode, year).soli
    : 0
  const churchTax = incomeTax * options.churchTaxRate
  return roundCents(incomeTax + soli + churchTax)
}

/**
 * Calculate the § 10b EStG donation deduction, Spendenvortrag (carry-forward),
 * and income tax savings for a single calendar year.
 */
export function calculateYearlyDonationDeduction(input: DonationYearInput): YearlyDonationResult {
  const totalIncome = assertNonNegativeFinite(input.totalIncome, 'totalIncome')
  const donationAmount = assertNonNegativeFinite(input.donationAmount, 'donationAmount')
  const carryForwardIn = assertNonNegativeFinite(input.carryForwardIn ?? 0, 'carryForwardIn')
  const taxableBefore = assertNonNegativeFinite(
    input.taxableIncomeBeforeDonation ?? totalIncome,
    'taxableIncomeBeforeDonation',
  )
  const options = validateTaxOptions(input)

  const maxDeduction = getMaxDonationDeduction(totalIncome)
  const totalAvailableDonation = roundCents(donationAmount + carryForwardIn)
  const deductibleAmount = roundCents(Math.min(totalAvailableDonation, maxDeduction))
  const carryForwardOut = roundCents(Math.max(0, totalAvailableDonation - deductibleAmount))
  const taxableAfter = roundCents(Math.max(0, taxableBefore - deductibleAmount))

  const taxBeforeDonation = computeTotalTax(taxableBefore, input.year, options)
  const taxAfterDonation = computeTotalTax(taxableAfter, input.year, options)
  const taxSavings = roundCents(Math.max(0, taxBeforeDonation - taxAfterDonation))

  return {
    year: input.year,
    totalIncome,
    donationAmount,
    carryForwardIn,
    totalAvailableDonation,
    maxDeduction,
    deductibleAmount,
    carryForwardOut,
    limitExceeded: totalAvailableDonation > maxDeduction,
    taxableIncomeBeforeDonation: taxableBefore,
    taxableIncomeAfterDonation: taxableAfter,
    taxBeforeDonation,
    taxAfterDonation,
    taxSavings,
    netDonationCost: roundCents(donationAmount - taxSavings),
    effectiveTaxReliefRate: deductibleAmount > 0 ? taxSavings / deductibleAmount : 0,
  }
}

/**
 * Simulate § 10b EStG donation deductions across multiple consecutive years,
 * automatically carrying forward unused donation amounts (Spendenvortrag).
 */
export function simulateMultiYearDonations(input: MultiYearDonationInput): MultiYearDonationResult {
  const initialCarryForward = assertNonNegativeFinite(input.initialCarryForward ?? 0, 'initialCarryForward')
  const options = validateTaxOptions(input)

  let carryForward = initialCarryForward
  const results: YearlyDonationResult[] = []

  for (const yearItem of input.years) {
    const yearResult = calculateYearlyDonationDeduction({
      ...options,
      year: yearItem.year,
      totalIncome: yearItem.totalIncome,
      donationAmount: yearItem.donationAmount,
      taxableIncomeBeforeDonation: yearItem.taxableIncomeBeforeDonation,
      carryForwardIn: carryForward,
    })
    results.push(yearResult)
    carryForward = yearResult.carryForwardOut
  }

  const totalDonated = roundCents(results.reduce((sum, r) => sum + r.donationAmount, 0))
  const totalDeducted = roundCents(results.reduce((sum, r) => sum + r.deductibleAmount, 0))
  const totalTaxSavings = roundCents(results.reduce((sum, r) => sum + r.taxSavings, 0))

  return {
    years: results,
    totalDonated,
    totalDeducted,
    remainingCarryForward: carryForward,
    totalTaxSavings,
    netDonationCost: roundCents(totalDonated - totalTaxSavings),
    averageTaxReliefRate: totalDeducted > 0 ? totalTaxSavings / totalDeducted : 0,
  }
}

function buildSpreadAllocations(totalDonation: number, yearCount: number): number[] {
  const baseShare = roundCents(totalDonation / yearCount)
  const allocations = Array.from({ length: yearCount }, () => baseShare)
  const remainder = roundCents(totalDonation - baseShare * yearCount)
  allocations[yearCount - 1] = roundCents(allocations[yearCount - 1] + remainder)
  return allocations
}

function formatComparisonSummary(
  recommended: DonationStrategyComparisonResult['recommendedStrategy'],
  absoluteAdvantage: number,
  yearCount: number,
): string {
  const formatted = absoluteAdvantage.toLocaleString('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  if (recommended === 'spread') {
    return `Verteilung über ${yearCount} Jahre spart ${formatted} € mehr Einkommensteuer als eine Einmalspende.`
  }
  if (recommended === 'lump-sum') {
    return `Eine Einmalspende im ersten Jahr spart ${formatted} € mehr Einkommensteuer als die Verteilung.`
  }
  return 'Einmalspende und mehrjährige Verteilung führen zur gleichen Steuerersparnis.'
}

/**
 * Compare a single lump-sum donation in year 1 (with Spendenvortrag) against
 * spreading the same total donation evenly across all given years.
 */
export function compareDonationStrategies(input: DonationComparisonInput): DonationStrategyComparisonResult {
  const totalDonation = assertNonNegativeFinite(input.totalDonation, 'totalDonation')
  if (input.years.length === 0) {
    throw new Error('years must contain at least one year')
  }
  const options = validateTaxOptions(input)

  const lumpSumYears: MultiYearDonationYear[] = input.years.map((y, idx) => ({
    ...y,
    donationAmount: idx === 0 ? totalDonation : 0,
  }))
  const spreadAllocations = buildSpreadAllocations(totalDonation, input.years.length)
  const spreadYears: MultiYearDonationYear[] = input.years.map((y, idx) => ({
    ...y,
    donationAmount: spreadAllocations[idx],
  }))

  const lumpSum = simulateMultiYearDonations({ ...options, years: lumpSumYears })
  const spread = simulateMultiYearDonations({ ...options, years: spreadYears })

  const diff = roundCents(spread.totalTaxSavings - lumpSum.totalTaxSavings)
  const recommendedStrategy =
    Math.abs(diff) <= COMPARISON_EPSILON ? 'equal' : diff > 0 ? 'spread' : 'lump-sum'
  const absoluteAdvantage = Math.abs(diff)

  return {
    lumpSum,
    spread,
    recommendedStrategy,
    taxSavingsDifference: diff,
    absoluteAdvantage,
    summary: formatComparisonSummary(recommendedStrategy, absoluteAdvantage, input.years.length),
  }
}
