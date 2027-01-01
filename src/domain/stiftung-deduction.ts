export type StiftungFilingStatus = 'single' | 'married'
export type StiftungAllocationMode = 'equal' | 'frontloaded'

export const STIFTUNG_ENDOWMENT_CAPS = {
  single: 1_000_000,
  married: 2_000_000,
  maxYears: 10,
  solzRate: 0.055,
} as const

export interface StiftungDeductionInput {
  endowmentAmount: number
  filingStatus: StiftungFilingStatus
  distributionYears: number
  marginalTaxRatePercent: number
  annualTaxableIncome: number
  includeSolidaritySurcharge: boolean
  allocationMode: StiftungAllocationMode
}

export interface StiftungYearlyAllocation {
  yearIndex: number
  plannedDeduction: number
  effectiveDeduction: number
  taxSavings: number
  remainingCarryforward: number
}

export interface StiftungDeductionResult {
  maxLegalCap: number
  deductibleTotal: number
  nonDeductibleExcess: number
  effectiveYears: number
  yearlySchedule: StiftungYearlyAllocation[]
  totalEffectiveDeduction: number
  unusedCarryforward: number
  totalTaxSavings: number
  effectiveNetCost: number
  effectiveDiscountPercent: number
}

export function createDefaultStiftungDeductionInput(): StiftungDeductionInput {
  return {
    endowmentAmount: 250_000,
    filingStatus: 'single',
    distributionYears: 10,
    marginalTaxRatePercent: 42,
    annualTaxableIncome: 120_000,
    includeSolidaritySurcharge: true,
    allocationMode: 'equal',
  }
}

function clampYears(years: number): number {
  return Math.min(STIFTUNG_ENDOWMENT_CAPS.maxYears, Math.max(1, Math.round(years)))
}

function computeYearDeduction(
  remaining: number,
  yearsLeft: number,
  incomeCap: number,
  mode: StiftungAllocationMode,
): { planned: number; effective: number } {
  const planned = mode === 'equal' ? remaining / yearsLeft : remaining
  const effective = Math.min(planned, incomeCap)
  return { planned, effective }
}

export function calculateStiftungDeduction(input: StiftungDeductionInput): StiftungDeductionResult {
  const endowmentAmount = Math.max(0, input.endowmentAmount)
  const maxLegalCap =
    input.filingStatus === 'married' ? STIFTUNG_ENDOWMENT_CAPS.married : STIFTUNG_ENDOWMENT_CAPS.single
  const deductibleTotal = Math.min(endowmentAmount, maxLegalCap)
  const nonDeductibleExcess = Math.max(0, endowmentAmount - maxLegalCap)
  const effectiveYears = clampYears(input.distributionYears)
  const incomeCap = Math.max(0, input.annualTaxableIncome)
  const baseRate = Math.min(45, Math.max(0, input.marginalTaxRatePercent)) / 100
  const effectiveTaxRate = input.includeSolidaritySurcharge ? baseRate * (1 + STIFTUNG_ENDOWMENT_CAPS.solzRate) : baseRate

  const yearlySchedule: StiftungYearlyAllocation[] = []
  let remaining = deductibleTotal
  let totalEffectiveDeduction = 0
  let totalTaxSavings = 0

  for (let yearIndex = 1; yearIndex <= effectiveYears; yearIndex += 1) {
    const yearsLeft = effectiveYears - yearIndex + 1
    const { planned, effective } = computeYearDeduction(remaining, yearsLeft, incomeCap, input.allocationMode)
    const taxSavings = effective * effectiveTaxRate
    remaining = Math.max(0, remaining - effective)
    totalEffectiveDeduction += effective
    totalTaxSavings += taxSavings

    yearlySchedule.push({
      yearIndex,
      plannedDeduction: planned,
      effectiveDeduction: effective,
      taxSavings,
      remainingCarryforward: remaining,
    })
  }

  const effectiveNetCost = endowmentAmount - totalTaxSavings
  const effectiveDiscountPercent = endowmentAmount > 0 ? (totalTaxSavings / endowmentAmount) * 100 : 0

  return {
    maxLegalCap,
    deductibleTotal,
    nonDeductibleExcess,
    effectiveYears,
    yearlySchedule,
    totalEffectiveDeduction,
    unusedCarryforward: remaining,
    totalTaxSavings,
    effectiveNetCost,
    effectiveDiscountPercent,
  }
}
