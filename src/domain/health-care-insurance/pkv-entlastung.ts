/**
 * PKV Altersrückstellungen & Beitragsentlastungstarif (BET) vs. ETF comparison
 * according to German tax law (§ 10 Abs. 1 Nr. 3 EStG, § 257 SGB V).
 */

export interface PkvEntlastungInput {
  /** Current age in years */
  currentAge: number
  /** Retirement age in years */
  retirementAge: number
  /** Life expectancy / planning horizon age in years */
  horizonAge: number
  /** Gross monthly Beitragsentlastungstarif (BET) premium in EUR */
  monthlyBetPremium: number
  /** Whether the user is an employee eligible for 50% employer subsidy */
  isEmployee: boolean
  /** Remaining monthly employer PKV subsidy headroom in EUR (before reaching statutory cap) */
  remainingEmployerSubsidyCap: number
  /** Share of BET premium deductible as Basiskrankenversicherung (§ 10 Abs. 1 Nr. 3 EStG), 0..1 */
  taxDeductibleShare: number
  /** Marginal income tax rate during working years, 0..0.48 */
  workingMarginalTaxRate: number
  /** Marginal income tax rate during retirement, 0..0.48 */
  retirementMarginalTaxRate: number
  /** Guaranteed monthly PKV contribution relief in retirement in EUR */
  monthlyRetirementRelief: number
  /** Expected annual gross ETF return, e.g. 0.06 for 6% */
  etfReturnRate: number
  /** Effective capital gains tax rate on ETF gains (e.g. 0.184625 with 30% Teilfreistellung) */
  etfEffectiveTaxRate: number
}

export interface PkvEntlastungResult {
  workingYears: number
  retirementYears: number
  monthlyEmployerSubsidy: number
  monthlyTaxSavingsWorking: number
  netMonthlyOutOfPocket: number
  totalNetInvested: number
  netMonthlyReliefInRetirement: number
  totalNetBetRelief: number
  etfCapitalAtRetirement: number
  etfGrossMonthlyEquivalent: number
  etfMonthsFundedInRetirement: number
  breakevenAge: number | null
  betAdvantageAtHorizon: number
  recommendedOption: 'bet' | 'etf'
}

export function createDefaultPkvEntlastungInput(): PkvEntlastungInput {
  return {
    currentAge: 35,
    retirementAge: 67,
    horizonAge: 87,
    monthlyBetPremium: 200,
    isEmployee: true,
    remainingEmployerSubsidyCap: 150,
    taxDeductibleShare: 0.85,
    workingMarginalTaxRate: 0.42,
    retirementMarginalTaxRate: 0.25,
    monthlyRetirementRelief: 500,
    etfReturnRate: 0.06,
    etfEffectiveTaxRate: 0.184625,
  }
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

function clampRate(value: number, max = 1): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(0, value)) : 0
}

function simulateEtfAlternative(params: {
  workingYears: number
  retirementYears: number
  retirementAge: number
  netMonthlyOutOfPocket: number
  netMonthlyRelief: number
  etfReturnRate: number
  etfEffectiveTaxRate: number
}) {
  const etfReturn = clampRate(params.etfReturnRate, 0.25)
  const etfTaxRate = clampRate(params.etfEffectiveTaxRate, 0.5)
  const monthlyRate = Math.pow(1 + etfReturn, 1 / 12) - 1

  let etfGrossBalance = 0
  let totalNetInvested = 0
  for (let m = 0; m < params.workingYears * 12; m++) {
    etfGrossBalance = (etfGrossBalance + params.netMonthlyOutOfPocket) * (1 + monthlyRate)
    totalNetInvested += params.netMonthlyOutOfPocket
  }

  const etfGain = Math.max(0, etfGrossBalance - totalNetInvested)
  const etfCapitalAtRetirement = etfGrossBalance - etfGain * etfTaxRate

  let etfRemaining = etfCapitalAtRetirement
  let etfMonthsFundedInRetirement = 0
  let breakevenAge: number | null = null
  const retirementMonths = params.retirementYears * 12

  for (let m = 1; m <= retirementMonths; m++) {
    etfRemaining *= 1 + monthlyRate * (1 - etfTaxRate)
    if (etfRemaining >= params.netMonthlyRelief && params.netMonthlyRelief > 0) {
      etfRemaining -= params.netMonthlyRelief
      etfMonthsFundedInRetirement = m
    } else {
      etfRemaining = 0
      if (breakevenAge === null && params.netMonthlyRelief > 0) {
        breakevenAge = Math.round((params.retirementAge + m / 12) * 10) / 10
      }
    }
  }

  return { totalNetInvested, etfCapitalAtRetirement, etfRemaining, etfMonthsFundedInRetirement, breakevenAge }
}

