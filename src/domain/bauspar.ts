import { DEFAULT_TAX_RATES } from './tax-constants'

export type BausparFilingStatus = 'single' | 'married'

export interface BausparComparisonInput {
  /** Total Bauspar contract sum (Bausparsumme) in EUR */
  bausparsumme: number
  /** Closing fee rate (Abschlussgebühr) as decimal, e.g. 0.01 for 1% */
  closingFeeRate: number
  /** Monthly savings rate (Sparrate) in EUR */
  monthlySavingsRate: number
  /** Annual savings interest rate (Guthabenzins) as decimal, e.g. 0.005 for 0.5% */
  savingsInterestRate: number
  /** Allocation target (Zuteilungsziel) as decimal of Bausparsumme, e.g. 0.45 for 45% */
  allocationTargetRate: number
  /** Fixed annual loan interest rate (Sollzins) as decimal, e.g. 0.025 for 2.5% */
  loanInterestRate: number
  /** Monthly loan repayment (Tilgungsbeitrag) in EUR */
  monthlyLoanPayment: number
  /** Filing status for Wohnungsbauprämie (§ 2 WoPG) */
  filingStatus: BausparFilingStatus
  /** Annual taxable income (zu versteuerndes Einkommen) in EUR */
  taxableIncome: number
  /** Whether to include Wohnungsbauprämie if eligible (default: true) */
  includeWohnungsbaupraemie?: boolean
  /** Expected annual ETF return rate as decimal, e.g. 0.07 for 7% */
  etfReturnRate: number
  /** Annual market mortgage interest rate for residual loan as decimal, e.g. 0.04 for 4% */
  marketMortgageRate: number
  /** Whether to apply German Abgeltungsteuer with 30% Teilfreistellung on ETF gains (default: true) */
  applyEtfTax?: boolean
}

export interface LoanAmortizationEntry {
  month: number
  year: number
  payment: number
  interest: number
  principal: number
  remainingDebt: number
}

export interface WohnungsbaupraemieResult {
  eligible: boolean
  incomeLimit: number
  maxEligibleAnnualSavings: number
  annualBonus: number
}

export interface BausparSavingsPhaseResult {
  months: number
  years: number
  allocationReached: boolean
  allocationTargetAmount: number
  closingFee: number
  accumulatedSavings: number
  totalContributions: number
  totalInterest: number
  totalWohnungsbaupraemie: number
}

export interface LoanPhaseResult {
  loanAmount: number
  months: number
  years: number
  paidOff: boolean
  monthlyPayment: number
  totalInterest: number
  totalPayments: number
  schedule: LoanAmortizationEntry[]
}

export interface EtfComparisonResult {
  months: number
  totalContributions: number
  grossValue: number
  grossGains: number
  taxAmount: number
  netValue: number
  residualLoanAmount: number
  etfSurplus: number
  residualLoan: LoanPhaseResult
  totalOutflow: number
  netFinancingCost: number
}

export interface BausparComparisonResult {
  wopEligibility: WohnungsbaupraemieResult
  savingsPhase: BausparSavingsPhaseResult
  loanPhase: LoanPhaseResult
  bausparTotalOutflow: number
  bausparNetFinancingCost: number
  etfComparison: EtfComparisonResult
  /** Positive means Bausparvertrag is cheaper (lower total outflow) than ETF + market mortgage */
  netAdvantageBauspar: number
  recommendedOption: 'bauspar' | 'etf' | 'equal'
}

export const WOP_RATE = 0.1
export const WOP_INCOME_LIMIT_SINGLE = 35000
export const WOP_INCOME_LIMIT_MARRIED = 70000
export const WOP_MAX_SAVINGS_SINGLE = 700
export const WOP_MAX_SAVINGS_MARRIED = 1400
export const WOP_MIN_ANNUAL_SAVINGS = 50

const ETF_EFFECTIVE_TAX_RATE = DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER * 0.7 // Abgeltungsteuer * (1 - Teilfreistellung 30%)
const MAX_SIMULATION_MONTHS = 600

