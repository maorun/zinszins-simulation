import { DEFAULT_TAX_RATES } from './tax-constants'

export interface BulletVsAnnuityLoanInput {
  loanAmount: number
  annuityInterestRate: number
  bulletInterestRate: number
  initialRepaymentRate: number
  horizonYears: number
  etfAnnualReturn: number
  teilfreistellungsquote: number
  taxRate?: number
}

export interface BulletVsAnnuityLoanResult {
  monthlyCashflowBudget: number
  annuityRemainingDebt: number
  annuityTotalInterestPaid: number
  annuitySurplusEtfNet: number
  annuityNetWealth: number
  bulletRemainingDebt: number
  bulletTotalInterestPaid: number
  bulletMonthlyEtfContribution: number
  bulletEtfGrossBalance: number
  bulletEtfTax: number
  bulletEtfAfterTax: number
  bulletNetWealth: number
  netWealthDifferenceBulletMinusAnnuity: number
  recommendedOption: 'bullet_etf' | 'annuity'
}

export function createDefaultBulletVsAnnuityLoanInput(): BulletVsAnnuityLoanInput {
  return {
    loanAmount: 300_000,
    annuityInterestRate: 0.035,
    bulletInterestRate: 0.037,
    initialRepaymentRate: 0.02,
    horizonYears: 15,
    etfAnnualReturn: 0.065,
    teilfreistellungsquote: 0.3,
    taxRate: DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER,
  }
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

function calculateAfterTaxEtf(grossBalance: number, totalContrib: number, tf: number, taxRate: number): {
  tax: number
  net: number
} {
  const gain = Math.max(0, grossBalance - totalContrib)
  const tax = gain * (1 - tf) * taxRate
  return { tax, net: grossBalance - tax }
}

function simulateAnnuityLoan(
  loanAmount: number,
  annuityRate: number,
  monthlyBudget: number,
  months: number,
  monthlyEtfReturn: number,
  tf: number,
  taxRate: number,
) {
  let debt = loanAmount
  let interestPaid = 0
  let etfGross = 0
  let etfContrib = 0
  for (let m = 0; m < months; m++) {
    const interest = debt * (annuityRate / 12)
    interestPaid += interest
    const principal = Math.min(debt, Math.max(0, monthlyBudget - interest))
    debt = Math.max(0, debt - principal)
    const leftover = Math.max(0, monthlyBudget - interest - principal)
    etfContrib += leftover
    etfGross = (etfGross + leftover) * (1 + monthlyEtfReturn)
  }
  const etfNet = calculateAfterTaxEtf(etfGross, etfContrib, tf, taxRate).net
  return { remainingDebt: debt, totalInterestPaid: interestPaid, surplusEtfNet: etfNet, netWealth: etfNet - debt }
}

function simulateBulletLoan(
  loanAmount: number,
  bulletRate: number,
  monthlyBudget: number,
  months: number,
  monthlyEtfReturn: number,
  tf: number,
  taxRate: number,
) {
  const monthlyInterest = (loanAmount * bulletRate) / 12
  const monthlyEtfContribution = Math.max(0, monthlyBudget - monthlyInterest)
  let etfGrossBalance = 0
  for (let m = 0; m < months; m++) {
    etfGrossBalance = (etfGrossBalance + monthlyEtfContribution) * (1 + monthlyEtfReturn)
  }
  const etfAfter = calculateAfterTaxEtf(etfGrossBalance, monthlyEtfContribution * months, tf, taxRate)
  return {
    totalInterestPaid: monthlyInterest * months,
    monthlyEtfContribution,
    etfGrossBalance,
    etfTax: etfAfter.tax,
    etfAfterTax: etfAfter.net,
    netWealth: etfAfter.net - loanAmount,
  }
}

export function calculateBulletVsAnnuityLoan(input: BulletVsAnnuityLoanInput): BulletVsAnnuityLoanResult {
  const loanAmount = clampNonNegative(input.loanAmount)
  const annuityRate = clampNonNegative(input.annuityInterestRate)
  const bulletRate = clampNonNegative(input.bulletInterestRate)
  const repaymentRate = clampNonNegative(input.initialRepaymentRate)
  const months = Math.min(480, Math.max(12, Math.floor(input.horizonYears * 12)))
  const etfReturn = clampNonNegative(input.etfAnnualReturn)
  const tf = Math.min(1, clampNonNegative(input.teilfreistellungsquote))
  const taxRate = input.taxRate ?? DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER

  const monthlyCashflowBudget = (loanAmount * (annuityRate + repaymentRate)) / 12
  const monthlyEtfReturn = etfReturn > 0 ? Math.pow(1 + etfReturn, 1 / 12) - 1 : 0

  const annuity = simulateAnnuityLoan(loanAmount, annuityRate, monthlyCashflowBudget, months, monthlyEtfReturn, tf, taxRate)
  const bullet = simulateBulletLoan(loanAmount, bulletRate, monthlyCashflowBudget, months, monthlyEtfReturn, tf, taxRate)
  const netWealthDifferenceBulletMinusAnnuity = bullet.netWealth - annuity.netWealth

  return {
    monthlyCashflowBudget,
    annuityRemainingDebt: annuity.remainingDebt,
    annuityTotalInterestPaid: annuity.totalInterestPaid,
    annuitySurplusEtfNet: annuity.surplusEtfNet,
    annuityNetWealth: annuity.netWealth,
    bulletRemainingDebt: loanAmount,
    bulletTotalInterestPaid: bullet.totalInterestPaid,
    bulletMonthlyEtfContribution: bullet.monthlyEtfContribution,
    bulletEtfGrossBalance: bullet.etfGrossBalance,
    bulletEtfTax: bullet.etfTax,
    bulletEtfAfterTax: bullet.etfAfterTax,
    bulletNetWealth: bullet.netWealth,
    netWealthDifferenceBulletMinusAnnuity,
    recommendedOption: netWealthDifferenceBulletMinusAnnuity > 0 ? 'bullet_etf' : 'annuity',
  }
}
