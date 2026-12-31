/**
 * Corporate pension (bAV) employer-subsidy breakeven calculator (§ 1a BetrAVG, § 3 Nr. 63 EStG).
 *
 * Calculates the minimum employer match (%) required for Entgeltumwandlung to outperform
 * investing the identical net out-of-pocket amount into a private equity ETF, accounting for:
 * - Working-phase income tax and social-security savings
 * - Statutory pension (GRV) reduction from lower pensionable salary
 * - Retirement income tax + GKV/PV contributions (with § 226 Abs. 2 SGB V GKV-Freibetrag)
 * - Private ETF Abgeltungsteuer with 30% Teilfreistellung
 */

import { DEFAULT_TAX_RATES } from './tax-constants'

export const BAV_BREAKEVEN_CONSTANTS = {
  /** Minimum statutory employer match under § 1a Abs. 1a BetrAVG (15%) */
  STATUTORY_MIN_EMPLOYER_MATCH: 0.15,
  /** Approximate monthly GKV-Freibetrag for bAV pensions (§ 226 Abs. 2 SGB V) in EUR */
  MONTHLY_GKV_FREIBETRAG_EUR: 187.25,
  /** Standard equity ETF Teilfreistellung (30%) */
  EQUITY_ETF_TEILFREISTELLUNG: 0.3,
} as const

export interface BavBreakevenInput {
  monthlyGrossSalarySacrifice: number
  employerMatchRate: number
  workingYears: number
  retirementYears: number
  workingMarginalTaxRate: number
  workingSocialSecurityRate: number
  retirementMarginalTaxRate: number
  retirementGkvRate: number
  retirementPvRate: number
  bavAnnualReturn: number
  etfAnnualReturn: number
  /** Approximate monthly statutory pension lost per 1,000 EUR annual Entgeltumwandlung */
  monthlyGrvLossPer1000Annual: number
}

export interface BavBreakevenResult {
  netMonthlyOutOfPocket: number
  bavTotalContributionMonthly: number
  bavCapitalAtRetirement: number
  etfNetCapitalAtRetirement: number
  bavMonthlyGrossPension: number
  bavMonthlyNetPension: number
  etfMonthlyNetWithdrawal: number
  monthlyGrvNetLoss: number
  netMonthlyAdvantageAtCurrentMatch: number
  breakevenEmployerMatchPercent: number
  isCurrentMatchSufficient: boolean
}

export function createDefaultBavBreakevenInput(): BavBreakevenInput {
  return {
    monthlyGrossSalarySacrifice: 300,
    employerMatchRate: 0.15,
    workingYears: 25,
    retirementYears: 20,
    workingMarginalTaxRate: 0.42,
    workingSocialSecurityRate: 0.2,
    retirementMarginalTaxRate: 0.25,
    retirementGkvRate: 0.171,
    retirementPvRate: 0.036,
    bavAnnualReturn: 0.035,
    etfAnnualReturn: 0.065,
    monthlyGrvLossPer1000Annual: 0.9,
  }
}

function clamp(val: number, min: number, max: number): number {
  return Number.isFinite(val) ? Math.min(max, Math.max(min, val)) : min
}

function compoundMonthly(monthlyAmount: number, annualReturn: number, years: number): number {
  const r = Math.pow(1 + annualReturn, 1 / 12) - 1
  let balance = 0
  for (let m = 0; m < years * 12; m++) {
    balance = (balance + monthlyAmount) * (1 + r)
  }
  return balance
}

function evaluateBavForMatch(
  input: BavBreakevenInput,
  matchRate: number,
  netMonthlyCost: number,
  etfNetCapital: number,
  etfMonthlyNet: number,
  monthlyGrvNetLoss: number,
) {
  const bavTotalMonthly = input.monthlyGrossSalarySacrifice * (1 + matchRate)
  const bavCapital = compoundMonthly(bavTotalMonthly, input.bavAnnualReturn, input.workingYears)
  const retirementMonths = Math.max(1, input.retirementYears * 12)
  const bavMonthlyGross = bavCapital / retirementMonths

  const gkvBase = Math.max(0, bavMonthlyGross - BAV_BREAKEVEN_CONSTANTS.MONTHLY_GKV_FREIBETRAG_EUR)
  const monthlyGkv = gkvBase * input.retirementGkvRate
  const monthlyPv = bavMonthlyGross * input.retirementPvRate
  const monthlyTax = Math.max(0, bavMonthlyGross - monthlyGkv - monthlyPv) * input.retirementMarginalTaxRate
  const bavMonthlyNet = Math.max(0, bavMonthlyGross - monthlyGkv - monthlyPv - monthlyTax)

  const netAdvantage = bavMonthlyNet - monthlyGrvNetLoss - etfMonthlyNet
  return {
    bavTotalMonthly,
    bavCapital,
    bavMonthlyGross,
    bavMonthlyNet,
    netAdvantage,
    etfNetCapital,
    netMonthlyCost,
  }
}

