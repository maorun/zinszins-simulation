export interface ParentalLeaveCatchupInput {
  initialCapital: number
  monthlySavingsRate: number
  annualReturnRate: number
  totalYears: number
  pauseStartYear: number
  pauseDurationMonths: number
  reducedMonthlyRateDuringPause: number
}

export interface ParentalLeaveCatchupResult {
  withoutPauseEndingCapital: number
  withPauseEndingCapital: number
  shortfall: number
  remainingMonthsAfterPause: number
  additionalMonthlyRate: number
  requiredCatchUpMonthlyRate: number
  catchUpPercentageIncrease: number
}

export function createDefaultParentalLeaveCatchupInput(): ParentalLeaveCatchupInput {
  return {
    initialCapital: 15_000,
    monthlySavingsRate: 600,
    annualReturnRate: 0.065,
    totalYears: 20,
    pauseStartYear: 2,
    pauseDurationMonths: 12,
    reducedMonthlyRateDuringPause: 0,
  }
}

function simulateMonthly(
  initialCapital: number,
  monthlyRate: number,
  monthlyReturn: number,
  months: number,
): number {
  let balance = initialCapital
  for (let m = 0; m < months; m++) {
    balance = (balance + monthlyRate) * (1 + monthlyReturn)
  }
  return balance
}

function simulateWithPause(
  initialCapital: number,
  regularRate: number,
  pauseRate: number,
  monthlyReturn: number,
  totalMonths: number,
  pauseStartMonth: number,
  pauseMonths: number,
): number {
  let balance = initialCapital
  const pauseEnd = pauseStartMonth + pauseMonths
  for (let m = 0; m < totalMonths; m++) {
    const rate = m >= pauseStartMonth && m < pauseEnd ? pauseRate : regularRate
    balance = (balance + rate) * (1 + monthlyReturn)
  }
  return balance
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

function computeAnnuityFactor(monthlyReturn: number, remainingMonths: number): number {
  if (remainingMonths <= 0) return 0
  if (monthlyReturn === 0) return remainingMonths
  return ((Math.pow(1 + monthlyReturn, remainingMonths) - 1) / monthlyReturn) * (1 + monthlyReturn)
}

export function calculateParentalLeaveCatchup(input: ParentalLeaveCatchupInput): ParentalLeaveCatchupResult {
  const initialCapital = clampNonNegative(input.initialCapital)
  const monthlyRate = clampNonNegative(input.monthlySavingsRate)
  const annualReturn = clampNonNegative(input.annualReturnRate)
  const totalMonths = Math.max(12, Math.floor(input.totalYears * 12))
  const pauseDuration = Math.min(36, Math.max(6, Math.floor(input.pauseDurationMonths)))
  const pauseStartMonth = Math.min(totalMonths - pauseDuration, Math.max(0, Math.floor(input.pauseStartYear * 12)))
  const pauseRate = clampNonNegative(input.reducedMonthlyRateDuringPause)

  const monthlyReturn = annualReturn > 0 ? Math.pow(1 + annualReturn, 1 / 12) - 1 : 0
  const withoutPauseEndingCapital = simulateMonthly(initialCapital, monthlyRate, monthlyReturn, totalMonths)
  const withPauseEndingCapital = simulateWithPause(
    initialCapital,
    monthlyRate,
    pauseRate,
    monthlyReturn,
    totalMonths,
    pauseStartMonth,
    pauseDuration,
  )

  const shortfall = Math.max(0, withoutPauseEndingCapital - withPauseEndingCapital)
  const remainingMonthsAfterPause = Math.max(0, totalMonths - (pauseStartMonth + pauseDuration))
  const annuityFactor = computeAnnuityFactor(monthlyReturn, remainingMonthsAfterPause)

  const additionalMonthlyRate = annuityFactor > 0 ? shortfall / annuityFactor : 0
  const requiredCatchUpMonthlyRate = monthlyRate + additionalMonthlyRate
  const catchUpPercentageIncrease = monthlyRate > 0 ? (additionalMonthlyRate / monthlyRate) * 100 : 0

  return {
    withoutPauseEndingCapital,
    withPauseEndingCapital,
    shortfall,
    remainingMonthsAfterPause,
    additionalMonthlyRate,
    requiredCatchUpMonthlyRate,
    catchUpPercentageIncrease,
  }
}
