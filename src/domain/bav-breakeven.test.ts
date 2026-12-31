import { describe, expect, it } from 'vitest'
import {
  calculateBavBreakeven,
  createDefaultBavBreakevenInput,
} from './bav-breakeven'

describe('bav-breakeven', () => {
  it('calculates breakeven employer match percentage and marks 15% as insufficient when ETF return is much higher', () => {
    const base = createDefaultBavBreakevenInput()
    const result = calculateBavBreakeven({
      ...base,
      employerMatchRate: 0.15,
      workingSocialSecurityRate: 0,
      bavAnnualReturn: 0.03,
      etfAnnualReturn: 0.075,
    })

    expect(result.breakevenEmployerMatchPercent).toBeGreaterThan(15)
    expect(result.isCurrentMatchSufficient).toBe(false)
    expect(result.netMonthlyAdvantageAtCurrentMatch).toBeLessThan(0)
  })

  it('requires lower breakeven match when working marginal tax rate is higher', () => {
    const base = createDefaultBavBreakevenInput()
    const lowTax = calculateBavBreakeven({
      ...base,
      workingMarginalTaxRate: 0.25,
      retirementMarginalTaxRate: 0.2,
    })
    const highTax = calculateBavBreakeven({
      ...base,
      workingMarginalTaxRate: 0.45,
      retirementMarginalTaxRate: 0.2,
    })

    expect(highTax.breakevenEmployerMatchPercent).toBeLessThan(lowTax.breakevenEmployerMatchPercent)
    expect(highTax.netMonthlyOutOfPocket).toBeLessThan(lowTax.netMonthlyOutOfPocket)
  })

  it('marks bAV as sufficient when employer match exceeds breakeven', () => {
    const base = createDefaultBavBreakevenInput()
    const result = calculateBavBreakeven({
      ...base,
      employerMatchRate: 1.0,
    })

    expect(result.isCurrentMatchSufficient).toBe(true)
    expect(result.netMonthlyAdvantageAtCurrentMatch).toBeGreaterThan(0)
  })
})
