/**
 * Voluntary statutory pension buy-in calculator to offset early-retirement deductions
 * according to § 187a SGB VI (from age 50, 0.3% deduction per month early)
 * including Altersvorsorgeaufwendungen tax deduction (§ 10 Abs. 1 Nr. 2a EStG, 100% since 2023)
 * and net IRR comparison against a private equity ETF.
 */

import { DEFAULT_TAX_RATES } from './tax-constants'

export const PENSION_DEDUCTION_OFFSET_CONSTANTS = {
  /** Early-retirement deduction rate per month (§ 77 Abs. 2 SGB VI): 0.3% */
  DEDUCTION_PER_MONTH: 0.003,
  /** Standard German statutory pension contribution rate (18.6%) */
  GRV_CONTRIBUTION_RATE: 0.186,
  /** Reference average annual gross earnings (Vorläufiges Durchschnittsentgelt 2025) in EUR */
  AVERAGE_EARNINGS_EUR: 50_493,
  /** Equity ETF Teilfreistellung (30%) */
  EQUITY_ETF_TEILFREISTELLUNG: 0.3,
} as const

export interface PensionDeductionOffsetInput {
  /** Current age (must be >= 50 for § 187a SGB VI) */
  currentAge: number
  /** Planned early retirement age (e.g. 63) */
  earlyRetirementAge: number
  /** Standard retirement age (Regelaltersgrenze, 67) */
  standardRetirementAge: number
  /** Expected gross monthly pension at standard retirement age (before deductions) in EUR */
  expectedMonthlyPensionAtStandardAge: number
  /** Expected life expectancy age (e.g. 87) */
  lifeExpectancyAge: number
  /** Marginal income tax rate during working years (when paying § 187a buy-in) */
  workingMarginalTaxRate: number
  /** Marginal income tax rate during retirement */
  retirementMarginalTaxRate: number
  /** Expected annual gross ETF return */
  etfAnnualReturn: number
}

export interface PensionDeductionOffsetResult {
  monthsEarly: number
  deductionPercent: number
  monthlyGrossDeduction: number
  requiredGrossBuyIn: number
  taxSavingsOnBuyIn: number
  netBuyInCost: number
  monthlyNetPensionGain: number
  netBreakevenYears: number | null
  grvNetIrrPercent: number
  etfNetCapitalAtRetirement: number
  etfMonthlyNetWithdrawal: number
  recommendedOption: 'grv-buyin' | 'etf'
}

export function createDefaultPensionDeductionOffsetInput(): PensionDeductionOffsetInput {
  return {
    currentAge: 55,
    earlyRetirementAge: 63,
    standardRetirementAge: 67,
    expectedMonthlyPensionAtStandardAge: 2_000,
    lifeExpectancyAge: 87,
    workingMarginalTaxRate: 0.42,
    retirementMarginalTaxRate: 0.25,
    etfAnnualReturn: 0.06,
  }
}

function clamp(val: number, min: number, max: number): number {
  return Number.isFinite(val) ? Math.min(max, Math.max(min, val)) : min
}

function computeNetIrrPercent(
  netCost: number,
  annualNetGain: number,
  yearsToRetirement: number,
  retirementYears: number,
): number {
  if (netCost <= 0 || annualNetGain <= 0 || retirementYears <= 0) return 0

  let low = -0.05
  let high = 0.2
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2
    let npv = -netCost
    for (let y = 1; y <= retirementYears; y++) {
      npv += annualNetGain / Math.pow(1 + mid, yearsToRetirement + y)
    }
    if (npv >= 0) {
      low = mid
    } else {
      high = mid
    }
  }
  return Math.round(low * 1000) / 10
}

