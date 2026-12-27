import type { CreditTerms } from '@domain/types/sparplan'

/**
 * Calculate monthly payment for a loan using the standard loan payment formula
 * PMT = P * [r(1+r)^n] / [(1+r)^n - 1]
 * Where: P = principal, r = monthly interest rate, n = number of payments
 */
export function calculateMonthlyPayment(principal: number, annualInterestRate: number, termYears: number): number {
  if (annualInterestRate === 0) {
    // If no interest, just divide evenly
    return principal / (termYears * 12)
  }

  const monthlyRate = annualInterestRate / 12
  const numberOfPayments = termYears * 12

  const monthlyPayment =
    (principal * (monthlyRate * Math.pow(1 + monthlyRate, numberOfPayments))) /
    (Math.pow(1 + monthlyRate, numberOfPayments) - 1)

  return monthlyPayment
}

export type FollowUpFinancingOptions = {
  zinsbindungYears?: number
  followUpInterestRate?: number
}

export type FollowUpFinancingResult = {
  initialMonthlyPayment: number
  remainingDebtAtEndOfZinsbindung: number
  followUpMonthlyPayment: number
  remainingTermYears: number
  totalInterest: number
  totalPayments: number
  hasFollowUpPeriod: boolean
}

function isValidFollowUpPeriod(
  termYears: number,
  zinsbindungYears?: number,
  followUpInterestRate?: number,
): boolean {
  return (
    zinsbindungYears !== undefined &&
    zinsbindungYears > 0 &&
    zinsbindungYears < termYears &&
    followUpInterestRate !== undefined
  )
}

/**
 * Calculate follow-up financing details after a fixed-rate period (Zinsbindung).
 * Falls back to single-rate calculation when zinsbindungYears or followUpInterestRate is not specified
 * or when zinsbindungYears covers the full term.
 */
export function calculateFollowUpFinancing(
  principal: number,
  annualInterestRate: number,
  termYears: number,
  zinsbindungYears?: number,
  followUpInterestRate?: number,
): FollowUpFinancingResult {
  const initialMonthlyPayment = calculateMonthlyPayment(principal, annualInterestRate, termYears)

  if (!isValidFollowUpPeriod(termYears, zinsbindungYears, followUpInterestRate)) {
    const totalPayments = initialMonthlyPayment * termYears * 12
    return {
      initialMonthlyPayment,
      remainingDebtAtEndOfZinsbindung: 0,
      followUpMonthlyPayment: initialMonthlyPayment,
      remainingTermYears: 0,
      totalInterest: totalPayments - principal,
      totalPayments,
      hasFollowUpPeriod: false,
    }
  }

  const fixedYears = zinsbindungYears!
  const newRate = followUpInterestRate!
  const paymentsDuringFixedPeriod = fixedYears * 12
  const remainingDebtAtEndOfZinsbindung = calculateRemainingBalance(
    principal,
    annualInterestRate,
    termYears,
    paymentsDuringFixedPeriod,
  )
  const remainingTermYears = termYears - fixedYears
  const followUpMonthlyPayment = calculateMonthlyPayment(
    remainingDebtAtEndOfZinsbindung,
    newRate,
    remainingTermYears,
  )
  const totalPayments =
    initialMonthlyPayment * paymentsDuringFixedPeriod + followUpMonthlyPayment * remainingTermYears * 12

  return {
    initialMonthlyPayment,
    remainingDebtAtEndOfZinsbindung,
    followUpMonthlyPayment,
    remainingTermYears,
    totalInterest: totalPayments - principal,
    totalPayments,
    hasFollowUpPeriod: true,
  }
}

/**
 * Calculate total interest paid over the life of a loan
 */
export function calculateTotalInterest(
  principal: number,
  annualInterestRate: number,
  termYears: number,
  followUpOptions?: FollowUpFinancingOptions,
): number {
  if (followUpOptions) {
    return calculateFollowUpFinancing(
      principal,
      annualInterestRate,
      termYears,
      followUpOptions.zinsbindungYears,
      followUpOptions.followUpInterestRate,
    ).totalInterest
  }

  const monthlyPayment = calculateMonthlyPayment(principal, annualInterestRate, termYears)
  const totalPayments = monthlyPayment * termYears * 12
  return totalPayments - principal
}

/**
 * Type definition for amortization schedule entry
 */
export type AmortizationEntry = {
  year: number
  beginningBalance: number
  payment: number
  principal: number
  interest: number
  endingBalance: number
}

/**
 * Type definition for yearly amortization calculation result
 */
type YearlyAmortizationResult = {
  yearlyInterest: number
  yearlyPrincipal: number
  endingBalance: number
}

/**
 * Calculate yearly amortization data from monthly payments
 */
function calculateYearlyAmortization(
  balance: number,
  monthlyPayment: number,
  monthlyRate: number,
): YearlyAmortizationResult {
  let yearlyInterest = 0
  let yearlyPrincipal = 0
  let currentBalance = balance

  // Calculate 12 months for this year
  for (let month = 1; month <= 12; month++) {
    const interestPayment = currentBalance * monthlyRate
    const principalPayment = monthlyPayment - interestPayment

    yearlyInterest += interestPayment
    yearlyPrincipal += principalPayment
    currentBalance -= principalPayment

    // Prevent negative balance due to floating point precision
    if (currentBalance < 0.01) currentBalance = 0
  }

  return { yearlyInterest, yearlyPrincipal, endingBalance: currentBalance }
}