function roundCents(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Evaluates Wohnungsbauprämie (§ 2 WoPG) eligibility and annual bonus.
 */
export function calculateWohnungsbaupraemie(
  annualSavings: number,
  filingStatus: BausparFilingStatus,
  taxableIncome: number,
  includeWop = true,
): WohnungsbaupraemieResult {
  const incomeLimit = filingStatus === 'married' ? WOP_INCOME_LIMIT_MARRIED : WOP_INCOME_LIMIT_SINGLE
  const maxEligibleAnnualSavings = filingStatus === 'married' ? WOP_MAX_SAVINGS_MARRIED : WOP_MAX_SAVINGS_SINGLE
  const eligible = includeWop && taxableIncome <= incomeLimit && annualSavings >= WOP_MIN_ANNUAL_SAVINGS

  if (!eligible) {
    return { eligible: false, incomeLimit, maxEligibleAnnualSavings, annualBonus: 0 }
  }

  const eligibleSavings = Math.min(annualSavings, maxEligibleAnnualSavings)
  return {
    eligible: true,
    incomeLimit,
    maxEligibleAnnualSavings,
    annualBonus: roundCents(eligibleSavings * WOP_RATE),
  }
}

function simulateSavingsMonth(
  balance: number,
  monthlySavingsRate: number,
  monthlyInterestRate: number,
): { nextBalance: number; interestEarned: number } {
  const afterContribution = balance + monthlySavingsRate
  const interestBase = Math.max(0, afterContribution)
  const interestEarned = interestBase * monthlyInterestRate
  return {
    nextBalance: afterContribution + interestEarned,
    interestEarned,
  }
}

/**
 * Simulates the Bausparvertrag savings phase until Zuteilungsziel is reached.
 */
export function simulateBausparSavingsPhase(input: BausparComparisonInput): BausparSavingsPhaseResult {
  const closingFee = roundCents(Math.max(0, input.bausparsumme * input.closingFeeRate))
  const allocationTargetAmount = roundCents(Math.max(0, input.bausparsumme * input.allocationTargetRate))
  const monthlyRate = Math.max(0, input.savingsInterestRate) / 12
  const monthlySavings = Math.max(0, input.monthlySavingsRate)
  const includeWop = input.includeWohnungsbaupraemie ?? true

  let balance = -closingFee
  let totalContributions = 0
  let totalInterest = 0
  let totalWop = 0
  let months = 0
  let annualSavingsTracker = 0

  while (balance < allocationTargetAmount && months < MAX_SIMULATION_MONTHS) {
    months += 1
    totalContributions += monthlySavings
    annualSavingsTracker += monthlySavings

    const step = simulateSavingsMonth(balance, monthlySavings, monthlyRate)
    balance = step.nextBalance
    totalInterest += step.interestEarned

    if (months % 12 === 0) {
      const wop = calculateWohnungsbaupraemie(
        annualSavingsTracker,
        input.filingStatus,
        input.taxableIncome,
        includeWop,
      )
      balance += wop.annualBonus
      totalWop += wop.annualBonus
      annualSavingsTracker = 0
    }
  }

  return {
    months,
    years: roundCents(months / 12),
    allocationReached: balance >= allocationTargetAmount,
    allocationTargetAmount,
    closingFee,
    accumulatedSavings: roundCents(Math.max(0, balance)),
    totalContributions: roundCents(totalContributions),
    totalInterest: roundCents(totalInterest),
    totalWohnungsbaupraemie: roundCents(totalWop),
  }
}

function buildEmptyLoanResult(loanAmount: number, monthlyPayment: number): LoanPhaseResult {
  return {
    loanAmount,
    months: 0,
    years: 0,
    paidOff: loanAmount <= 0,
    monthlyPayment,
    totalInterest: 0,
    totalPayments: 0,
    schedule: [],
  }
}

/**
 * Simulates a fixed-payment loan amortization schedule month by month.
 */
export function simulateLoanAmortization(
  loanAmount: number,
  annualInterestRate: number,
  monthlyPayment: number,
): LoanPhaseResult {
  const principalTotal = roundCents(Math.max(0, loanAmount))
  const payment = Math.max(0, monthlyPayment)
  if (principalTotal <= 0 || payment <= 0) {
    return buildEmptyLoanResult(principalTotal, payment)
  }

  const monthlyRate = Math.max(0, annualInterestRate) / 12
  const schedule: LoanAmortizationEntry[] = []
  let remainingDebt = principalTotal
  let totalInterest = 0
  let totalPayments = 0
  let month = 0

  while (remainingDebt > 0.005 && month < MAX_SIMULATION_MONTHS) {
    month += 1
    const interest = remainingDebt * monthlyRate
    if (payment <= interest && monthlyRate > 0) {
      break
    }
    const principal = Math.min(remainingDebt, payment - interest)
    const actualPayment = interest + principal
    remainingDebt = Math.max(0, remainingDebt - principal)
    totalInterest += interest
    totalPayments += actualPayment

    schedule.push({
      month,
      year: Math.ceil(month / 12),
      payment: roundCents(actualPayment),
      interest: roundCents(interest),
      principal: roundCents(principal),
      remainingDebt: roundCents(remainingDebt),
    })
  }

  return {
    loanAmount: principalTotal,
    months: schedule.length,
    years: roundCents(schedule.length / 12),
    paidOff: remainingDebt <= 0.005,
    monthlyPayment: payment,
    totalInterest: roundCents(totalInterest),
    totalPayments: roundCents(totalPayments),
    schedule,
  }
}

function simulateEtfComparison(
  input: BausparComparisonInput,
  savingsMonths: number,
): EtfComparisonResult {
  const monthlySavings = Math.max(0, input.monthlySavingsRate)
  const monthlyEtfRate = Math.pow(1 + Math.max(0, input.etfReturnRate), 1 / 12) - 1
  let grossValue = 0

  for (let m = 0; m < savingsMonths; m += 1) {
    grossValue = (grossValue + monthlySavings) * (1 + monthlyEtfRate)
  }

  const totalContributions = roundCents(monthlySavings * savingsMonths)
  const roundedGross = roundCents(grossValue)
  const grossGains = roundCents(Math.max(0, roundedGross - totalContributions))
  const applyTax = input.applyEtfTax ?? true
  const taxAmount = applyTax ? roundCents(grossGains * ETF_EFFECTIVE_TAX_RATE) : 0
  const netValue = roundCents(roundedGross - taxAmount)

  const residualLoanAmount = roundCents(Math.max(0, input.bausparsumme - netValue))
  const etfSurplus = roundCents(Math.max(0, netValue - input.bausparsumme))
  const residualLoan = simulateLoanAmortization(
    residualLoanAmount,
    input.marketMortgageRate,
    input.monthlyLoanPayment,
  )

  const totalOutflow = roundCents(totalContributions + residualLoan.totalPayments - etfSurplus)
  const netFinancingCost = roundCents(totalOutflow - input.bausparsumme)

  return {
    months: savingsMonths,
    totalContributions,
    grossValue: roundedGross,
    grossGains,
    taxAmount,
    netValue,
    residualLoanAmount,
    etfSurplus,
    residualLoan,
    totalOutflow,
    netFinancingCost,
  }
}

function determineRecommendation(netAdvantageBauspar: number): 'bauspar' | 'etf' | 'equal' {
  if (Math.abs(netAdvantageBauspar) < 0.01) return 'equal'
  return netAdvantageBauspar > 0 ? 'bauspar' : 'etf'
}

/**
 * Compares a German Bausparvertrag (savings phase + Wohnungsbauprämie + loan phase)
 * against an ETF savings plan with the same monthly rate and optional residual market mortgage.
 */
export function compareBausparVsEtf(input: BausparComparisonInput): BausparComparisonResult {
  const includeWop = input.includeWohnungsbaupraemie ?? true
  const wopEligibility = calculateWohnungsbaupraemie(
    Math.max(0, input.monthlySavingsRate) * 12,
    input.filingStatus,
    input.taxableIncome,
    includeWop,
  )
  const savingsPhase = simulateBausparSavingsPhase(input)
  const bausparLoanAmount = roundCents(Math.max(0, input.bausparsumme - savingsPhase.accumulatedSavings))
  const loanPhase = simulateLoanAmortization(
    bausparLoanAmount,
    input.loanInterestRate,
    input.monthlyLoanPayment,
  )

  const bausparTotalOutflow = roundCents(savingsPhase.totalContributions + loanPhase.totalPayments)
  const bausparNetFinancingCost = roundCents(bausparTotalOutflow - input.bausparsumme)
  const etfComparison = simulateEtfComparison(input, savingsPhase.months)
  const netAdvantageBauspar = roundCents(etfComparison.totalOutflow - bausparTotalOutflow)

  return {
    wopEligibility,
    savingsPhase,
    loanPhase,
    bausparTotalOutflow,
    bausparNetFinancingCost,
    etfComparison,
    netAdvantageBauspar,
    recommendedOption: determineRecommendation(netAdvantageBauspar),
  }
}

export function createDefaultBausparInput(): BausparComparisonInput {
  return {
    bausparsumme: 100000,
    closingFeeRate: 0.01,
    monthlySavingsRate: 400,
    savingsInterestRate: 0.005,
    allocationTargetRate: 0.45,
    loanInterestRate: 0.025,
    monthlyLoanPayment: 600,
    filingStatus: 'single',
    taxableIncome: 32000,
    includeWohnungsbaupraemie: true,
    etfReturnRate: 0.06,
    marketMortgageRate: 0.04,
    applyEtfTax: true,
  }
}
