/**
 * Sabbatical and Career-Break Savings Planner
 *
 * Deterministic planner modeling an unpaid career break / sabbatical during the
 * savings phase under German conditions (voluntary GKV minimum contribution
 * and statutory pension point impact).
 */

export const DEFAULT_GKV_MINIMUM_MONTHLY = 220
export const DEFAULT_AVERAGE_GROSS_SALARY = 45358
export const DEFAULT_PENSION_VALUE_PER_POINT = 39.32

export interface SabbaticalPlannerConfig {
  /** Initial portfolio capital in EUR */
  initialCapital: number
  /** Normal monthly savings rate before and after sabbatical in EUR */
  monthlySavingsRate: number
  /** Expected annual portfolio return as decimal (e.g., 0.07 for 7%) */
  annualReturnRate: number
  /** Total savings horizon in years */
  totalYears: number
  /** 0-indexed month when the sabbatical starts */
  sabbaticalStartMonth: number
  /** Duration of the sabbatical in months */
  sabbaticalDurationMonths: number
  /** Monthly living expenses during the sabbatical in EUR */
  monthlyLivingExpenses: number
  /** Cash buffer available to cover sabbatical expenses before portfolio withdrawals in EUR */
  cashBuffer: number
  /** Voluntary GKV minimum contribution per month in EUR (default ~220 EUR) */
  monthlyGkvMinimum: number
  /** Annual gross salary before/after sabbatical for statutory pension point impact in EUR */
  annualGrossSalary: number
  /** Average German gross salary for Entgeltpunkte calculation in EUR */
  averageGrossSalary?: number
  /** Current statutory pension value (Rentenwert) per Entgeltpunkt in EUR/month */
  pensionValuePerPoint?: number
}

export interface SabbaticalPlannerResult {
  /** Final portfolio capital without sabbatical in EUR */
  baselineFinalCapital: number
  /** Final portfolio capital with sabbatical in EUR */
  sabbaticalFinalCapital: number
  /** Capital shortfall caused by the sabbatical (baseline - sabbatical) in EUR */
  finalCapitalGap: number
  /** Sum of paused monthly savings contributions during sabbatical in EUR */
  totalPausedContributions: number
  /** Total amount withdrawn from the portfolio during sabbatical in EUR */
  totalInterimWithdrawals: number
  /** Total voluntary GKV minimum contributions paid during sabbatical in EUR */
  totalGkvCosts: number
  /** Total living expenses during sabbatical in EUR */
  totalLivingExpenses: number
  /** Portion of sabbatical costs covered by the cash buffer in EUR */
  coveredByCashBuffer: number
  /** Remaining cash buffer after sabbatical in EUR */
  remainingCashBuffer: number
  /** Lost statutory pension points (Entgeltpunkte) due to unpaid break */
  lostPensionPoints: number
  /** Estimated lost monthly statutory pension in EUR */
  lostMonthlyPension: number
  /** Whether the portfolio was exhausted during the sabbatical */
  capitalDepleted: boolean
}

export function getDefaultSabbaticalConfig(): SabbaticalPlannerConfig {
  return {
    initialCapital: 50000,
    monthlySavingsRate: 1000,
    annualReturnRate: 0.07,
    totalYears: 25,
    sabbaticalStartMonth: 36,
    sabbaticalDurationMonths: 12,
    monthlyLivingExpenses: 2000,
    cashBuffer: 15000,
    monthlyGkvMinimum: DEFAULT_GKV_MINIMUM_MONTHLY,
    annualGrossSalary: 55000,
  }
}

function getMonthlyReturnRate(annualReturnRate: number): number {
  if (annualReturnRate <= -1) {
    return -1
  }
  return Math.pow(1 + annualReturnRate, 1 / 12) - 1
}

function simulateBaseline(config: SabbaticalPlannerConfig, totalMonths: number, monthlyReturn: number): number {
  let capital = Math.max(0, config.initialCapital)
  const savings = Math.max(0, config.monthlySavingsRate)

  for (let month = 0; month < totalMonths; month++) {
    capital = capital * (1 + monthlyReturn) + savings
  }

  return capital
}

interface SabbaticalSimulationState {
  capital: number
  remainingBuffer: number
  totalPausedContributions: number
  totalInterimWithdrawals: number
  totalGkvCosts: number
  totalLivingExpenses: number
  coveredByCashBuffer: number
  capitalDepleted: boolean
}

