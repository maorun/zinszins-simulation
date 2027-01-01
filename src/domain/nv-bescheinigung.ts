import { DEFAULT_TAX_RATES, FREIBETRAG_CONSTANTS } from './tax-constants'

export type NvFilingStatus = 'single' | 'married'

export interface NvThresholds {
  grundfreibetrag: number
  sparerPauschbetrag: number
  sonderausgabenPauschbetrag: number
  totalThreshold: number
}

export interface NvBescheinigungInput {
  filingStatus: NvFilingStatus
  taxablePensionAndOtherIncome: number
  annualCapitalGains: number
  teilfreistellungsquote: number
  taxRate?: number
}

export interface NvBescheinigungResult {
  thresholds: NvThresholds
  taxableCapitalIncome: number
  totalIncome: number
  isEligible: boolean
  remainingHeadroom: number
  excessIncome: number
  withholdingWithoutNv: number
  avoidedWithholdingTax: number
}

const GRUND_FREIBETRAG_2026_SINGLE = 12_348
const SONDERAUSGABEN_SINGLE = 36

export function getNvThresholds(filingStatus: NvFilingStatus): NvThresholds {
  const factor = filingStatus === 'married' ? 2 : 1
  const grundfreibetrag = GRUND_FREIBETRAG_2026_SINGLE * factor
  const sparerPauschbetrag =
    filingStatus === 'married' ? FREIBETRAG_CONSTANTS.LEGACY_COUPLE : FREIBETRAG_CONSTANTS.LEGACY_INDIVIDUAL
  const sonderausgabenPauschbetrag = SONDERAUSGABEN_SINGLE * factor

  return {
    grundfreibetrag,
    sparerPauschbetrag,
    sonderausgabenPauschbetrag,
    totalThreshold: grundfreibetrag + sparerPauschbetrag + sonderausgabenPauschbetrag,
  }
}

export function createDefaultNvBescheinigungInput(): NvBescheinigungInput {
  return {
    filingStatus: 'single',
    taxablePensionAndOtherIncome: 8_000,
    annualCapitalGains: 5_000,
    teilfreistellungsquote: 0.3,
    taxRate: DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER,
  }
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

export function calculateNvBescheinigung(input: NvBescheinigungInput): NvBescheinigungResult {
  const thresholds = getNvThresholds(input.filingStatus)
  const pension = clampNonNegative(input.taxablePensionAndOtherIncome)
  const capitalGains = clampNonNegative(input.annualCapitalGains)
  const tf = Math.min(1, clampNonNegative(input.teilfreistellungsquote))
  const taxRate = input.taxRate ?? DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER

  const taxableCapitalIncome = capitalGains * (1 - tf)
  const totalIncome = pension + taxableCapitalIncome
  const isEligible = totalIncome <= thresholds.totalThreshold
  const remainingHeadroom = Math.max(0, thresholds.totalThreshold - totalIncome)
  const excessIncome = Math.max(0, totalIncome - thresholds.totalThreshold)

  const taxableAboveSparerPausch = Math.max(0, taxableCapitalIncome - thresholds.sparerPauschbetrag)
  const withholdingWithoutNv = taxableAboveSparerPausch * taxRate
  const avoidedWithholdingTax = isEligible ? withholdingWithoutNv : 0

  return {
    thresholds,
    taxableCapitalIncome,
    totalIncome,
    isEligible,
    remainingHeadroom,
    excessIncome,
    withholdingWithoutNv,
    avoidedWithholdingTax,
  }
}
