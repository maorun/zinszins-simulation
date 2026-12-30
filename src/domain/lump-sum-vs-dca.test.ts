import { describe, it, expect } from 'vitest'
import { compareLumpSumVsDca, type LumpSumVsDcaConfig } from './lump-sum-vs-dca'

function createBaseConfig(overrides: Partial<LumpSumVsDcaConfig> = {}): LumpSumVsDcaConfig {
  return {
    investmentAmount: 50000,
    phasingMonths: 12,
    horizonYears: 10,
    annualReturnRate: 0.07,
    cashInterestRate: 0.02,
    taxRate: 0.26375,
    teilfreistellung: 0.3,
    sparerPauschbetrag: 2000,
    basiszins: 0.0253,
    ...overrides,
  }
}

describe('compareLumpSumVsDca', () => {
  it('favors lump-sum in a steady positive return environment', () => {
    const result = compareLumpSumVsDca(createBaseConfig())

    expect(result.lumpSum.grossTerminalWealth).toBeCloseTo(50000 * Math.pow(1.07, 10), 2)
    expect(result.lumpSum.netTerminalWealth).toBeGreaterThan(result.dca.netTerminalWealth)
    expect(result.netDifference).toBeGreaterThan(0)
    expect(result.percentageAdvantage).toBeGreaterThan(0)
    expect(result.advantageStrategy).toBe('lump-sum')
    expect(result.yearlyBreakdown).toHaveLength(10)
  })

  it('favors DCA when an early market crash is followed by recovery', () => {
    const result = compareLumpSumVsDca(
      createBaseConfig({
        phasingMonths: 24,
        horizonYears: 5,
        annualReturns: [-0.35, 0.25, 0.15, 0.1, 0.08],
        cashInterestRate: 0.03,
      }),
    )

    expect(result.dca.netTerminalWealth).toBeGreaterThan(result.lumpSum.netTerminalWealth)
    expect(result.netDifference).toBeLessThan(0)
    expect(result.percentageAdvantage).toBeLessThan(0)
    expect(result.advantageStrategy).toBe('dca')
  })

  it('produces identical outcomes when phasingMonths is 1', () => {
    const result = compareLumpSumVsDca(
      createBaseConfig({
        phasingMonths: 1,
        cashInterestRate: 0.03,
      }),
    )

    expect(result.lumpSum.grossTerminalWealth).toBeCloseTo(result.dca.grossTerminalWealth, 6)
    expect(result.lumpSum.netTerminalWealth).toBeCloseTo(result.dca.netTerminalWealth, 6)
    expect(result.netDifference).toBeCloseTo(0, 6)
    expect(result.advantageStrategy).toBe('equal')
    expect(result.dca.totalCashInterest).toBeCloseTo(0, 6)
  })

  it('returns zero gains and zero taxes when return and cash interest are 0%', () => {
    const result = compareLumpSumVsDca(
      createBaseConfig({
        annualReturnRate: 0,
        cashInterestRate: 0,
      }),
    )

    expect(result.lumpSum.grossTerminalWealth).toBeCloseTo(50000, 6)
    expect(result.lumpSum.netTerminalWealth).toBeCloseTo(50000, 6)
    expect(result.dca.grossTerminalWealth).toBeCloseTo(50000, 6)
    expect(result.dca.netTerminalWealth).toBeCloseTo(50000, 6)
    expect(result.lumpSum.totalTaxPaid).toBe(0)
    expect(result.dca.totalTaxPaid).toBe(0)
    expect(result.advantageStrategy).toBe('equal')
  })

  it('handles zero investment amount edge case', () => {
    const result = compareLumpSumVsDca(createBaseConfig({ investmentAmount: 0 }))

    expect(result.lumpSum.netTerminalWealth).toBe(0)
    expect(result.dca.netTerminalWealth).toBe(0)
    expect(result.netDifference).toBe(0)
    expect(result.percentageAdvantage).toBe(0)
    expect(result.advantageStrategy).toBe('equal')
  })

  it('clamps phasingMonths to horizonYears * 12', () => {
    const result = compareLumpSumVsDca(
      createBaseConfig({
        phasingMonths: 48,
        horizonYears: 2,
      }),
    )

    expect(result.effectivePhasingMonths).toBe(24)
    const lastYear = result.yearlyBreakdown[result.yearlyBreakdown.length - 1]
    expect(lastYear.dcaCashReserve).toBeCloseTo(0, 6)
    expect(lastYear.dcaInvestedCapital).toBeGreaterThanOrEqual(50000)
  })

  it('increases DCA wealth when uninvested cash earns interest', () => {
    const withoutCashInterest = compareLumpSumVsDca(
      createBaseConfig({
        phasingMonths: 24,
        cashInterestRate: 0,
      }),
    )
    const withCashInterest = compareLumpSumVsDca(
      createBaseConfig({
        phasingMonths: 24,
        cashInterestRate: 0.04,
      }),
    )

    expect(withCashInterest.dca.totalCashInterest).toBeGreaterThan(0)
    expect(withCashInterest.dca.grossTerminalWealth).toBeGreaterThan(withoutCashInterest.dca.grossTerminalWealth)
    expect(withCashInterest.dca.netTerminalWealth).toBeGreaterThan(withoutCashInterest.dca.netTerminalWealth)
  })

  it('applies Teilfreistellung and Sparer-Pauschbetrag to reduce tax burden', () => {
    const noExemption = compareLumpSumVsDca(
      createBaseConfig({
        teilfreistellung: 0,
        sparerPauschbetrag: 0,
      }),
    )
    const withExemptionAndAllowance = compareLumpSumVsDca(
      createBaseConfig({
        teilfreistellung: 0.3,
        sparerPauschbetrag: 2000,
      }),
    )

    expect(withExemptionAndAllowance.lumpSum.totalTaxPaid).toBeLessThan(noExemption.lumpSum.totalTaxPaid)
    expect(withExemptionAndAllowance.lumpSum.netTerminalWealth).toBeGreaterThan(noExemption.lumpSum.netTerminalWealth)
    expect(withExemptionAndAllowance.dca.totalTaxPaid).toBeLessThan(noExemption.dca.totalTaxPaid)
  })

  it('calculates Vorabpauschale during positive years and skips it in negative years', () => {
    const positiveResult = compareLumpSumVsDca(createBaseConfig({ horizonYears: 3, annualReturnRate: 0.08 }))
    const negativeResult = compareLumpSumVsDca(createBaseConfig({ horizonYears: 3, annualReturnRate: -0.05 }))

    expect(positiveResult.lumpSum.totalVorabpauschale).toBeGreaterThan(0)
    expect(positiveResult.dca.totalVorabpauschale).toBeGreaterThan(0)
    expect(negativeResult.lumpSum.totalVorabpauschale).toBe(0)
    expect(negativeResult.dca.totalVorabpauschale).toBe(0)
  })

  it('matches final yearly breakdown values with terminal outcomes', () => {
    const result = compareLumpSumVsDca(createBaseConfig({ horizonYears: 7, phasingMonths: 18 }))
    const finalYear = result.yearlyBreakdown[result.yearlyBreakdown.length - 1]

    expect(finalYear.year).toBe(7)
    expect(finalYear.lumpSumGross).toBeCloseTo(result.lumpSum.grossTerminalWealth, 6)
    expect(finalYear.lumpSumNet).toBeCloseTo(result.lumpSum.netTerminalWealth, 6)
    expect(finalYear.dcaGross).toBeCloseTo(result.dca.grossTerminalWealth, 6)
    expect(finalYear.dcaNet).toBeCloseTo(result.dca.netTerminalWealth, 6)
    expect(finalYear.netDifference).toBeCloseTo(result.netDifference, 6)
  })
})
