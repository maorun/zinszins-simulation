/**
 * Tests for Depot-auf-Kind-Strategie (Child's Depot Tax Optimization)
 */

import { describe, it, expect } from 'vitest'
import { calculateIncomeTax } from './income-tax-tariff'
import { calculateSolidaritaetszuschlag } from './solidaritaetszuschlag'
import { getGrundfreibetragForYear } from './tax-years'
import {
  simulateDepotAufKind,
  type DepotAufKindConfig,
} from './depot-auf-kind'


describe('simulateDepotAufKind - Child with Other Income', () => {
  it('should calculate income tax when child has other income', () => {
    const config: DepotAufKindConfig = {
      childName: 'Nina',
      birthYear: 2007,
      initialDepotValue: 40000,
      expectedAnnualReturn: 0.05,
      assetType: 'equity_fund',
      hasOtherIncome: true,
      otherAnnualIncome: 5000, // Apprenticeship income
      parentMarginalTaxRate: 0.38,
      simulationYears: 3,
      startYear: 2024,
    }

    const result = simulateDepotAufKind(config)
    result.yearlyResults.forEach((yearResult) => {
      expect(yearResult.otherIncome).toBe(5000)
      expect(yearResult.totalTaxableIncome).toBeGreaterThanOrEqual(yearResult.otherIncome)
    })
  })

  it('should not charge income tax below Grundfreibetrag', () => {
    const config: DepotAufKindConfig = {
      childName: 'Felix',
      birthYear: 2008,
      initialDepotValue: 10000,
      expectedAnnualReturn: 0.03,
      assetType: 'equity_fund',
      hasOtherIncome: true,
      otherAnnualIncome: 8000, // Below Grundfreibetrag
      parentMarginalTaxRate: 0.35,
      simulationYears: 2,
      startYear: 2024,
    }

    const result = simulateDepotAufKind(config)
    result.yearlyResults.forEach((yearResult) => {
      // Income tax should be 0 or minimal if total income is below Grundfreibetrag
      if (yearResult.totalTaxableIncome < getGrundfreibetragForYear(yearResult.year)) {
        expect(yearResult.incomeTaxOnOtherIncome).toBe(0)
      }
    })
  })
})

describe('simulateDepotAufKind - Summary Statistics', () => {
  const summaryConfig: DepotAufKindConfig = {
    childName: 'Julia',
    birthYear: 2011,
    initialDepotValue: 60000,
    expectedAnnualReturn: 0.07,
    assetType: 'equity_fund',
    hasOtherIncome: false,
    otherAnnualIncome: 0,
    parentMarginalTaxRate: 0.42,
    simulationYears: 8,
    startYear: 2024,
  }

  it('should calculate total returns correctly', () => {
    const result = simulateDepotAufKind(summaryConfig)
    const manualSum = result.yearlyResults.reduce((sum, yr) => sum + yr.investmentReturn, 0)
    expect(result.summary.totalReturns).toBeCloseTo(manualSum, 2)
  })

  it('should calculate total tax paid by child', () => {
    const result = simulateDepotAufKind(summaryConfig)
    const manualSum = result.yearlyResults.reduce((sum, yr) => sum + yr.totalTax, 0)
    expect(result.summary.totalTaxPaidByChild).toBeCloseTo(manualSum, 2)
  })

  it('should calculate effective tax rates', () => {
    const result = simulateDepotAufKind(summaryConfig)
    expect(result.summary.effectiveTaxRateChild).toBeGreaterThan(0)
    expect(result.summary.effectiveTaxRateChild).toBeLessThan(1)
    expect(result.summary.effectiveTaxRateParent).toBeGreaterThan(result.summary.effectiveTaxRateChild)
  })

  it('should calculate average annual tax savings', () => {
    const result = simulateDepotAufKind(summaryConfig)
    const expectedAverage = result.summary.totalTaxSavings / summaryConfig.simulationYears
    expect(result.summary.averageAnnualTaxSavings).toBeCloseTo(expectedAverage, 2)
  })

  it('should show final depot value for child', () => {
    const result = simulateDepotAufKind(summaryConfig)
    expect(result.summary.finalDepotValue).toBeGreaterThan(summaryConfig.initialDepotValue)
  })

  it('should show child depot outperforms parent depot', () => {
    const result = simulateDepotAufKind(summaryConfig)
    expect(result.summary.finalDepotValue).toBeGreaterThan(result.summary.finalDepotValueIfParent)
  })
})