function normalizeBavInput(input: BavBreakevenInput): BavBreakevenInput {
  return {
    monthlyGrossSalarySacrifice: clamp(input.monthlyGrossSalarySacrifice, 0, 10_000),
    employerMatchRate: clamp(input.employerMatchRate, 0, 3),
    workingYears: Math.floor(clamp(input.workingYears, 1, 50)),
    retirementYears: Math.floor(clamp(input.retirementYears, 1, 45)),
    workingMarginalTaxRate: clamp(input.workingMarginalTaxRate, 0, 0.5),
    workingSocialSecurityRate: clamp(input.workingSocialSecurityRate, 0, 0.3),
    retirementMarginalTaxRate: clamp(input.retirementMarginalTaxRate, 0, 0.5),
    retirementGkvRate: clamp(input.retirementGkvRate, 0, 0.25),
    retirementPvRate: clamp(input.retirementPvRate, 0, 0.1),
    bavAnnualReturn: clamp(input.bavAnnualReturn, 0, 0.15),
    etfAnnualReturn: clamp(input.etfAnnualReturn, 0, 0.2),
    monthlyGrvLossPer1000Annual: clamp(input.monthlyGrvLossPer1000Annual, 0, 5),
  }
}

function findBreakevenMatchRate(
  normalized: BavBreakevenInput,
  netMonthlyOutOfPocket: number,
  etfNetCapital: number,
  etfMonthlyNet: number,
  monthlyGrvNetLoss: number,
): number {
  let low = 0
  let high = 2.5
  for (let i = 0; i < 32; i++) {
    const mid = (low + high) / 2
    const ev = evaluateBavForMatch(
      normalized,
      mid,
      netMonthlyOutOfPocket,
      etfNetCapital,
      etfMonthlyNet,
      monthlyGrvNetLoss,
    )
    if (ev.netAdvantage >= 0) {
      high = mid
    } else {
      low = mid
    }
  }
  return Math.round(high * 1000) / 10
}

export function calculateBavBreakeven(input: BavBreakevenInput): BavBreakevenResult {
  const normalized = normalizeBavInput(input)
  const combinedSavingRate = Math.min(0.75, normalized.workingMarginalTaxRate + normalized.workingSocialSecurityRate)
  const netMonthlyOutOfPocket = normalized.monthlyGrossSalarySacrifice * (1 - combinedSavingRate)

  const etfGross = compoundMonthly(netMonthlyOutOfPocket, normalized.etfAnnualReturn, normalized.workingYears)
  const etfInvested = netMonthlyOutOfPocket * normalized.workingYears * 12
  const etfEffectiveTax =
    DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER * (1 - BAV_BREAKEVEN_CONSTANTS.EQUITY_ETF_TEILFREISTELLUNG)
  const etfNetCapital = etfGross - Math.max(0, etfGross - etfInvested) * etfEffectiveTax
  const etfMonthlyNet = etfNetCapital / (normalized.retirementYears * 12)

  const annualSacrificeThousands = (normalized.monthlyGrossSalarySacrifice * 12) / 1000
  const monthlyGrvGrossLoss =
    normalized.workingSocialSecurityRate > 0
      ? annualSacrificeThousands * normalized.monthlyGrvLossPer1000Annual * normalized.workingYears
      : 0
  const monthlyGrvNetLoss = monthlyGrvGrossLoss * (1 - normalized.retirementMarginalTaxRate)

  const currentEval = evaluateBavForMatch(
    normalized,
    normalized.employerMatchRate,
    netMonthlyOutOfPocket,
    etfNetCapital,
    etfMonthlyNet,
    monthlyGrvNetLoss,
  )
  const breakevenEmployerMatchPercent = findBreakevenMatchRate(
    normalized,
    netMonthlyOutOfPocket,
    etfNetCapital,
    etfMonthlyNet,
    monthlyGrvNetLoss,
  )

  return {
    netMonthlyOutOfPocket: Math.round(netMonthlyOutOfPocket * 100) / 100,
    bavTotalContributionMonthly: Math.round(currentEval.bavTotalMonthly * 100) / 100,
    bavCapitalAtRetirement: Math.round(currentEval.bavCapital * 100) / 100,
    etfNetCapitalAtRetirement: Math.round(etfNetCapital * 100) / 100,
    bavMonthlyGrossPension: Math.round(currentEval.bavMonthlyGross * 100) / 100,
    bavMonthlyNetPension: Math.round(currentEval.bavMonthlyNet * 100) / 100,
    etfMonthlyNetWithdrawal: Math.round(etfMonthlyNet * 100) / 100,
    monthlyGrvNetLoss: Math.round(monthlyGrvNetLoss * 100) / 100,
    netMonthlyAdvantageAtCurrentMatch: Math.round(currentEval.netAdvantage * 100) / 100,
    breakevenEmployerMatchPercent,
    isCurrentMatchSufficient: currentEval.netAdvantage >= 0,
  }
}
