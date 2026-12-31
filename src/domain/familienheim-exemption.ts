/**
 * Familienheim inheritance-tax exemption checker (§ 13 Abs. 1 Nr. 4b/4c ErbStG).
 *
 * Rules:
 * - Spouse / registered partner (§ 13 Abs. 1 Nr. 4b ErbStG): 100% exempt regardless of living area,
 *   provided immediate self-occupancy for at least 10 years (unless compelling reason like care/death).
 * - Children / grandchildren of predeceased children (§ 13 Abs. 1 Nr. 4c ErbStG):
 *   Exempt up to 200 sqm living area; excess area is taxed pro-rata,
 *   also subject to 10-year self-occupancy rule.
 * - Tax class I personal allowances (§ 16 ErbStG): Spouse 500,000 EUR, Child 400,000 EUR.
 */

export const FAMILIENHEIM_CONSTANTS = {
  /** Maximum tax-exempt living area for children under § 13 Abs. 1 Nr. 4c ErbStG in sqm */
  CHILD_MAX_EXEMPT_SQM: 200,
  /** Required self-occupancy period in years */
  OCCUPANCY_YEARS: 10,
  /** § 16 ErbStG personal allowance for spouse */
  SPOUSE_ALLOWANCE_EUR: 500_000,
  /** § 16 ErbStG personal allowance for child */
  CHILD_ALLOWANCE_EUR: 400_000,
} as const

export type FamilienheimHeirType = 'spouse' | 'child'

export interface FamilienheimExemptionInput {
  heirType: FamilienheimHeirType
  propertyMarketValue: number
  livingAreaSqm: number
  staysTenYearsSelfOccupied: boolean
  otherInheritedAssets: number
}

export interface FamilienheimExemptionResult {
  heirType: FamilienheimHeirType
  exemptShare: number
  exemptPropertyValue: number
  taxablePropertyValue: number
  clawbackTriggered: boolean
  personalAllowance: number
  totalTaxableEstateAfterAllowance: number
  estimatedInheritanceTax: number
}

export function createDefaultFamilienheimInput(): FamilienheimExemptionInput {
  return {
    heirType: 'child',
    propertyMarketValue: 650_000,
    livingAreaSqm: 240,
    staysTenYearsSelfOccupied: true,
    otherInheritedAssets: 250_000,
  }
}

function clampNonNegative(val: number): number {
  return Number.isFinite(val) ? Math.max(0, val) : 0
}

/** Simplified § 19 ErbStG Tax Class I progressive brackets */
function calculateTaxClassIInheritanceTax(taxableAmount: number): number {
  if (taxableAmount <= 0) return 0
  if (taxableAmount <= 75_000) return taxableAmount * 0.07
  if (taxableAmount <= 300_000) return taxableAmount * 0.11
  if (taxableAmount <= 600_000) return taxableAmount * 0.15
  if (taxableAmount <= 6_000_000) return taxableAmount * 0.19
  if (taxableAmount <= 13_000_000) return taxableAmount * 0.23
  if (taxableAmount <= 26_000_000) return taxableAmount * 0.27
  return taxableAmount * 0.3
}

export function calculateFamilienheimExemption(
  input: FamilienheimExemptionInput,
): FamilienheimExemptionResult {
  const value = clampNonNegative(input.propertyMarketValue)
  const sqm = Math.max(1, clampNonNegative(input.livingAreaSqm))
  const otherAssets = clampNonNegative(input.otherInheritedAssets)

  const clawbackTriggered = !input.staysTenYearsSelfOccupied
  let exemptShare = 0
  if (!clawbackTriggered) {
    exemptShare =
      input.heirType === 'spouse'
        ? 1
        : Math.min(1, FAMILIENHEIM_CONSTANTS.CHILD_MAX_EXEMPT_SQM / sqm)
  }

  const exemptPropertyValue = value * exemptShare
  const taxablePropertyValue = value - exemptPropertyValue

  const personalAllowance =
    input.heirType === 'spouse'
      ? FAMILIENHEIM_CONSTANTS.SPOUSE_ALLOWANCE_EUR
      : FAMILIENHEIM_CONSTANTS.CHILD_ALLOWANCE_EUR

  const totalTaxableEstateAfterAllowance = Math.max(
    0,
    taxablePropertyValue + otherAssets - personalAllowance,
  )
  const estimatedInheritanceTax = calculateTaxClassIInheritanceTax(totalTaxableEstateAfterAllowance)

  return {
    heirType: input.heirType,
    exemptShare: Math.round(exemptShare * 10_000) / 10_000,
    exemptPropertyValue: Math.round(exemptPropertyValue * 100) / 100,
    taxablePropertyValue: Math.round(taxablePropertyValue * 100) / 100,
    clawbackTriggered,
    personalAllowance,
    totalTaxableEstateAfterAllowance: Math.round(totalTaxableEstateAfterAllowance * 100) / 100,
    estimatedInheritanceTax: Math.round(estimatedInheritanceTax * 100) / 100,
  }
}