function stepSabbaticalMonth(
  state: SabbaticalSimulationState,
  config: SabbaticalPlannerConfig,
  monthlyReturn: number,
  isSabbatical: boolean,
): void {
  state.capital = state.capital * (1 + monthlyReturn)

  if (!isSabbatical) {
    state.capital += Math.max(0, config.monthlySavingsRate)
    return
  }

  const gkv = Math.max(0, config.monthlyGkvMinimum)
  const living = Math.max(0, config.monthlyLivingExpenses)
  const monthlyNeed = gkv + living

  state.totalPausedContributions += Math.max(0, config.monthlySavingsRate)
  state.totalGkvCosts += gkv
  state.totalLivingExpenses += living

  const fromBuffer = Math.min(state.remainingBuffer, monthlyNeed)
  state.remainingBuffer -= fromBuffer
  state.coveredByCashBuffer += fromBuffer

  const portfolioWithdrawal = monthlyNeed - fromBuffer
  const actualWithdrawal = Math.min(state.capital, portfolioWithdrawal)
  state.totalInterimWithdrawals += portfolioWithdrawal
  state.capital = Math.max(0, state.capital - actualWithdrawal)

  if (portfolioWithdrawal > 0 && state.capital === 0) {
    state.capitalDepleted = true
  }
}

function calculatePensionImpact(
  config: SabbaticalPlannerConfig,
  effectiveSabbaticalMonths: number,
): { lostPensionPoints: number; lostMonthlyPension: number } {
  const avgSalary = config.averageGrossSalary ?? DEFAULT_AVERAGE_GROSS_SALARY
  const pensionValue = config.pensionValuePerPoint ?? DEFAULT_PENSION_VALUE_PER_POINT

  if (avgSalary <= 0 || config.annualGrossSalary <= 0 || effectiveSabbaticalMonths <= 0) {
    return { lostPensionPoints: 0, lostMonthlyPension: 0 }
  }

  const lostPensionPoints = (config.annualGrossSalary / avgSalary) * (effectiveSabbaticalMonths / 12)
  const lostMonthlyPension = lostPensionPoints * pensionValue
  return { lostPensionPoints, lostMonthlyPension }
}

export function simulateSabbaticalPlan(config: SabbaticalPlannerConfig): SabbaticalPlannerResult {
  const totalMonths = Math.max(0, Math.round(config.totalYears * 12))
  const startMonth = Math.max(0, Math.round(config.sabbaticalStartMonth))
  const durationMonths = Math.max(0, Math.round(config.sabbaticalDurationMonths))
  const endMonth = Math.min(totalMonths, startMonth + durationMonths)
  const effectiveSabbaticalMonths = Math.max(0, endMonth - startMonth)
  const monthlyReturn = getMonthlyReturnRate(config.annualReturnRate)

  const baselineFinalCapital = simulateBaseline(config, totalMonths, monthlyReturn)

  const state: SabbaticalSimulationState = {
    capital: Math.max(0, config.initialCapital),
    remainingBuffer: Math.max(0, config.cashBuffer),
    totalPausedContributions: 0,
    totalInterimWithdrawals: 0,
    totalGkvCosts: 0,
    totalLivingExpenses: 0,
    coveredByCashBuffer: 0,
    capitalDepleted: false,
  }

  for (let month = 0; month < totalMonths; month++) {
    const isSabbatical = month >= startMonth && month < endMonth
    stepSabbaticalMonth(state, config, monthlyReturn, isSabbatical)
  }

  const { lostPensionPoints, lostMonthlyPension } = calculatePensionImpact(config, effectiveSabbaticalMonths)

  return {
    baselineFinalCapital,
    sabbaticalFinalCapital: state.capital,
    finalCapitalGap: baselineFinalCapital - state.capital,
    totalPausedContributions: state.totalPausedContributions,
    totalInterimWithdrawals: state.totalInterimWithdrawals,
    totalGkvCosts: state.totalGkvCosts,
    totalLivingExpenses: state.totalLivingExpenses,
    coveredByCashBuffer: state.coveredByCashBuffer,
    remainingCashBuffer: state.remainingBuffer,
    lostPensionPoints,
    lostMonthlyPension,
    capitalDepleted: state.capitalDepleted,
  }
}
