import { describe, expect, it } from 'vitest'
import {
  calculateVorabpauschaleLiquidity,
  DEFAULT_VORABPAUSCHALE_LIQUIDITY_INPUT,
} from './vorabpauschale-liquidity'

describe('calculateVorabpauschaleLiquidity', () => {
  it('calculates Basisertrag, January tax debit, and monthly reserve for standard positive return', () => {
    const result = calculateVorabpauschaleLiquidity({
      ...DEFAULT_VORABPAUSCHALE_LIQUIDITY_INPUT,
      currentCashReserve: 0,
    })

    // 100,000 * 2.53% * 0.7 = 1,771.00
    expect(result.basisertrag).toBeCloseTo(1771, 2)
    expect(result.actualGain).toBeCloseTo(7000, 2)
    expect(result.vorabpauschaleBeforeTeilfreistellung).toBeCloseTo(1771, 2)
    // 1,771 * (1 - 0.30) = 1,239.70
    expect(result.taxableBeforeAllowance).toBeCloseTo(1239.7, 2)
    expect(result.taxableAfterAllowance).toBeCloseTo(1239.7, 2)
    // 1,239.70 * 26.375% = 326.970875
    expect(result.januaryTaxDebit).toBeCloseTo(326.97, 2)
    expect(result.monthlyReserveNeeded).toBeCloseTo(326.970875 / 12, 2)
    expect(result.isCappedByReturn).toBe(false)
    expect(result.isZeroDueToNegativeReturn).toBe(false)
    expect(result.isCoveredByAllowance).toBe(false)
  })

  it('caps Vorabpauschale at actual gain when positive return is below Basisertrag', () => {
    const result = calculateVorabpauschaleLiquidity({
      ...DEFAULT_VORABPAUSCHALE_LIQUIDITY_INPUT,
      expectedReturnPercent: 1,
      currentCashReserve: 0,
    })

    expect(result.basisertrag).toBeCloseTo(1771, 2)
    expect(result.actualGain).toBeCloseTo(1000, 2)
    expect(result.vorabpauschaleBeforeTeilfreistellung).toBeCloseTo(1000, 2)
    expect(result.taxableBeforeAllowance).toBeCloseTo(700, 2)
    expect(result.januaryTaxDebit).toBeCloseTo(700 * 0.26375, 2)
    expect(result.isCappedByReturn).toBe(true)
    expect(result.isZeroDueToNegativeReturn).toBe(false)
  })

  it('returns zero Vorabpauschale and zero tax debit on negative or zero return', () => {
    const negativeResult = calculateVorabpauschaleLiquidity({
      ...DEFAULT_VORABPAUSCHALE_LIQUIDITY_INPUT,
      expectedReturnPercent: -5,
      currentCashReserve: 100,
    })

    expect(negativeResult.basisertrag).toBeCloseTo(1771, 2)
    expect(negativeResult.actualGain).toBeCloseTo(-5000, 2)
    expect(negativeResult.vorabpauschaleBeforeTeilfreistellung).toBe(0)
    expect(negativeResult.januaryTaxDebit).toBe(0)
    expect(negativeResult.monthlyReserveNeeded).toBe(0)
    expect(negativeResult.hasShortfall).toBe(false)
    expect(negativeResult.cashSurplus).toBeCloseTo(100, 2)
    expect(negativeResult.isZeroDueToNegativeReturn).toBe(true)
  })

  it('reduces or eliminates tax debit when Sparer-Pauschbetrag is available', () => {
    const partialCoverage = calculateVorabpauschaleLiquidity({
      ...DEFAULT_VORABPAUSCHALE_LIQUIDITY_INPUT,
      remainingSparerPauschbetrag: 500,
      currentCashReserve: 0,
    })

    expect(partialCoverage.allowanceUsed).toBeCloseTo(500, 2)
    expect(partialCoverage.taxableAfterAllowance).toBeCloseTo(739.7, 2)
    expect(partialCoverage.januaryTaxDebit).toBeCloseTo(739.7 * 0.26375, 2)
    expect(partialCoverage.isCoveredByAllowance).toBe(false)

    const fullCoverage = calculateVorabpauschaleLiquidity({
      ...DEFAULT_VORABPAUSCHALE_LIQUIDITY_INPUT,
      remainingSparerPauschbetrag: 2000,
      currentCashReserve: 0,
    })

    expect(fullCoverage.allowanceUsed).toBeCloseTo(1239.7, 2)
    expect(fullCoverage.taxableAfterAllowance).toBe(0)
    expect(fullCoverage.januaryTaxDebit).toBe(0)
    expect(fullCoverage.isCoveredByAllowance).toBe(true)
    expect(fullCoverage.hasShortfall).toBe(false)
  })

  it('detects cash reserve shortfall and surplus accurately', () => {
    const shortfallResult = calculateVorabpauschaleLiquidity({
      ...DEFAULT_VORABPAUSCHALE_LIQUIDITY_INPUT,
      currentCashReserve: 200,
    })

    expect(shortfallResult.hasShortfall).toBe(true)
    expect(shortfallResult.shortfall).toBeCloseTo(326.970875 - 200, 2)
    expect(shortfallResult.cashSurplus).toBe(0)

    const coveredResult = calculateVorabpauschaleLiquidity({
      ...DEFAULT_VORABPAUSCHALE_LIQUIDITY_INPUT,
      currentCashReserve: 500,
    })

    expect(coveredResult.hasShortfall).toBe(false)
    expect(coveredResult.shortfall).toBe(0)
    expect(coveredResult.cashSurplus).toBeCloseTo(500 - 326.970875, 2)
  })
})
