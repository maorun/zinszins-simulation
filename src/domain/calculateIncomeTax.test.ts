import { describe, it, expect } from 'vitest'
import { calculateIncomeTax } from './withdrawal'
import { calculateIncomeTaxWithProgressionsvorbehalt } from './progressionsvorbehalt'

describe('calculateIncomeTax', () => {
  it('should use default income tax rate of 18% when no rate is provided', () => {
    const withdrawalAmount = 20000
    const grundfreibetrag = 10908
    const expectedTaxableIncome = withdrawalAmount - grundfreibetrag
    const expectedTax = expectedTaxableIncome * 0.18

    const result = calculateIncomeTax(withdrawalAmount, grundfreibetrag)

    expect(result).toBe(expectedTax)
  })

  it('should use default Grundfreibetrag when not provided', () => {
    const withdrawalAmount = 20000
    const expectedTaxableIncome = withdrawalAmount - 10908 // Default grundfreibetrag[2023]
    const expectedTax = expectedTaxableIncome * 0.18

    const result = calculateIncomeTax(withdrawalAmount)

    expect(result).toBe(expectedTax)
  })

  it('should use custom income tax rate when provided', () => {
    const withdrawalAmount = 20000
    const grundfreibetrag = 10908
    const customTaxRate = 0.25
    const expectedTaxableIncome = withdrawalAmount - grundfreibetrag
    const expectedTax = expectedTaxableIncome * customTaxRate

    const result = calculateIncomeTax(withdrawalAmount, grundfreibetrag, customTaxRate)

    expect(result).toBe(expectedTax)
  })

  it('should return 0 tax when withdrawal amount is below Grundfreibetrag', () => {
    const withdrawalAmount = 5000
    const grundfreibetrag = 10908

    const result = calculateIncomeTax(withdrawalAmount, grundfreibetrag)

    expect(result).toBe(0)
  })

  it('should handle exact Grundfreibetrag amount', () => {
    const withdrawalAmount = 10908
    const grundfreibetrag = 10908

    const result = calculateIncomeTax(withdrawalAmount, grundfreibetrag)

    expect(result).toBe(0)
  })

  it('should calculate correctly with different Grundfreibetrag amounts', () => {
    const withdrawalAmount = 15000
    const customGrundfreibetrag = 12000
    const expectedTaxableIncome = withdrawalAmount - customGrundfreibetrag
    const expectedTax = expectedTaxableIncome * 0.18

    const result = calculateIncomeTax(withdrawalAmount, customGrundfreibetrag)

    expect(result).toBe(expectedTax)
  })

  it('should handle edge case with zero withdrawal amount', () => {
    const withdrawalAmount = 0
    const grundfreibetrag = 10908

    const result = calculateIncomeTax(withdrawalAmount, grundfreibetrag)

    expect(result).toBe(0)
  })

  it('should deduct the Grundfreibetrag of 2026 when no user value is given', () => {
    const result = calculateIncomeTax(20000, undefined, 0.18, false, 9, 0, 2026)

    expect(result).toBeCloseTo((20000 - 12348) * 0.18, 6)
  })

  it('should deduct the Grundfreibetrag of 2024 and 2025 when no user value is given', () => {
    expect(calculateIncomeTax(20000, undefined, 0.18, false, 9, 0, 2024)).toBeCloseTo((20000 - 11784) * 0.18, 6)
    expect(calculateIncomeTax(20000, undefined, 0.18, false, 9, 0, 2025)).toBeCloseTo((20000 - 12096) * 0.18, 6)
  })

  it('should prefer an explicit user value over the table value', () => {
    expect(calculateIncomeTax(20000, 5000, 0.18, false, 9, 0, 2026)).toBeCloseTo((20000 - 5000) * 0.18, 6)
  })

  it('should use the tariff of the year with progression-relevant income', () => {
    const result2024 = calculateIncomeTax(20000, undefined, 0.18, false, 9, 5000, 2024)
    const result2026 = calculateIncomeTax(20000, undefined, 0.18, false, 9, 5000, 2026)

    expect(result2024).toBeCloseTo(calculateIncomeTaxWithProgressionsvorbehalt(20000, 5000, false, 9, 2024), 6)
    expect(result2026).toBeCloseTo(calculateIncomeTaxWithProgressionsvorbehalt(20000, 5000, false, 9, 2026), 6)
    expect(result2024).toBeGreaterThan(0)
    expect(result2024).not.toBeCloseTo(result2026, 2)
  })

  it('should not shift the tariff with a user Grundfreibetrag when progression-relevant income exists', () => {
    const withUserValue = calculateIncomeTax(20000, 5000, 0.18, false, 9, 5000, 2026)
    const withoutUserValue = calculateIncomeTax(20000, undefined, 0.18, false, 9, 5000, 2026)

    expect(withUserValue).toBeCloseTo(withoutUserValue, 6)
  })
})
