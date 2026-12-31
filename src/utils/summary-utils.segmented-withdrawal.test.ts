import { describe, it, expect } from 'vitest'
import { extractWithdrawalMetrics, getEnhancedSummary } from './summary-utils'
import type { WithdrawalResult } from '@domain/withdrawal'
import type { WithdrawalSegment } from '@domain/types/withdrawal'
import type { SparplanElement } from '@domain/types/sparplan'

describe('extractWithdrawalMetrics - Segmented Withdrawal', () => {
  it('should fix the specific issue scenario with 3 segments (4k monthly + 4k monthly + variable percentage)', () => {
    // This test replicates the exact scenario from the issue:
    // Segment 1 (2040-2045): Monthly withdrawal strategy with 4,000€/month
    // Segment 2 (2046-2049): Monthly withdrawal strategy with 4,000€/month
    // Segment 3 (2050-2080): Variable percentage strategy with 0.05%
    const mockWithdrawalResult: WithdrawalResult = {}

    // Segment 1: 2040-2045 (6 years) - Fixed monthly 4,000€
    for (let year = 2040; year <= 2045; year++) {
      mockWithdrawalResult[year] = {
        startkapital: 1000000,
        entnahme: 48000, // 4,000€ * 12 months
        endkapital: 980000,
        bezahlteSteuer: 5000,
        genutzterFreibetrag: 2000,
        zinsen: 28000,
        monatlicheEntnahme: 4000, // Fixed monthly amount
      }
    }

    // Segment 2: 2046-2049 (4 years) - Fixed monthly 4,000€ with inflation
    for (let year = 2046; year <= 2049; year++) {
      const inflationFactor = Math.pow(1.02, year - 2040) // 2% inflation
      const adjustedMonthly = 4000 * inflationFactor
      mockWithdrawalResult[year] = {
        startkapital: 900000,
        entnahme: adjustedMonthly * 12,
        endkapital: 870000,
        bezahlteSteuer: 5000,
        genutzterFreibetrag: 2000,
        zinsen: 25000,
        monatlicheEntnahme: adjustedMonthly,
      }
    }

    // Segment 3: 2050-2080 (31 years) - Variable percentage strategy with 0.05%
    // This should result in much higher monthly amounts as the portfolio is large
    for (let year = 2050; year <= 2080; year++) {
      const portfolioValue = 800000 + (year - 2050) * 15000 // Growing portfolio
      const annualWithdrawal = portfolioValue * 0.05 // 5% withdrawal rate
      const monthlyAmount = annualWithdrawal / 12

      mockWithdrawalResult[year] = {
        startkapital: portfolioValue,
        entnahme: annualWithdrawal,
        endkapital: portfolioValue * 0.95,
        bezahlteSteuer: 8000,
        genutzterFreibetrag: 2000,
        zinsen: 35000,
        monatlicheEntnahme: monthlyAmount, // Should be much higher than 4,000€
      }
    }

    const result = extractWithdrawalMetrics(mockWithdrawalResult)

    // Before the fix, this would show ~4,000€ (first year only)
    // After the fix, this should show a proper weighted average across all segments

    // Verify the average is higher than the base 4,000€ from the first segments
    expect(result.averageMonthlyWithdrawal).toBeGreaterThan(4000)

    // The result should be a weighted average considering:
    // - 10 years of ~4,000€ monthly (segments 1&2)
    // - 31 years of ~3,333€+ monthly (segment 3 with 5% strategy)

    // Calculate expected: For the 31 years of 5% strategy on 800k+ portfolio,
    // monthly amounts start at 800k*0.05/12 = 3,333€ and grow to higher amounts

    // Since segment 3 has 31 out of 41 years and higher amounts,
    // the average should be significantly influenced by segment 3
    expect(result.averageMonthlyWithdrawal).toBeGreaterThan(4200)

    expect(result.totalYears).toBe(41) // 2040-2080
  })

  it('should calculate correct average monthly withdrawal for segmented withdrawal with mixed strategies', () => {
    // Create a mock withdrawal result representing the issue scenario:
    // Segment 1 (2040-2045): 6 years with 4,000€/month fixed
    // Segment 2 (2046-2049): 4 years with 4,000€/month fixed
    // Segment 3 (2050-2080): 31 years with variable percentage (higher amounts)
    const mockWithdrawalResult: WithdrawalResult = {}

    // Segment 1: 2040-2045 (6 years) - Fixed monthly 4,000€
    for (let year = 2040; year <= 2045; year++) {
      mockWithdrawalResult[year] = {
        startkapital: 500000,
        entnahme: 48000, // 4,000€ * 12 months
        endkapital: 480000,
        bezahlteSteuer: 5000,
        genutzterFreibetrag: 2000,
        zinsen: 25000,
        monatlicheEntnahme: 4000, // Fixed monthly amount
      }
    }

    // Segment 2: 2046-2049 (4 years) - Fixed monthly 4,000€ with slight inflation
    for (let year = 2046; year <= 2049; year++) {
      const inflationFactor = Math.pow(1.02, year - 2040) // 2% inflation
      const adjustedMonthly = 4000 * inflationFactor
      mockWithdrawalResult[year] = {
        startkapital: 450000,
        entnahme: adjustedMonthly * 12,
        endkapital: 430000,
        bezahlteSteuer: 5000,
        genutzterFreibetrag: 2000,
        zinsen: 22000,
        monatlicheEntnahme: adjustedMonthly,
      }
    }

    // Segment 3: 2050-2080 (31 years) - Variable percentage strategy with much higher amounts
    for (let year = 2050; year <= 2080; year++) {
      const portfolioValue = 800000 + (year - 2050) * 20000 // Growing portfolio starting higher
      const annualWithdrawal = portfolioValue * 0.05 // 5% withdrawal rate
      const monthlyAmount = annualWithdrawal / 12

      mockWithdrawalResult[year] = {
        startkapital: portfolioValue,
        entnahme: annualWithdrawal,
        endkapital: portfolioValue * 0.95,
        bezahlteSteuer: 8000,
        genutzterFreibetrag: 2000,
        zinsen: 30000,
        monatlicheEntnahme: monthlyAmount, // Much higher than 4,000€
      }
    }

    const result = extractWithdrawalMetrics(mockWithdrawalResult)

    // Calculate expected weighted average
    const allYears = Object.keys(mockWithdrawalResult).map(Number)
    const totalMonthlySum = allYears.reduce((sum, year) => {
      return sum + (mockWithdrawalResult[year].monatlicheEntnahme || 0)
    }, 0)
    const expectedAverage = totalMonthlySum / allYears.length

    // The fix should calculate a proper weighted average, not just use the first year's 4,000€
    expect(result.averageMonthlyWithdrawal).toBeCloseTo(expectedAverage, 2)

    // Verify it's significantly higher than the first year's amount (4,000€)
    // With the test data: 10 years of ~4,000€ + 31 years of 3,333€+ = average should be higher than 4,000€
    expect(result.averageMonthlyWithdrawal).toBeGreaterThan(4000)

    // Verify total years calculation
    expect(result.totalYears).toBe(41) // 2040-2080 = 41 years

    // Verify total withdrawn is sum of all annual withdrawals
    const expectedTotalWithdrawn = allYears.reduce((sum, year) => {
      return sum + mockWithdrawalResult[year].entnahme
    }, 0)
    expect(result.totalWithdrawn).toBeCloseTo(expectedTotalWithdrawn, 2)
  })

  it('should handle withdrawal result with missing monthly data gracefully', () => {
    const mockWithdrawalResult: WithdrawalResult = {
      2040: {
        startkapital: 500000,
        entnahme: 48000,
        endkapital: 480000,
        bezahlteSteuer: 5000,
        genutzterFreibetrag: 2000,
        zinsen: 25000,
        // No monatlicheEntnahme field
      },
      2041: {
        startkapital: 480000,
        entnahme: 50000,
        endkapital: 460000,
        bezahlteSteuer: 5000,
        genutzterFreibetrag: 2000,
        zinsen: 25000,
        // No monatlicheEntnahme field
      },
    }

    const result = extractWithdrawalMetrics(mockWithdrawalResult)

    // Should fall back to annual withdrawal / 12
    const expectedFallbackAverage = (48000 + 50000) / 2 / 12
    expect(result.averageMonthlyWithdrawal).toBeCloseTo(expectedFallbackAverage, 2)
  })

  it('should handle single year withdrawal correctly', () => {
    const mockWithdrawalResult: WithdrawalResult = {
      2040: {
        startkapital: 500000,
        entnahme: 48000,
        endkapital: 480000,
        bezahlteSteuer: 5000,
        genutzterFreibetrag: 2000,
        zinsen: 25000,
        monatlicheEntnahme: 4000,
      },
    }

    const result = extractWithdrawalMetrics(mockWithdrawalResult)

    expect(result.averageMonthlyWithdrawal).toBe(4000)
    expect(result.totalYears).toBe(1)
    expect(result.totalWithdrawn).toBe(48000)
  })

  it('should handle empty withdrawal result', () => {
    const mockWithdrawalResult: WithdrawalResult = {}

    const result = extractWithdrawalMetrics(mockWithdrawalResult)

    expect(result.averageMonthlyWithdrawal).toBe(0)
    expect(result.totalYears).toBe(0)
    expect(result.totalWithdrawn).toBe(0)
    expect(result.finalCapital).toBe(0)
  })

  it('should calculate correct average for mixed monthly and non-monthly data', () => {
    const mockWithdrawalResult: WithdrawalResult = {
      2040: {
        startkapital: 500000,
        entnahme: 48000,
        endkapital: 480000,
        bezahlteSteuer: 5000,
        genutzterFreibetrag: 2000,
        zinsen: 25000,
        monatlicheEntnahme: 4000, // Has monthly data
      },
      2041: {
        startkapital: 480000,
        entnahme: 50000,
        endkapital: 460000,
        bezahlteSteuer: 5000,
        genutzterFreibetrag: 2000,
        zinsen: 25000,
        // No monthly data - will be excluded from monthly average calculation
      },
      2042: {
        startkapital: 460000,
        entnahme: 60000,
        endkapital: 440000,
        bezahlteSteuer: 5000,
        genutzterFreibetrag: 2000,
        zinsen: 25000,
        monatlicheEntnahme: 5000, // Has monthly data
      },
    }

    const result = extractWithdrawalMetrics(mockWithdrawalResult)

    // Should average only the years with monthly data: (4000 + 5000) / 2 = 4500
    expect(result.averageMonthlyWithdrawal).toBe(4500)
    expect(result.totalYears).toBe(3)
    expect(result.totalWithdrawn).toBe(158000) // 48000 + 50000 + 60000
  })

  it('should include net refilled cash cushion in segment endkapital and final endkapitalEntspharphase', () => {
    const savingsElements: SparplanElement[] = [
      {
        start: '2026-01-01',
        type: 'einmalzahlung',
        gewinn: 0,
        einzahlung: 500000,
        simulation: {
          2040: {
            startkapital: 500000,
            zinsen: 475000,
            endkapital: 975000,
            bezahlteSteuer: 0,
            genutzterFreibetrag: 0,
            vorabpauschale: 0,
            vorabpauschaleAccumulated: 0,
          },
        },
      },
    ]

    const segments: WithdrawalSegment[] = [
      {
        id: 'seg-1',
        name: 'Hauptphase',
        startYear: 2041,
        endYear: 2045,
        strategy: 'bucket_strategie',
        withdrawalFrequency: 'yearly',
        returnConfig: { mode: 'fixed', fixedRate: 0.07 },
        bucketConfig: {
          initialCashCushion: 100000,
          refillThreshold: 25000,
          refillPercentage: 0.5,
          baseWithdrawalRate: 0.04,
        },
      },
      {
        id: 'seg-2',
        name: 'In Gesetzliche rente',
        startYear: 2046,
        endYear: 2050,
        strategy: 'bucket_strategie',
        withdrawalFrequency: 'monthly',
        returnConfig: { mode: 'fixed', fixedRate: 0.07 },
        bucketConfig: {
          initialCashCushion: 100000,
          refillThreshold: 25000,
          refillPercentage: 0.5,
          baseWithdrawalRate: 0.04,
        },
      },
    ]

    const withdrawalResult: WithdrawalResult = {
      2041: {
        startkapital: 975000,
        entnahme: 39000,
        endkapital: 960000,
        bezahlteSteuer: 2000,
        genutzterFreibetrag: 1000,
        zinsen: 65000,
        cashCushionStart: 100000,
        cashCushionEnd: 120000,
      },
      2045: {
        startkapital: 900000,
        entnahme: 42000,
        endkapital: 850000,
        bezahlteSteuer: 2000,
        genutzterFreibetrag: 1000,
        zinsen: 60000,
        cashCushionStart: 180000,
        cashCushionEnd: 200000,
      },
      2046: {
        startkapital: 950000,
        entnahme: 24000,
        endkapital: 965000,
        bezahlteSteuer: 1500,
        genutzterFreibetrag: 1000,
        zinsen: 65000,
        monatlicheEntnahme: 2000,
        cashCushionStart: 100000,
        cashCushionEnd: 120000,
      },
      2050: {
        startkapital: 1050000,
        entnahme: 26000,
        endkapital: 980000,
        bezahlteSteuer: 1500,
        genutzterFreibetrag: 1000,
        zinsen: 70000,
        monatlicheEntnahme: 2166,
        cashCushionStart: 180000,
        cashCushionEnd: 250000,
      },
    }

    const summary = getEnhancedSummary(savingsElements, 2026, 2040, withdrawalResult, true, segments)

    // Segment 1: 850,000 + (200,000 - 100,000) = 950,000
    expect(summary.withdrawalSegments?.[0].endkapital).toBe(950000)
    // Segment 2 starts with Segment 1's endkapital (950,000) and ends with 980,000 + (250,000 - 100,000) = 1,130,000
    expect(summary.withdrawalSegments?.[1].startkapital).toBe(950000)
    expect(summary.withdrawalSegments?.[1].endkapital).toBe(1130000)
    // Overall end capital includes the net refilled cash cushion of the final segment
    expect(summary.endkapitalEntspharphase).toBe(1130000)
  })
})
