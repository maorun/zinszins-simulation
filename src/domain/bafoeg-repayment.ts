import { DEFAULT_TAX_RATES } from './tax-constants'

export interface BafoegRepaymentInput {
  remainingDebt: number
  monthlyInstallment: number
  etfAnnualReturn: number
  teilfreistellungsquote: number
  customDiscountPercent?: number
  taxRate?: number
}

export interface BafoegRepaymentResult {
  remainingDebt: number
  discountPercent: number
  discountAmount: number
  discountedPayoffAmount: number
  repaymentMonths: number
  earlyPayoffNetWealth: number
  investLumpSumNetWealth: number
  netAdvantageEarlyPayoff: number
  recommendedOption: 'early_payoff' | 'keep_installments'
}

const DISCOUNT_TIERS: Array<[number, number]> = [
  [500, 8.0],
  [2_000, 11.0],
  [5_000, 15.5],
  [10_000, 21.0],
  [15_000, 26.5],
  [20_000, 30.5],
  [30_000, 37.5],
]

export function getBafoegDiscountPercent(remainingDebt: number): number {
  const debt = Math.max(0, Number.isFinite(remainingDebt) ? remainingDebt : 0)
  if (debt <= DISCOUNT_TIERS[0][0]) return DISCOUNT_TIERS[0][1]
  for (let i = 1; i < DISCOUNT_TIERS.length; i++) {
    const [d1, p1] = DISCOUNT_TIERS[i - 1]
    const [d2, p2] = DISCOUNT_TIERS[i]
    if (debt <= d2) {
      const ratio = (debt - d1) / (d2 - d1)
      return p1 + ratio * (p2 - p1)
    }
  }
  return DISCOUNT_TIERS[DISCOUNT_TIERS.length - 1][1]
}

export function createDefaultBafoegRepaymentInput(): BafoegRepaymentInput {
  return {
    remainingDebt: 10_000,
    monthlyInstallment: 130,
    etfAnnualReturn: 0.065,
    teilfreistellungsquote: 0.3,
    taxRate: DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER,
  }
}

function projectEtfNet(
  initialLumpSum: number,
  monthlyContribution: number,
  annualReturn: number,
  months: number,
  teilfreistellung: number,
  taxRate: number,
): number {
  const monthlyReturn = annualReturn > 0 ? Math.pow(1 + annualReturn, 1 / 12) - 1 : 0
  let balance = Math.max(0, initialLumpSum)
  const monthly = Math.max(0, monthlyContribution)
  for (let m = 0; m < months; m++) {
    balance = (balance + monthly) * (1 + monthlyReturn)
  }
  const costBasis = Math.max(0, initialLumpSum) + monthly * months
  const gain = Math.max(0, balance - costBasis)
  const tax = gain * (1 - Math.min(1, Math.max(0, teilfreistellung))) * taxRate
  return balance - tax
}

export function calculateBafoegRepayment(input: BafoegRepaymentInput): BafoegRepaymentResult {
  const remainingDebt = Math.max(0, Number.isFinite(input.remainingDebt) ? input.remainingDebt : 0)
  const monthlyInstallment = Math.max(1, Number.isFinite(input.monthlyInstallment) ? input.monthlyInstallment : 130)
  const etfReturn = Math.max(0, Number.isFinite(input.etfAnnualReturn) ? input.etfAnnualReturn : 0)
  const tf = Math.min(1, Math.max(0, Number.isFinite(input.teilfreistellungsquote) ? input.teilfreistellungsquote : 0))
  const taxRate = input.taxRate ?? DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER

  const discountPercent =
    input.customDiscountPercent !== undefined
      ? Math.min(60, Math.max(0, input.customDiscountPercent))
      : getBafoegDiscountPercent(remainingDebt)

  const discountAmount = remainingDebt * (discountPercent / 100)
  const discountedPayoffAmount = Math.max(0, remainingDebt - discountAmount)
  const repaymentMonths = Math.max(1, Math.ceil(remainingDebt / monthlyInstallment))

  // Path A: Pay discounted lump sum now, invest freed monthly installments in ETF
  const earlyPayoffNetWealth = projectEtfNet(0, monthlyInstallment, etfReturn, repaymentMonths, tf, taxRate)

  // Path B: Keep 0% installments, invest the discounted lump sum in ETF
  const investLumpSumNetWealth = projectEtfNet(discountedPayoffAmount, 0, etfReturn, repaymentMonths, tf, taxRate)

  const netAdvantageEarlyPayoff = earlyPayoffNetWealth - investLumpSumNetWealth

  return {
    remainingDebt,
    discountPercent,
    discountAmount,
    discountedPayoffAmount,
    repaymentMonths,
    earlyPayoffNetWealth,
    investLumpSumNetWealth,
    netAdvantageEarlyPayoff,
    recommendedOption: netAdvantageEarlyPayoff >= 0 ? 'early_payoff' : 'keep_installments',
  }
}