export function calculatePkvEntlastungComparison(input: PkvEntlastungInput): PkvEntlastungResult {
  const currentAge = Math.floor(clampNonNegative(input.currentAge))
  const retirementAge = Math.max(currentAge, Math.floor(clampNonNegative(input.retirementAge)))
  const horizonAge = Math.max(retirementAge, Math.floor(clampNonNegative(input.horizonAge)))
  const workingYears = retirementAge - currentAge
  const retirementYears = horizonAge - retirementAge

  const grossPremium = clampNonNegative(input.monthlyBetPremium)
  const monthlyEmployerSubsidy = input.isEmployee
    ? Math.min(grossPremium * 0.5, clampNonNegative(input.remainingEmployerSubsidyCap))
    : 0
  const employeeShare = Math.max(0, grossPremium - monthlyEmployerSubsidy)
  const deductibleShare = clampRate(input.taxDeductibleShare)
  const monthlyTaxSavingsWorking = employeeShare * deductibleShare * clampRate(input.workingMarginalTaxRate, 0.5)
  const netMonthlyOutOfPocket = Math.max(0, employeeShare - monthlyTaxSavingsWorking)
  const netMonthlyReliefInRetirement =
    clampNonNegative(input.monthlyRetirementRelief) * (1 - deductibleShare * clampRate(input.retirementMarginalTaxRate, 0.5))

  const etf = simulateEtfAlternative({
    workingYears,
    retirementYears,
    retirementAge,
    netMonthlyOutOfPocket,
    netMonthlyRelief: netMonthlyReliefInRetirement,
    etfReturnRate: input.etfReturnRate,
    etfEffectiveTaxRate: input.etfEffectiveTaxRate,
  })

  const retirementMonths = retirementYears * 12
  const totalNetBetRelief = netMonthlyReliefInRetirement * retirementMonths
  const etfTotalProvided = etf.etfMonthsFundedInRetirement * netMonthlyReliefInRetirement + etf.etfRemaining
  const netBetAdvantage = totalNetBetRelief - etfTotalProvided

  return {
    workingYears,
    retirementYears,
    monthlyEmployerSubsidy: Math.round(monthlyEmployerSubsidy * 100) / 100,
    monthlyTaxSavingsWorking: Math.round(monthlyTaxSavingsWorking * 100) / 100,
    netMonthlyOutOfPocket: Math.round(netMonthlyOutOfPocket * 100) / 100,
    totalNetInvested: Math.round(etf.totalNetInvested * 100) / 100,
    netMonthlyReliefInRetirement: Math.round(netMonthlyReliefInRetirement * 100) / 100,
    totalNetBetRelief: Math.round(totalNetBetRelief * 100) / 100,
    etfCapitalAtRetirement: Math.round(etf.etfCapitalAtRetirement * 100) / 100,
    etfGrossMonthlyEquivalent: Math.round((retirementMonths > 0 ? etf.etfCapitalAtRetirement / retirementMonths : 0) * 100) / 100,
    etfMonthsFundedInRetirement: etf.etfMonthsFundedInRetirement,
    breakevenAge: etf.breakevenAge,
    betAdvantageAtHorizon: Math.round(netBetAdvantage * 100) / 100,
    recommendedOption: netBetAdvantage >= 0 ? 'bet' : 'etf',
  }
}
