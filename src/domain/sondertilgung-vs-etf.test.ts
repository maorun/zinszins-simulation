import { describe, expect, it } from 'vitest'
import { compareSondertilgungVsEtf, type SondertilgungVsEtfInput } from './sondertilgung-vs-etf'

const BASE_INPUT: SondertilgungVsEtfInput = {
  loanPrincipal: 300000,
  loanInterestRatePercent: 3.5,
  monthlyRegularPayment: 1500,
  annualSurplusCash: 5000,
  annualSondertilgungLimitPercent: 5,
  etfGrossReturnPercent: 7.0,
  horizonYears: 10,
}

describe('compareSondertilgungVsEtf', () => {
  it('computes loan interest savings, debt reduction, and after-tax ETF value over horizon', () => {
    const result = compareSondertilgungVsEtf(BASE_INPUT)

    expect(result.yearlyBreakdown).toHaveLength(10)
    expect(result.totalSondertilgungPaid).toBe(50000)
    expect(result.savedLoanInterest).toBeGreaterThan(0)
    expect(result.remainingDebtWithSondertilgung).toBeLessThan(result.remainingDebtBaseline)
    expect(result.remainingDebtReduction).toBeCloseTo(
      result.totalSondertilgungPaid + result.savedLoanInterest,
      2,
    )

    // Verify German ETF tax: 26.375% Abgeltungsteuer+SolZ with 30% Teilfreistellung = 18.4625% on gain
    const expectedGain = result.etfGrossTerminalValue - result.totalSondertilgungPaid
    expect(result.etfTaxAmount).toBeCloseTo(expectedGain * 0.26375 * 0.7, 2)
    expect(result.etfAfterTaxTerminalValue).toBeCloseTo(
      result.etfGrossTerminalValue - result.etfTaxAmount,
      2,
    )

    // At 7% gross ETF return vs 3.5% loan rate, ETF should win
    expect(result.winner).toBe('etf')
    expect(result.netAdvantageEuros).toBeGreaterThan(0)
  })

  it('finds an accurate break-even ETF gross return above the loan interest rate', () => {
    const result = compareSondertilgungVsEtf(BASE_INPUT)

    expect(result.breakEvenEtfGrossReturnPercent).toBeGreaterThan(BASE_INPUT.loanInterestRatePercent)
    expect(result.breakEvenEtfGrossReturnPercent).toBeLessThan(6.0)

    const atBreakEven = compareSondertilgungVsEtf({
      ...BASE_INPUT,
      etfGrossReturnPercent: result.breakEvenEtfGrossReturnPercent,
    })
    expect(Math.abs(atBreakEven.netAdvantageEuros)).toBeLessThan(0.5)

    const belowBreakEven = compareSondertilgungVsEtf({
      ...BASE_INPUT,
      etfGrossReturnPercent: result.breakEvenEtfGrossReturnPercent - 1.5,
    })
    expect(belowBreakEven.winner).toBe('sondertilgung')
    expect(belowBreakEven.netAdvantageEuros).toBeLessThan(0)
  })

  it('caps annual Sondertilgung at the annual Sondertilgung limit', () => {
    const result = compareSondertilgungVsEtf({
      ...BASE_INPUT,
      loanPrincipal: 200000,
      annualSurplusCash: 25000,
      annualSondertilgungLimitPercent: 5, // max 10,000 EUR/year
      horizonYears: 5,
    })

    expect(result.totalSondertilgungPaid).toBe(50000)
    expect(result.yearlyBreakdown.every(entry => entry.sondertilgungPaid === 10000)).toBe(true)
  })

  it('handles early loan payoff when Sondertilgung eliminates remaining debt before horizon', () => {
    const result = compareSondertilgungVsEtf({
      loanPrincipal: 60000,
      loanInterestRatePercent: 4.0,
      monthlyRegularPayment: 1000,
      annualSurplusCash: 10000,
      annualSondertilgungLimitPercent: 20,
      etfGrossReturnPercent: 6.0,
      horizonYears: 10,
    })

    expect(result.remainingDebtWithSondertilgung).toBe(0)
    expect(result.yearlyBreakdown[9].sondertilgungPaid).toBe(0)
    expect(result.totalSondertilgungPaid).toBeLessThan(100000)
  })

  it('handles edge cases: zero principal, zero horizon, zero surplus, zero interest, zero limit', () => {
    const zeroPrincipal = compareSondertilgungVsEtf({ ...BASE_INPUT, loanPrincipal: 0 })
    expect(zeroPrincipal.yearlyBreakdown).toHaveLength(0)
    expect(zeroPrincipal.winner).toBe('tie')
    expect(zeroPrincipal.breakEvenEtfGrossReturnPercent).toBe(0)

    const zeroHorizon = compareSondertilgungVsEtf({ ...BASE_INPUT, horizonYears: 0 })
    expect(zeroHorizon.yearlyBreakdown).toHaveLength(0)
    expect(zeroHorizon.winner).toBe('tie')

    const zeroSurplus = compareSondertilgungVsEtf({ ...BASE_INPUT, annualSurplusCash: 0 })
    expect(zeroSurplus.totalSondertilgungPaid).toBe(0)
    expect(zeroSurplus.savedLoanInterest).toBe(0)
    expect(zeroSurplus.winner).toBe('tie')
    expect(zeroSurplus.breakEvenEtfGrossReturnPercent).toBe(0)

    const zeroInterest = compareSondertilgungVsEtf({ ...BASE_INPUT, loanInterestRatePercent: 0 })
    expect(zeroInterest.savedLoanInterest).toBe(0)
    expect(zeroInterest.breakEvenEtfGrossReturnPercent).toBe(0)

    const zeroLimit = compareSondertilgungVsEtf({ ...BASE_INPUT, annualSondertilgungLimitPercent: 0 })
    expect(zeroLimit.totalSondertilgungPaid).toBe(0)
    expect(zeroLimit.savedLoanInterest).toBe(0)
  })
})
