import { describe, expect, it } from 'vitest'
import {
  calculateNvBescheinigung,
  createDefaultNvBescheinigungInput,
  getNvThresholds,
} from './nv-bescheinigung'

describe('nv-bescheinigung', () => {
  it('computes statutory thresholds for single and married retirees', () => {
    const single = getNvThresholds('single')
    expect(single.grundfreibetrag).toBe(12_348)
    expect(single.sparerPauschbetrag).toBe(1_000)
    expect(single.sonderausgabenPauschbetrag).toBe(36)
    expect(single.totalThreshold).toBe(13_384)

    const married = getNvThresholds('married')
    expect(married.totalThreshold).toBe(26_768)
  })

  it('approves eligibility and computes avoided withholding tax when below threshold', () => {
    const defaults = createDefaultNvBescheinigungInput()
    const result = calculateNvBescheinigung(defaults)

    // 8,000 + (5,000 * 0.7 = 3,500) = 11,500 <= 13,384
    expect(result.isEligible).toBe(true)
    expect(result.remainingHeadroom).toBe(13_384 - 11_500)
    // (3,500 - 1,000) * 0.26375 = 659.375
    expect(result.avoidedWithholdingTax).toBeCloseTo(2500 * 0.26375, 4)
  })

  it('rejects eligibility when total income exceeds threshold', () => {
    const defaults = createDefaultNvBescheinigungInput()
    const result = calculateNvBescheinigung({
      ...defaults,
      taxablePensionAndOtherIncome: 15_000,
    })

    expect(result.isEligible).toBe(false)
    expect(result.avoidedWithholdingTax).toBe(0)
    expect(result.excessIncome).toBeGreaterThan(0)
  })
})
