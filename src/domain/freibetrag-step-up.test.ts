import { describe, expect, it } from 'vitest'
import {
  calculateFreibetragStepUp,
  createDefaultFreibetragStepUpInput,
  getStatutorySparerPauschbetrag,
} from './freibetrag-step-up'

describe('freibetrag-step-up', () => {
  it('returns 1,000 EUR for single and 2,000 EUR for married', () => {
    expect(getStatutorySparerPauschbetrag('single')).toBe(1000)
    expect(getStatutorySparerPauschbetrag('married')).toBe(2000)
  })

  it('computes exact unused allowance and required gross ETF sale with 30% Teilfreistellung', () => {
    const result = calculateFreibetragStepUp({
      filingStatus: 'single',
      alreadyUsedFreibetrag: 300,
      etfTeilfreistellungsquote: 30,
      unrealizedGainRatio: 50,
    })

    expect(result.annualFreibetrag).toBe(1000)
    expect(result.unusedFreibetrag).toBe(700)
    expect(result.taxableFractionOfGain).toBeCloseTo(0.7, 6)
    expect(result.requiredGrossGain).toBeCloseTo(1000, 4)
    expect(result.requiredGrossSaleAmount).toBeCloseTo(2000, 4)
    expect(result.estimatedFutureTaxSaved).toBeCloseTo(700 * 0.26375, 4)
  })

  it('handles married allowance and zero remaining allowance', () => {
    const defaults = createDefaultFreibetragStepUpInput()
    const married = calculateFreibetragStepUp({ ...defaults, filingStatus: 'married', alreadyUsedFreibetrag: 500 })
    expect(married.unusedFreibetrag).toBe(1500)
    expect(married.requiredGrossGain).toBeCloseTo(1500 / 0.7, 4)

    const exhausted = calculateFreibetragStepUp({ ...defaults, alreadyUsedFreibetrag: 1500 })
    expect(exhausted.unusedFreibetrag).toBe(0)
    expect(exhausted.requiredGrossGain).toBe(0)
    expect(exhausted.requiredGrossSaleAmount).toBe(0)
    expect(exhausted.estimatedFutureTaxSaved).toBe(0)
  })
})
