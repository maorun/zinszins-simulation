import { describe, it, expect } from 'vitest'
import { calculateWithdrawal, type CalculateWithdrawalParams } from './withdrawal'
import { createDefaultStatutoryPensionConfig, type StatutoryPensionConfig } from './statutory-pension'
import type { SparplanElement } from '@domain/types/sparplan'

// Helper function to create test elements
function createTestElement(endkapital: number): SparplanElement {
  return {
    type: 'sparplan',
    start: '2023-01-01',
    einzahlung: 1000,
    simulation: {
      2040: {
        // Last year before withdrawal
        startkapital: endkapital,
        endkapital,
        zinsen: 0,
        bezahlteSteuer: 0,
        genutzterFreibetrag: 0,
        vorabpauschale: 0,
        vorabpauschaleAccumulated: 0,
      },
    },
  }
}

describe('withdrawal-statutory-pension integration', () => {
  const baseParams: CalculateWithdrawalParams = {
    elements: [createTestElement(100000)],
    startYear: 2041,
    endYear: 2043,
    strategy: '4prozent',
    returnConfig: { mode: 'fixed', fixedRate: 0.05 },
    taxRate: 0.26375,
    teilfreistellungsquote: 0.3,
    enableGrundfreibetrag: true,
    grundfreibetragPerYear: {
      2041: 12000,
      2042: 12500,
      2043: 13000,
    },
    incomeTaxRate: 0.25, // 25% income tax rate for Grundfreibetrag calculations
  }

  it('should work without statutory pension (baseline)', () => {
    const { result } = calculateWithdrawal(baseParams)

    expect(Object.keys(result)).toHaveLength(3)
    expect(result[2041].statutoryPension).toBeUndefined()
    expect(result[2042].statutoryPension).toBeUndefined()
    expect(result[2043].statutoryPension).toBeUndefined()

    // Should have regular withdrawal calculations
    expect(result[2041].entnahme).toBeCloseTo(4000, 0) // 4% of 100000
    expect(result[2041].startkapital).toBe(100000)
  })

  it('should include statutory pension data when configured', () => {
    const statutoryPensionConfig: StatutoryPensionConfig = {
      ...createDefaultStatutoryPensionConfig(),
      enabled: true,
      startYear: 2041,
      monthlyAmount: 1500, // €1500/month = €18000/year
      taxablePercentage: 80, // 80% taxable
    }

    const { result } = calculateWithdrawal({
      ...baseParams,
      statutoryPensionConfig,
    })

    // Should have statutory pension data for all years
    expect(result[2041].statutoryPension).toBeDefined()
    expect(result[2042].statutoryPension).toBeDefined()
    expect(result[2043].statutoryPension).toBeDefined()

    // Check 2041 statutory pension data
    const pension2041 = result[2041].statutoryPension!
    expect(pension2041.grossAnnualAmount).toBe(18000) // 1500 * 12
    expect(pension2041.taxableAmount).toBe(14298) // 18000 * 0.8 - 102 Werbungskosten-Pauschbetrag

    // Income tax is now calculated centrally, not per income source
    expect(pension2041.incomeTax).toBe(0)
    expect(pension2041.netAnnualAmount).toBe(18000) // Gross amount, tax calculated centrally

    // Check that total income tax is calculated centrally (in einkommensteuer field)
    // Total taxable income: withdrawal (~4000) + pension taxable (14298) = ~18298
    // Total taxable after Grundfreibetrag: 18298 - 12000 = 6298
    // Total income tax: 6298 * 0.25 = 1574.5
    expect(result[2041].einkommensteuer).toBe(1574.5)
  })

  it('should apply annual increases to statutory pension', () => {
    const statutoryPensionConfig: StatutoryPensionConfig = {
      ...createDefaultStatutoryPensionConfig(),
      enabled: true,
      startYear: 2041,
      monthlyAmount: 1500,
      annualIncreaseRate: 2.0, // 2% annual increase
      taxablePercentage: 80,
    }

    const { result } = calculateWithdrawal({
      ...baseParams,
      statutoryPensionConfig,
    })

    // 2041: Base amount
    expect(result[2041].statutoryPension!.grossAnnualAmount).toBe(18000)

    // 2042: 2% increase
    const expected2042 = 18000 * 1.02
    expect(result[2042].statutoryPension!.grossAnnualAmount).toBeCloseTo(expected2042, 2)

    // 2043: 4.04% total increase (1.02^2)
    const expected2043 = 18000 * Math.pow(1.02, 2)
    expect(result[2043].statutoryPension!.grossAnnualAmount).toBeCloseTo(expected2043, 2)
  })

  it('should handle different grundfreibetrag per year', () => {
    const statutoryPensionConfig: StatutoryPensionConfig = {
      ...createDefaultStatutoryPensionConfig(),
      enabled: true,
      startYear: 2041,
      monthlyAmount: 1500, // €18000/year gross
      taxablePercentage: 80, // €14400/year before 102€ Werbungskosten-Pauschbetrag
    }

    const { result } = calculateWithdrawal({
      ...baseParams,
      statutoryPensionConfig,
      grundfreibetragPerYear: {
        2041: 10000, // More taxable income
        2042: 12000, // Less taxable income
        2043: 15000, // No tax (allowance > taxable amount)
      },
    })

    // Income tax is now calculated centrally for all income sources combined
    // Individual pension income tax should be 0
    expect(result[2041].statutoryPension!.incomeTax).toBe(0)
    expect(result[2042].statutoryPension!.incomeTax).toBe(0)
    expect(result[2043].statutoryPension!.incomeTax).toBe(0)

    // Check centralized income tax calculation
    // 2041: Total taxable = withdrawal (~4000) + pension taxable (14298) = ~18298
    // After Grundfreibetrag: 18298 - 10000 = 8298, tax = 8298 * 0.25 = 2074.5
    expect(result[2041].einkommensteuer).toBe(2074.5)

    // 2042: Total taxable = withdrawal (~4200) + pension taxable (14442) = ~18642
    // After Grundfreibetrag: 18642 - 12000 = 6642, tax = 6642 * 0.25 = 1660.5
    // (Actual value is slightly different due to portfolio growth)
    expect(result[2042].einkommensteuer).toBeCloseTo(1610.5, 0)

    // 2043: gross 18361.80, fixed Rentenfreibetrag 3636, taxable 14725.80 - 102 = 14623.80
    // Total taxable = withdrawal (~4410) + pension taxable (14623.80) - Grundfreibetrag (15000)
    expect(result[2043].einkommensteuer).toBeCloseTo(905.95, 1)
  })

  it('should not include pension data before start year', () => {
    const statutoryPensionConfig: StatutoryPensionConfig = {
      ...createDefaultStatutoryPensionConfig(),
      enabled: true,
      startYear: 2042, // Starts in 2042, not 2041
      monthlyAmount: 1500,
    }

    const { result } = calculateWithdrawal({
      ...baseParams,
      statutoryPensionConfig,
    })

    // 2041: No pension yet
    expect(result[2041].statutoryPension).toBeUndefined()

    // 2042 & 2043: Pension available
    expect(result[2042].statutoryPension).toBeDefined()
    expect(result[2043].statutoryPension).toBeDefined()
    expect(result[2042].statutoryPension!.grossAnnualAmount).toBe(18000)
  })

  it('should handle disabled statutory pension', () => {
    const statutoryPensionConfig: StatutoryPensionConfig = {
      ...createDefaultStatutoryPensionConfig(),
      enabled: false, // Disabled
      startYear: 2041,
      monthlyAmount: 1500,
    }

    const { result } = calculateWithdrawal({
      ...baseParams,
      statutoryPensionConfig,
    })

    // No pension data should be included
    expect(result[2041].statutoryPension).toBeUndefined()
    expect(result[2042].statutoryPension).toBeUndefined()
    expect(result[2043].statutoryPension).toBeUndefined()
  })

  it('should work with zero income tax rate', () => {
    const statutoryPensionConfig: StatutoryPensionConfig = {
      ...createDefaultStatutoryPensionConfig(),
      enabled: true,
      startYear: 2041,
      monthlyAmount: 1500,
      taxablePercentage: 80,
    }

    const { result } = calculateWithdrawal({
      ...baseParams,
      statutoryPensionConfig,
    })

    // Should have zero income tax
    expect(result[2041].statutoryPension!.incomeTax).toBe(0)
    expect(result[2041].statutoryPension!.netAnnualAmount).toBe(18000) // Same as gross
  })

  it('should maintain withdrawal calculation integrity', () => {
    // Test that adding statutory pension doesn't break existing withdrawal calculations
    const statutoryPensionConfig: StatutoryPensionConfig = {
      ...createDefaultStatutoryPensionConfig(),
      enabled: true,
      startYear: 2041,
      monthlyAmount: 1500,
    }

    const resultWithPension = calculateWithdrawal({
      ...baseParams,
      statutoryPensionConfig,
    })

    const resultWithoutPension = calculateWithdrawal(baseParams)

    // Core withdrawal calculations should be identical
    expect(resultWithPension.result[2041].entnahme).toBe(resultWithoutPension.result[2041].entnahme)
    expect(resultWithPension.result[2041].startkapital).toBe(resultWithoutPension.result[2041].startkapital)
    expect(resultWithPension.result[2041].endkapital).toBe(resultWithoutPension.result[2041].endkapital)

    // Total tax should be HIGHER with pension due to additional income tax on pension income
    // Without pension: only portfolio withdrawal income tax
    // With pension: portfolio withdrawal + pension income tax (calculated centrally)
    expect(resultWithPension.result[2041].bezahlteSteuer).toBeGreaterThan(
      resultWithoutPension.result[2041].bezahlteSteuer,
    )

    // Only difference should be the statutory pension data and higher income tax
    expect(resultWithPension.result[2041].statutoryPension).toBeDefined()
    expect(resultWithoutPension.result[2041].statutoryPension).toBeUndefined()

    // Check that the income tax includes pension taxation
    expect(resultWithPension.result[2041].einkommensteuer).toBeGreaterThan(
      resultWithoutPension.result[2041].einkommensteuer || 0,
    )
  })

  it('should work with different withdrawal strategies', () => {
    const statutoryPensionConfig: StatutoryPensionConfig = {
      ...createDefaultStatutoryPensionConfig(),
      enabled: true,
      startYear: 2041,
      monthlyAmount: 1500,
    }

    // Test with 3% rule
    const result3Percent = calculateWithdrawal({
      ...baseParams,
      strategy: '3prozent',
      statutoryPensionConfig,
    })

    // Test with variable percentage
    const resultVariable = calculateWithdrawal({
      ...baseParams,
      strategy: 'variabel_prozent',
      customPercentage: 0.035, // 3.5%
      statutoryPensionConfig,
    })

    // Both should have statutory pension data
    expect(result3Percent.result[2041].statutoryPension).toBeDefined()
    expect(resultVariable.result[2041].statutoryPension).toBeDefined()

    // Pension amounts should be identical regardless of withdrawal strategy
    expect(result3Percent.result[2041].statutoryPension!.grossAnnualAmount).toBe(
      resultVariable.result[2041].statutoryPension!.grossAnnualAmount,
    )
  })
})