describe('simulateDepotAufKind - Edge Cases', () => {
  it('should handle zero return rate', () => {
    const config: DepotAufKindConfig = {
      childName: 'Zero',
      birthYear: 2010,
      initialDepotValue: 10000,
      expectedAnnualReturn: 0,
      assetType: 'savings_account',
      hasOtherIncome: false,
      otherAnnualIncome: 0,
      parentMarginalTaxRate: 0.30,
      simulationYears: 3,
      startYear: 2024,
    }

    const result = simulateDepotAufKind(config)
    result.yearlyResults.forEach((yearResult) => {
      expect(yearResult.investmentReturn).toBe(0)
      expect(yearResult.totalTax).toBe(0)
    })
  })

  it('should handle single year simulation', () => {
    const config: DepotAufKindConfig = {
      childName: 'OneYear',
      birthYear: 2015,
      initialDepotValue: 25000,
      expectedAnnualReturn: 0.04,
      assetType: 'mixed_fund',
      hasOtherIncome: false,
      otherAnnualIncome: 0,
      parentMarginalTaxRate: 0.35,
      simulationYears: 1,
      startYear: 2024,
    }

    const result = simulateDepotAufKind(config)
    expect(result.yearlyResults).toHaveLength(1)
    expect(result.yearlyResults[0].year).toBe(2024)
  })

  it('should handle very small depot values', () => {
    const config: DepotAufKindConfig = {
      childName: 'Small',
      birthYear: 2012,
      initialDepotValue: 100,
      expectedAnnualReturn: 0.05,
      assetType: 'equity_fund',
      hasOtherIncome: false,
      otherAnnualIncome: 0,
      parentMarginalTaxRate: 0.30,
      simulationYears: 5,
      startYear: 2024,
    }

    const result = simulateDepotAufKind(config)
    expect(result.yearlyResults).toHaveLength(5)
    // With small values, Sparerpauschbetrag should cover all taxes
    result.yearlyResults.forEach((yearResult) => {
      expect(yearResult.capitalGainsTaxAfterExemption).toBe(0)
    })
  })

  it('should handle very large depot values', () => {
    const config: DepotAufKindConfig = {
      childName: 'Large',
      birthYear: 2008,
      initialDepotValue: 500000,
      expectedAnnualReturn: 0.06,
      assetType: 'equity_fund',
      hasOtherIncome: false,
      otherAnnualIncome: 0,
      parentMarginalTaxRate: 0.42,
      simulationYears: 3,
      startYear: 2024,
    }

    const result = simulateDepotAufKind(config)
    expect(result.yearlyResults).toHaveLength(3)
    // With large values, Sparerpauschbetrag should be fully utilized
    result.yearlyResults.forEach((yearResult) => {
      expect(yearResult.sparerpauschbetragApplied).toBeLessThanOrEqual(1000)
      expect(yearResult.capitalGainsTaxAfterExemption).toBeGreaterThan(0)
    })
  })
})

describe('simulateDepotAufKind - Realistic Scenarios', () => {
  it('should handle typical middle-class family scenario', () => {
    const config: DepotAufKindConfig = {
      childName: 'Lena',
      birthYear: 2012,
      initialDepotValue: 40000,
      expectedAnnualReturn: 0.055, // 5.5% typical equity fund
      assetType: 'equity_fund',
      hasOtherIncome: false,
      otherAnnualIncome: 0,
      parentMarginalTaxRate: 0.35, // Middle-class tax rate
      simulationYears: 7, // Until age 19 (study start)
      startYear: 2024,
    }

    const result = simulateDepotAufKind(config)

    // Should show meaningful tax savings
    expect(result.summary.totalTaxSavings).toBeGreaterThan(1000)
    expect(result.summary.effectiveTaxRateChild).toBeLessThan(0.10) // <10% effective rate
    expect(result.summary.finalDepotValue).toBeGreaterThan(55000) // Significant growth
  })

  it('should handle high-income family scenario', () => {
    const config: DepotAufKindConfig = {
      childName: 'Maximilian',
      birthYear: 2010,
      initialDepotValue: 100000,
      expectedAnnualReturn: 0.06,
      assetType: 'equity_fund',
      hasOtherIncome: false,
      otherAnnualIncome: 0,
      parentMarginalTaxRate: 0.45, // Top tax bracket (Reichensteuer)
      simulationYears: 10,
      startYear: 2024,
    }

    const result = simulateDepotAufKind(config)

    // High-income families should see even greater tax savings
    expect(result.summary.totalTaxSavings).toBeGreaterThan(5000)
    expect(result.summary.effectiveTaxRateParent).toBeGreaterThan(0.08) // Adjusted - Vorabpauschale reduces effective rate
    expect(result.summary.effectiveTaxRateChild).toBeLessThan(0.15)
  })

  it('should handle apprenticeship scenario with income', () => {
    const config: DepotAufKindConfig = {
      childName: 'Jonas',
      birthYear: 2008,
      initialDepotValue: 30000,
      expectedAnnualReturn: 0.04,
      assetType: 'mixed_fund',
      hasOtherIncome: true,
      otherAnnualIncome: 10000, // Typical apprenticeship income
      parentMarginalTaxRate: 0.38,
      simulationYears: 3, // 3-year apprenticeship
      startYear: 2024,
    }

    const result = simulateDepotAufKind(config)

    // Even with other income, should still save on taxes
    expect(result.summary.totalTaxSavings).toBeGreaterThan(0)
    // Total income should stay below high tax brackets
    result.yearlyResults.forEach((yearResult) => {
      expect(yearResult.totalTaxableIncome).toBeLessThan(30000)
    })
  })
})

