import { describe, expect, it } from 'vitest'
import {
  calculateFamilienheimExemption,
  createDefaultFamilienheimInput,
} from './familienheim-exemption'

describe('familienheim-exemption', () => {
  it('grants full exemption for spouse regardless of living area when staying 10 years', () => {
    const base = createDefaultFamilienheimInput()
    const result = calculateFamilienheimExemption({
      ...base,
      heirType: 'spouse',
      livingAreaSqm: 350,
      staysTenYearsSelfOccupied: true,
    })

    expect(result.exemptShare).toBe(1)
    expect(result.taxablePropertyValue).toBe(0)
    expect(result.estimatedInheritanceTax).toBe(0)
  })

  it('applies pro-rata taxation for children above 200 sqm', () => {
    const result = calculateFamilienheimExemption({
      heirType: 'child',
      propertyMarketValue: 600_000,
      livingAreaSqm: 250,
      staysTenYearsSelfOccupied: true,
      otherInheritedAssets: 350_000,
    })

    // 200 / 250 = 80% exempt -> 480,000 exempt, 120,000 taxable property
    // total = 120,000 + 350,000 - 400,000 allowance = 70,000 taxable -> 7% = 4,900 EUR
    expect(result.exemptShare).toBe(0.8)
    expect(result.exemptPropertyValue).toBe(480_000)
    expect(result.taxablePropertyValue).toBe(120_000)
    expect(result.totalTaxableEstateAfterAllowance).toBe(70_000)
    expect(result.estimatedInheritanceTax).toBe(4_900)
  })

  it('triggers full clawback when 10-year self-occupancy rule is violated', () => {
    const base = createDefaultFamilienheimInput()
    const result = calculateFamilienheimExemption({
      ...base,
      heirType: 'spouse',
      staysTenYearsSelfOccupied: false,
    })

    expect(result.clawbackTriggered).toBe(true)
    expect(result.exemptShare).toBe(0)
    expect(result.taxablePropertyValue).toBe(base.propertyMarketValue)
    expect(result.estimatedInheritanceTax).toBeGreaterThan(0)
  })
})
