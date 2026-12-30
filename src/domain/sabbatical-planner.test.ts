import { describe, it, expect } from 'vitest'
import {
  DEFAULT_GKV_MINIMUM_MONTHLY,
  getDefaultSabbaticalConfig,
  simulateSabbaticalPlan,
  type SabbaticalPlannerConfig,
} from './sabbatical-planner'

function createZeroReturnConfig(overrides: Partial<SabbaticalPlannerConfig> = {}): SabbaticalPlannerConfig {
  return {
    initialCapital: 10000,
    monthlySavingsRate: 500,
    annualReturnRate: 0,
    totalYears: 2,
    sabbaticalStartMonth: 12,
    sabbaticalDurationMonths: 6,
    monthlyLivingExpenses: 1000,
    cashBuffer: 0,
    monthlyGkvMinimum: DEFAULT_GKV_MINIMUM_MONTHLY,
    annualGrossSalary: 45358,
    ...overrides,
  }
}

describe('simulateSabbaticalPlan', () => {
  it('matches baseline when sabbatical duration is 0 months', () => {
    const config = getDefaultSabbaticalConfig()
    config.sabbaticalDurationMonths = 0

    const result = simulateSabbaticalPlan(config)

    expect(result.sabbaticalFinalCapital).toBeCloseTo(result.baselineFinalCapital, 2)
    expect(result.finalCapitalGap).toBeCloseTo(0, 2)
    expect(result.totalPausedContributions).toBe(0)
    expect(result.totalInterimWithdrawals).toBe(0)
    expect(result.totalGkvCosts).toBe(0)
    expect(result.lostPensionPoints).toBe(0)
    expect(result.lostMonthlyPension).toBe(0)
    expect(result.capitalDepleted).toBe(false)
  })

  it('pauses monthly savings contributions during sabbatical', () => {
    const config = createZeroReturnConfig({
      monthlyLivingExpenses: 0,
      monthlyGkvMinimum: 0,
      cashBuffer: 0,
    })

    const result = simulateSabbaticalPlan(config)

    // Baseline: 10000 + 24 * 500 = 22000
    expect(result.baselineFinalCapital).toBeCloseTo(22000, 2)
    // Sabbatical: 10000 + 18 * 500 = 19000 (6 months paused)
    expect(result.sabbaticalFinalCapital).toBeCloseTo(19000, 2)
    expect(result.totalPausedContributions).toBe(3000)
    expect(result.finalCapitalGap).toBeCloseTo(3000, 2)
  })

  it('deducts living expenses and GKV minimum contributions from portfolio when no cash buffer exists', () => {
    const config = createZeroReturnConfig({
      monthlyLivingExpenses: 1500,
      monthlyGkvMinimum: 220,
      cashBuffer: 0,
    })

    const result = simulateSabbaticalPlan(config)

    // 6 months * (1500 + 220) = 10320 withdrawn
    expect(result.totalGkvCosts).toBe(1320)
    expect(result.totalLivingExpenses).toBe(9000)
    expect(result.totalInterimWithdrawals).toBe(10320)
    expect(result.coveredByCashBuffer).toBe(0)
    // 10000 + 18 * 500 - 10320 = 8680
    expect(result.sabbaticalFinalCapital).toBeCloseTo(8680, 2)
    expect(result.finalCapitalGap).toBeCloseTo(22000 - 8680, 2)
  })

  it('uses cash buffer first before withdrawing from portfolio', () => {
    const config = createZeroReturnConfig({
      monthlyLivingExpenses: 1000,
      monthlyGkvMinimum: 220,
      cashBuffer: 5000,
    })

    const result = simulateSabbaticalPlan(config)

    // Total need: 6 * 1220 = 7320; cashBuffer covers 5000, portfolio covers 2320
    expect(result.coveredByCashBuffer).toBe(5000)
    expect(result.remainingCashBuffer).toBe(0)
    expect(result.totalInterimWithdrawals).toBe(2320)
    // 10000 + 18 * 500 - 2320 = 16680
    expect(result.sabbaticalFinalCapital).toBeCloseTo(16680, 2)
  })

  it('preserves unused cash buffer when buffer exceeds sabbatical costs', () => {
    const config = createZeroReturnConfig({
      monthlyLivingExpenses: 1000,
      monthlyGkvMinimum: 220,
      cashBuffer: 10000,
    })

    const result = simulateSabbaticalPlan(config)

    // Total need: 6 * 1220 = 7320
    expect(result.coveredByCashBuffer).toBe(7320)
    expect(result.remainingCashBuffer).toBe(2680)
    expect(result.totalInterimWithdrawals).toBe(0)
    // Only paused contributions (3000) reduce capital
    expect(result.sabbaticalFinalCapital).toBeCloseTo(19000, 2)
  })

  it('flags capital depletion when withdrawals exceed available portfolio', () => {
    const config = createZeroReturnConfig({
      initialCapital: 1000,
      monthlySavingsRate: 100,
      sabbaticalStartMonth: 0,
      sabbaticalDurationMonths: 6,
      monthlyLivingExpenses: 2000,
      monthlyGkvMinimum: 220,
      cashBuffer: 0,
    })

    const result = simulateSabbaticalPlan(config)

    expect(result.capitalDepleted).toBe(true)
    // After 6 months at 0, 18 remaining months * 100 = 1800
    expect(result.sabbaticalFinalCapital).toBeCloseTo(1800, 2)
  })

  it('models compounding gap in baseline vs. sabbatical comparison', () => {
    const config = getDefaultSabbaticalConfig()
    const result = simulateSabbaticalPlan(config)

    expect(result.baselineFinalCapital).toBeGreaterThan(result.sabbaticalFinalCapital)
    // Compounding means the final gap exceeds the nominal sum of paused contributions and withdrawals
    expect(result.finalCapitalGap).toBeGreaterThan(
      result.totalPausedContributions + result.totalInterimWithdrawals,
    )
    expect(result.totalGkvCosts).toBe(12 * DEFAULT_GKV_MINIMUM_MONTHLY)
  })

  it('calculates lost statutory pension points and monthly pension impact', () => {
    const config = createZeroReturnConfig({
      sabbaticalDurationMonths: 12,
      annualGrossSalary: 45358,
      averageGrossSalary: 45358,
      pensionValuePerPoint: 39.32,
    })

    const result = simulateSabbaticalPlan(config)

    expect(result.lostPensionPoints).toBeCloseTo(1.0, 4)
    expect(result.lostMonthlyPension).toBeCloseTo(39.32, 2)
  })

  it('returns zero pension impact when salary is zero', () => {
    const config = createZeroReturnConfig({
      annualGrossSalary: 0,
    })

    const result = simulateSabbaticalPlan(config)

    expect(result.lostPensionPoints).toBe(0)
    expect(result.lostMonthlyPension).toBe(0)
  })
})