describe('simulateDepotAufKind - exact tariff and Soli Freigrenze', () => {
  const incomeOnlyConfig = (otherAnnualIncome: number, startYear: number): DepotAufKindConfig => ({
    childName: 'Tarif',
    birthYear: 2008,
    initialDepotValue: 0, // no capital gains: isolates the income tax on other income
    expectedAnnualReturn: 0.05,
    assetType: 'equity_fund',
    hasOtherIncome: true,
    otherAnnualIncome,
    parentMarginalTaxRate: 0.35,
    simulationYears: 1,
    startYear,
  })

  it('should tax a child income of 14,000 EUR in 2026 with the official § 32a tariff', () => {
    const [year2026] = simulateDepotAufKind(incomeOnlyConfig(14000, 2026)).yearlyResults

    expect(year2026.incomeTaxOnOtherIncome).toBe(calculateIncomeTax(14000, 2026))
    // § 32a EStG 2026: y = (14,000 - 12,348) / 10,000; tax = floor((914.51 * y + 1,400) * y) = 256 EUR
    expect(year2026.incomeTaxOnOtherIncome).toBe(256)
  })

  it('should charge 0 EUR Soli below the Soli Freigrenze', () => {
    const [year2026] = simulateDepotAufKind(incomeOnlyConfig(14000, 2026)).yearlyResults

    expect(calculateSolidaritaetszuschlag(year2026.incomeTaxOnOtherIncome, 'individual', 2026).isExempt).toBe(true)
    expect(year2026.solidaritySurcharge).toBe(0)
    expect(year2026.totalTax).toBe(year2026.incomeTaxOnOtherIncome)
  })

  it('should apply Soli to the income tax above the Soli Freigrenze', () => {
    const [year2026] = simulateDepotAufKind(incomeOnlyConfig(120000, 2026)).yearlyResults
    const expectedSoli = calculateSolidaritaetszuschlag(calculateIncomeTax(120000, 2026), 'individual', 2026).soli

    expect(expectedSoli).toBeGreaterThan(0)
    expect(year2026.solidaritySurcharge).toBe(expectedSoli)
    expect(year2026.totalTax).toBe(year2026.incomeTaxOnOtherIncome + expectedSoli)
  })

  it('should apply the Grundfreibetrag of 2026 (12,348 EUR) and not the 2024 value', () => {
    expect(getGrundfreibetragForYear(2026)).toBe(12348)

    const atAllowance = simulateDepotAufKind(incomeOnlyConfig(12348, 2026)).yearlyResults[0]
    expect(atAllowance.incomeTaxOnOtherIncome).toBe(0)

    const aboveAllowance = simulateDepotAufKind(incomeOnlyConfig(13000, 2026)).yearlyResults[0]
    expect(aboveAllowance.incomeTaxOnOtherIncome).toBe(calculateIncomeTax(13000, 2026))
    expect(aboveAllowance.incomeTaxOnOtherIncome).toBeGreaterThan(0)
  })

  it('should use the tariff of each simulation year', () => {
    const result = simulateDepotAufKind({ ...incomeOnlyConfig(20000, 2024), simulationYears: 3 })

    expect(result.yearlyResults.map((r) => r.incomeTaxOnOtherIncome)).toEqual([
      calculateIncomeTax(20000, 2024),
      calculateIncomeTax(20000, 2025),
      calculateIncomeTax(20000, 2026),
    ])
    expect(calculateIncomeTax(20000, 2024)).toBeGreaterThan(calculateIncomeTax(20000, 2026))
  })
})