function appendScheduleYears(
  schedule: AmortizationEntry[],
  startBalance: number,
  startYear: number,
  yearCount: number,
  annualInterestRate: number,
  monthlyPayment: number,
): number {
  let balance = startBalance
  const monthlyRate = annualInterestRate / 12

  for (let offset = 0; offset < yearCount; offset++) {
    const year = startYear + offset
    const beginningBalance = balance
    const { yearlyInterest, yearlyPrincipal, endingBalance } = calculateYearlyAmortization(
      balance,
      monthlyPayment,
      monthlyRate,
    )

    schedule.push({
      year,
      beginningBalance,
      payment: monthlyPayment * 12,
      principal: yearlyPrincipal,
      interest: yearlyInterest,
      endingBalance,
    })

    balance = endingBalance
  }

  return balance
}

function generateZeroInterestSchedule(principal: number, termYears: number): AmortizationEntry[] {
  const yearlyPayment = principal / termYears
  return Array.from({ length: termYears }, (_, index) => ({
    year: index + 1,
    beginningBalance: principal - yearlyPayment * index,
    payment: yearlyPayment,
    principal: yearlyPayment,
    interest: 0,
    endingBalance: principal - yearlyPayment * (index + 1),
  }))
}

/**
 * Generate amortization schedule for a loan
 * Returns array of yearly payment breakdowns
 */
export function generateAmortizationSchedule(
  principal: number,
  annualInterestRate: number,
  termYears: number,
  followUpOptions?: FollowUpFinancingOptions,
): AmortizationEntry[] {
  const hasFollowUp =
    followUpOptions !== undefined &&
    isValidFollowUpPeriod(termYears, followUpOptions.zinsbindungYears, followUpOptions.followUpInterestRate)

  if (!hasFollowUp) {
    if (annualInterestRate === 0) {
      return generateZeroInterestSchedule(principal, termYears)
    }
    const schedule: AmortizationEntry[] = []
    const monthlyPayment = calculateMonthlyPayment(principal, annualInterestRate, termYears)
    appendScheduleYears(schedule, principal, 1, termYears, annualInterestRate, monthlyPayment)
    return schedule
  }

  const schedule: AmortizationEntry[] = []
  const zinsbindungYears = followUpOptions!.zinsbindungYears!
  const followUpRate = followUpOptions!.followUpInterestRate!
  const initialMonthlyPayment = calculateMonthlyPayment(principal, annualInterestRate, termYears)
  const balanceAfterZinsbindung = appendScheduleYears(
    schedule,
    principal,
    1,
    zinsbindungYears,
    annualInterestRate,
    initialMonthlyPayment,
  )

  const remainingYears = termYears - zinsbindungYears
  const followUpMonthlyPayment = calculateMonthlyPayment(balanceAfterZinsbindung, followUpRate, remainingYears)
  appendScheduleYears(
    schedule,
    balanceAfterZinsbindung,
    zinsbindungYears + 1,
    remainingYears,
    followUpRate,
    followUpMonthlyPayment,
  )

  return schedule
}

/**
 * Calculate the remaining balance on a loan after a certain number of payments
 */
export function calculateRemainingBalance(
  principal: number,
  annualInterestRate: number,
  termYears: number,
  paymentsMode: number,
): number {
  if (annualInterestRate === 0) {
    const totalPayments = termYears * 12
    const remainingPayments = totalPayments - paymentsMode
    return (principal / totalPayments) * remainingPayments
  }

  // Calculate monthly payment - for reference only, not used in remaining balance calculation
  const monthlyRate = annualInterestRate / 12
  const numberOfPayments = termYears * 12

  if (paymentsMode >= numberOfPayments) return 0

  // Calculate remaining balance using the formula:
  // B = P * [(1+r)^n - (1+r)^p] / [(1+r)^n - 1]
  // Where B = balance, P = principal, r = monthly rate, n = total payments, p = payments made
  const remainingBalance =
    principal *
    ((Math.pow(1 + monthlyRate, numberOfPayments) - Math.pow(1 + monthlyRate, paymentsMode)) /
      (Math.pow(1 + monthlyRate, numberOfPayments) - 1))

  return Math.max(0, remainingBalance)
}

/**
 * Create default credit terms for different expense types
 */
export function getDefaultCreditTerms(expenseType: string, amount: number): CreditTerms {
  const defaults: Record<string, Partial<CreditTerms>> = {
    car: { interestRate: 0.045, termYears: 5 }, // 4.5% for 5 years
    real_estate: { interestRate: 0.035, termYears: 20 }, // 3.5% for 20 years
    education: { interestRate: 0.025, termYears: 10 }, // 2.5% for 10 years
    medical: { interestRate: 0.04, termYears: 3 }, // 4.0% for 3 years
    other: { interestRate: 0.05, termYears: 5 }, // 5.0% for 5 years
  }

  const defaultTerms = defaults[expenseType] || defaults.other
  const monthlyPayment = calculateMonthlyPayment(amount, defaultTerms.interestRate!, defaultTerms.termYears!)

  return {
    interestRate: defaultTerms.interestRate!,
    termYears: defaultTerms.termYears!,
    monthlyPayment,
  }
}
