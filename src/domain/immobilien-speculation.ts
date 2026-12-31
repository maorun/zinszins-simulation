/**
 * 10-year real-estate speculation-period calculator (§ 23 Abs. 1 Satz 1 Nr. 1 EStG)
 * including AfA depreciation recapture (§ 23 Abs. 3 Satz 4 EStG) and § 32a EStG tariff.
 */

import { calculateIncomeTax } from './income-tax-tariff'

export const SPECULATION_PERIOD_CONSTANTS = {
  /** Speculation period in years (§ 23 Abs. 1 Satz 1 Nr. 1 EStG) */
  HOLDING_PERIOD_YEARS: 10,
  /** Annual exemption threshold (Freigrenze § 23 Abs. 3 Satz 5 EStG since 2024) */
  FREIGRENZE_EUR: 1_000,
} as const

export interface ImmobilienSpeculationInput {
  purchasePrice: number
  acquisitionCosts: number
  salePrice: number
  sellingCosts: number
  buildingShare: number
  annualAfaRate: number
  holdingYears: number
  otherTaxableIncome: number
  isJointFiling: boolean
  taxYear?: number
}

export interface ImmobilienSpeculationResult {
  holdingYears: number
  isWithinSpeculationPeriod: boolean
  cumulativeAfa: number
  nominalGain: number
  taxableGainIfSoldNow: number
  speculationTaxIfSoldNow: number
  netProceedsIfSoldNow: number
  netProceedsAfter10Years: number
  taxSavedByWaiting: number
}

export function createDefaultImmobilienSpeculationInput(): ImmobilienSpeculationInput {
  return {
    purchasePrice: 350_000,
    acquisitionCosts: 35_000,
    salePrice: 440_000,
    sellingCosts: 12_000,
    buildingShare: 0.75,
    annualAfaRate: 0.02,
    holdingYears: 7,
    otherTaxableIncome: 65_000,
    isJointFiling: false,
  }
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

function computeTariffTax(taxableIncome: number, isJointFiling: boolean, taxYear?: number): number {
  const normalized = Math.max(0, taxableIncome)
  if (isJointFiling) {
    return 2 * calculateIncomeTax(normalized / 2, taxYear)
  }
  return calculateIncomeTax(normalized, taxYear)
}

export function calculateImmobilienSpeculation(
  input: ImmobilienSpeculationInput,
): ImmobilienSpeculationResult {
  const purchase = clampNonNegative(input.purchasePrice)
  const acqCosts = clampNonNegative(input.acquisitionCosts)
  const sale = clampNonNegative(input.salePrice)
  const sellCosts = clampNonNegative(input.sellingCosts)
  const buildingShare = Math.min(1, clampNonNegative(input.buildingShare))
  const afaRate = Math.min(0.1, clampNonNegative(input.annualAfaRate))
  const holdingYears = clampNonNegative(input.holdingYears)
  const otherIncome = clampNonNegative(input.otherTaxableIncome)

  const totalCostBasis = purchase + acqCosts
  const cumulativeAfa = Math.min(totalCostBasis * buildingShare, totalCostBasis * buildingShare * afaRate * holdingYears)
  const netSale = sale - sellCosts
  const nominalGain = netSale - totalCostBasis

  // § 23 Abs. 3 Satz 4 EStG: cumulative AfA reduces acquisition basis -> recaptured in taxable gain
  const rawGainWithAfa = Math.max(0, netSale - (totalCostBasis - cumulativeAfa))
  const isWithinSpeculationPeriod = holdingYears < SPECULATION_PERIOD_CONSTANTS.HOLDING_PERIOD_YEARS

  const taxableGainIfSoldNow =
    isWithinSpeculationPeriod && rawGainWithAfa >= SPECULATION_PERIOD_CONSTANTS.FREIGRENZE_EUR
      ? rawGainWithAfa
      : 0

  const speculationTaxIfSoldNow =
    taxableGainIfSoldNow > 0
      ? Math.max(
          0,
          computeTariffTax(otherIncome + taxableGainIfSoldNow, input.isJointFiling, input.taxYear) -
            computeTariffTax(otherIncome, input.isJointFiling, input.taxYear),
        )
      : 0

  const netProceedsAfter10Years = netSale
  const netProceedsIfSoldNow = netSale - speculationTaxIfSoldNow
  const taxSavedByWaiting = speculationTaxIfSoldNow

  return {
    holdingYears,
    isWithinSpeculationPeriod,
    cumulativeAfa: Math.round(cumulativeAfa * 100) / 100,
    nominalGain: Math.round(nominalGain * 100) / 100,
    taxableGainIfSoldNow: Math.round(taxableGainIfSoldNow * 100) / 100,
    speculationTaxIfSoldNow: Math.round(speculationTaxIfSoldNow * 100) / 100,
    netProceedsIfSoldNow: Math.round(netProceedsIfSoldNow * 100) / 100,
    netProceedsAfter10Years: Math.round(netProceedsAfter10Years * 100) / 100,
    taxSavedByWaiting: Math.round(taxSavedByWaiting * 100) / 100,
  }
}
