/**
 * Kindergeld vs. Kinderfreibetrag optimizer (§ 32 Abs. 6 EStG) and
 * child ETF savings plan projection (German tax law only).
 *
 * All calculations are deterministic and read no clock.
 */

const roundCents = (value: number): number => Math.round(value * 100) / 100
const roundRate = (value: number): number => Math.round(value * 1000000) / 1000000

const MONTHS_PER_YEAR = 12
const SOLI_SURCHARGE_RATE = 0.055

export type KinderfreibetragFilingStatus = 'single' | 'married'
export type SupportedKinderfreibetragYear = 2025 | 2026
export type FavorableChildBenefitOption = 'kindergeld' | 'kinderfreibetrag'

export interface KinderfreibetragYearConstants {
  kinderfreibetrag: number
  beaFreibetrag: number
  totalFreibetrag: number
  monthlyKindergeld: number
}

export const KINDERFREIBETRAG_CONSTANTS: Record<SupportedKinderfreibetragYear, KinderfreibetragYearConstants> = {
  2025: {
    kinderfreibetrag: 6672,
    beaFreibetrag: 2928,
    totalFreibetrag: 9600,
    monthlyKindergeld: 255,
  },
  2026: {
    kinderfreibetrag: 6828,
    beaFreibetrag: 2928,
    totalFreibetrag: 9756,
    monthlyKindergeld: 255,
  },
}

export interface KinderfreibetragInput {
  /** Filing status: 'married' (full allowance) or 'single' (half allowance) */
  filingStatus: KinderfreibetragFilingStatus
  /** Marginal income tax rate as a fraction between 0 and 1 (e.g. 0.42 for 42%) */
  marginalIncomeTaxRate: number
  /** Tax year preset (2025 or 2026, default: 2026) */
  taxYear?: SupportedKinderfreibetragYear
  /** Number of children (default: 1) */
  numberOfChildren?: number
  /** Monthly Kindergeld per child in EUR (default: 255 EUR) */
  monthlyKindergeld?: number
  /** Optional custom full Kinderfreibetrag + BEA allowance per child in EUR */
  customFreibetragPerChild?: number
  /** Whether Solidaritätszuschlag (5.5% of ESt) applies at the margin (default: true) */
  includeSoli?: boolean
  /** Optional church tax rate as a fraction: 0, 0.08, or 0.09 (default: 0) */
  churchTaxRate?: number
  /** Years to invest monthly Kindergeld in a child ETF plan (default: 18) */
  investmentYears?: number
  /** Expected annual ETF return as a fraction (default: 0.07 for 7%) */
  expectedAnnualReturn?: number
}

export interface ChildSavingsProjection {
  monthlyContribution: number
  investmentYears: number
  expectedAnnualReturn: number
  totalContributions: number
  totalGain: number
  finalCapital: number
}

export interface KinderfreibetragResult {
  taxYear: SupportedKinderfreibetragYear
  filingStatus: KinderfreibetragFilingStatus
  numberOfChildren: number
  monthlyKindergeldPerChild: number
  annualKindergeldTotal: number
  kindergeldInGuenstigerpruefung: number
  freibetragPerChild: number
  totalFreibetrag: number
  effectiveMarginalTaxRate: number
  taxSavingsFromFreibetrag: number
  favorableOption: FavorableChildBenefitOption
  annualTaxAdvantage: number
  childSavingsProjection: ChildSavingsProjection
}

function assertNonNegativeFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a finite number of at least 0`)
  }
}

interface NormalizedInput {
  taxYear: SupportedKinderfreibetragYear
  filingStatus: KinderfreibetragFilingStatus
  numberOfChildren: number
  monthlyKindergeldPerChild: number
  fullFreibetragPerChild: number
  marginalIncomeTaxRate: number
  includeSoli: boolean
  churchTaxRate: number
  investmentYears: number
  expectedAnnualReturn: number
}

const DEFAULT_OPTIONS = {
  taxYear: 2026 as SupportedKinderfreibetragYear,
  numberOfChildren: 1,
  includeSoli: true,
  churchTaxRate: 0,
  investmentYears: 18,
  expectedAnnualReturn: 0.07,
}

function normalizeInput(input: KinderfreibetragInput): NormalizedInput {
  const merged = { ...DEFAULT_OPTIONS, ...input }
  const yearConstants = KINDERFREIBETRAG_CONSTANTS[merged.taxYear]

  return {
    taxYear: merged.taxYear,
    filingStatus: merged.filingStatus,
    numberOfChildren: merged.numberOfChildren,
    monthlyKindergeldPerChild: merged.monthlyKindergeld ?? yearConstants.monthlyKindergeld,
    fullFreibetragPerChild: merged.customFreibetragPerChild ?? yearConstants.totalFreibetrag,
    marginalIncomeTaxRate: merged.marginalIncomeTaxRate,
    includeSoli: merged.includeSoli,
    churchTaxRate: merged.churchTaxRate,
    investmentYears: merged.investmentYears,
    expectedAnnualReturn: merged.expectedAnnualReturn,
  }
}

function validateNormalizedInput(input: NormalizedInput): void {
  assertNonNegativeFinite(input.marginalIncomeTaxRate, 'marginalIncomeTaxRate')
  if (input.marginalIncomeTaxRate > 1) {
    throw new Error('marginalIncomeTaxRate must be between 0 and 1')
  }
  if (!Number.isInteger(input.numberOfChildren) || input.numberOfChildren < 1) {
    throw new Error('numberOfChildren must be an integer of at least 1')
  }
  assertNonNegativeFinite(input.monthlyKindergeldPerChild, 'monthlyKindergeld')
  assertNonNegativeFinite(input.fullFreibetragPerChild, 'customFreibetragPerChild')
  assertNonNegativeFinite(input.churchTaxRate, 'churchTaxRate')
  if (input.churchTaxRate > 0.2) {
    throw new Error('churchTaxRate must be a valid fraction (e.g. 0, 0.08, 0.09)')
  }
  assertNonNegativeFinite(input.investmentYears, 'investmentYears')
  assertNonNegativeFinite(input.expectedAnnualReturn, 'expectedAnnualReturn')
}

/**
 * Computes the effective marginal tax rate including optional SolZ (5.5%) and Kirchensteuer.
 */
export function calculateEffectiveMarginalTaxRate(
  marginalIncomeTaxRate: number,
  includeSoli = true,
  churchTaxRate = 0,
): number {
  if (marginalIncomeTaxRate <= 0) {
    return 0
  }
  const soliFactor = includeSoli ? SOLI_SURCHARGE_RATE : 0
  return roundRate(marginalIncomeTaxRate * (1 + soliFactor + churchTaxRate))
}

/**
 * Projects final capital when investing monthly Kindergeld into an ETF savings plan.
 */
export function projectChildKindergeldSavings(
  monthlyContribution: number,
  investmentYears: number,
  expectedAnnualReturn: number,
): ChildSavingsProjection {
  const totalMonths = Math.round(investmentYears * MONTHS_PER_YEAR)
  const totalContributions = roundCents(monthlyContribution * totalMonths)

  if (totalMonths <= 0 || monthlyContribution <= 0) {
    return {
      monthlyContribution: roundCents(monthlyContribution),
      investmentYears,
      expectedAnnualReturn,
      totalContributions: 0,
      totalGain: 0,
      finalCapital: 0,
    }
  }

  const finalCapital = expectedAnnualReturn === 0
    ? totalContributions
    : roundCents(
        monthlyContribution
        * ((Math.pow(1 + expectedAnnualReturn, totalMonths / MONTHS_PER_YEAR) - 1)
          / (Math.pow(1 + expectedAnnualReturn, 1 / MONTHS_PER_YEAR) - 1)),
      )

  return {
    monthlyContribution: roundCents(monthlyContribution),
    investmentYears,
    expectedAnnualReturn,
    totalContributions,
    totalGain: roundCents(finalCapital - totalContributions),
    finalCapital,
  }
}

/**
 * Evaluates German Günstigerprüfung (§ 32 Abs. 6 EStG) between Kindergeld and
 * Kinderfreibetrag + BEA-Freibetrag, and projects child ETF savings until age 18.
 */
export function calculateKinderfreibetragOptimization(
  rawInput: KinderfreibetragInput,
): KinderfreibetragResult {
  const input = normalizeInput(rawInput)
  validateNormalizedInput(input)

  const shareFactor = input.filingStatus === 'single' ? 0.5 : 1
  const annualKindergeldTotal = roundCents(
    input.monthlyKindergeldPerChild * MONTHS_PER_YEAR * input.numberOfChildren,
  )
  const kindergeldInGuenstigerpruefung = roundCents(annualKindergeldTotal * shareFactor)
  const freibetragPerChild = roundCents(input.fullFreibetragPerChild * shareFactor)
  const totalFreibetrag = roundCents(freibetragPerChild * input.numberOfChildren)

  const effectiveMarginalTaxRate = calculateEffectiveMarginalTaxRate(
    input.marginalIncomeTaxRate,
    input.includeSoli,
    input.churchTaxRate,
  )
  const taxSavingsFromFreibetrag = roundCents(totalFreibetrag * effectiveMarginalTaxRate)

  const favorableOption: FavorableChildBenefitOption = taxSavingsFromFreibetrag > kindergeldInGuenstigerpruefung
    ? 'kinderfreibetrag'
    : 'kindergeld'
  const annualTaxAdvantage = roundCents(Math.abs(taxSavingsFromFreibetrag - kindergeldInGuenstigerpruefung))

  const childSavingsProjection = projectChildKindergeldSavings(
    input.monthlyKindergeldPerChild * input.numberOfChildren,
    input.investmentYears,
    input.expectedAnnualReturn,
  )

  return {
    taxYear: input.taxYear,
    filingStatus: input.filingStatus,
    numberOfChildren: input.numberOfChildren,
    monthlyKindergeldPerChild: input.monthlyKindergeldPerChild,
    annualKindergeldTotal,
    kindergeldInGuenstigerpruefung,
    freibetragPerChild,
    totalFreibetrag,
    effectiveMarginalTaxRate,
    taxSavingsFromFreibetrag,
    favorableOption,
    annualTaxAdvantage,
    childSavingsProjection,
  }
}