function calculateEtfAlternative(
  netBuyInCost: number,
  yearsToRetirement: number,
  retirementYears: number,
  etfAnnualReturn: number,
) {
  const etfReturn = clamp(etfAnnualReturn, 0, 0.2)
  const etfGrossAtRetirement = netBuyInCost * Math.pow(1 + etfReturn, yearsToRetirement)
  const etfEffectiveTax =
    DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER * (1 - PENSION_DEDUCTION_OFFSET_CONSTANTS.EQUITY_ETF_TEILFREISTELLUNG)
  const etfNetCapitalAtRetirement =
    etfGrossAtRetirement - Math.max(0, etfGrossAtRetirement - netBuyInCost) * etfEffectiveTax
  const etfMonthlyNetWithdrawal =
    retirementYears > 0 ? etfNetCapitalAtRetirement / (retirementYears * 12) : 0
  return { etfNetCapitalAtRetirement, etfMonthlyNetWithdrawal }
}

export function calculatePensionDeductionOffset(
  input: PensionDeductionOffsetInput,
): PensionDeductionOffsetResult {
  const currentAge = Math.floor(clamp(input.currentAge, 50, 67))
  const standardAge = Math.floor(clamp(input.standardRetirementAge, 65, 70))
  const earlyAge = Math.floor(clamp(input.earlyRetirementAge, 60, standardAge))
  const lifeExpectancy = Math.floor(clamp(input.lifeExpectancyAge, earlyAge + 1, 105))

  const monthsEarly = Math.max(0, (standardAge - earlyAge) * 12)
  const deductionRate = monthsEarly * PENSION_DEDUCTION_OFFSET_CONSTANTS.DEDUCTION_PER_MONTH
  const deductionPercent = Math.round(deductionRate * 1000) / 10
  const monthlyGrossDeduction = clamp(input.expectedMonthlyPensionAtStandardAge, 0, 10_000) * deductionRate

  const costPerEntgeltpunkt =
    PENSION_DEDUCTION_OFFSET_CONSTANTS.AVERAGE_EARNINGS_EUR *
    PENSION_DEDUCTION_OFFSET_CONSTANTS.GRV_CONTRIBUTION_RATE
  const missingEntgeltpunkte = deductionRate < 1 ? (monthlyGrossDeduction / (1 - deductionRate)) / 39.32 : 0
  const requiredGrossBuyIn = missingEntgeltpunkte * costPerEntgeltpunkt

  const taxSavingsOnBuyIn = requiredGrossBuyIn * clamp(input.workingMarginalTaxRate, 0, 0.5)
  const netBuyInCost = Math.max(0, requiredGrossBuyIn - taxSavingsOnBuyIn)
  const monthlyNetPensionGain = monthlyGrossDeduction * (1 - clamp(input.retirementMarginalTaxRate, 0, 0.5))
  const annualNetGain = monthlyNetPensionGain * 12
  const netBreakevenYears = annualNetGain > 0 ? Math.round((netBuyInCost / annualNetGain) * 10) / 10 : null

  const yearsToRetirement = Math.max(0, earlyAge - currentAge)
  const retirementYears = lifeExpectancy - earlyAge
  const etf = calculateEtfAlternative(netBuyInCost, yearsToRetirement, retirementYears, input.etfAnnualReturn)
  const grvNetIrrPercent = computeNetIrrPercent(netBuyInCost, annualNetGain, yearsToRetirement, retirementYears)

  return {
    monthsEarly,
    deductionPercent,
    monthlyGrossDeduction: Math.round(monthlyGrossDeduction * 100) / 100,
    requiredGrossBuyIn: Math.round(requiredGrossBuyIn * 100) / 100,
    taxSavingsOnBuyIn: Math.round(taxSavingsOnBuyIn * 100) / 100,
    netBuyInCost: Math.round(netBuyInCost * 100) / 100,
    monthlyNetPensionGain: Math.round(monthlyNetPensionGain * 100) / 100,
    netBreakevenYears,
    grvNetIrrPercent,
    etfNetCapitalAtRetirement: Math.round(etf.etfNetCapitalAtRetirement * 100) / 100,
    etfMonthlyNetWithdrawal: Math.round(etf.etfMonthlyNetWithdrawal * 100) / 100,
    recommendedOption: annualNetGain * retirementYears >= etf.etfNetCapitalAtRetirement ? 'grv-buyin' : 'etf',
  }
}
