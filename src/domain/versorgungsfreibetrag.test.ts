import { describe, it, expect } from 'vitest'
import {
  WERBUNGSKOSTEN_PAUSCHBETRAG_VERSORGUNGSBEZUG,
  calculateVersorgungsbezugTaxation,
  calculateVersorgungsfreibetrag,
  getVersorgungsfreibetragTableRow,
} from './versorgungsfreibetrag'

describe('getVersorgungsfreibetragTableRow (§ 19 Abs. 2 EStG)', () => {
  it('returns the official values for a first payment in 2026', () => {
    expect(getVersorgungsfreibetragTableRow(2026)).toEqual({ percentage: 11.2, maxAmount: 840, zuschlag: 252 })
  })

  it('returns the official values for the table anchors', () => {
    expect(getVersorgungsfreibetragTableRow(2005)).toEqual({ percentage: 40, maxAmount: 3000, zuschlag: 900 })
    expect(getVersorgungsfreibetragTableRow(2006)).toEqual({ percentage: 38.4, maxAmount: 2880, zuschlag: 864 })
    expect(getVersorgungsfreibetragTableRow(2020)).toEqual({ percentage: 16, maxAmount: 1200, zuschlag: 360 })
    expect(getVersorgungsfreibetragTableRow(2021)).toEqual({ percentage: 15.2, maxAmount: 1140, zuschlag: 342 })
    expect(getVersorgungsfreibetragTableRow(2039)).toEqual({ percentage: 0.8, maxAmount: 60, zuschlag: 18 })
  })

  it('uses the 2005 row for earlier years and zero from 2040', () => {
    expect(getVersorgungsfreibetragTableRow(1998)).toEqual({ percentage: 40, maxAmount: 3000, zuschlag: 900 })
    expect(getVersorgungsfreibetragTableRow(2040)).toEqual({ percentage: 0, maxAmount: 0, zuschlag: 0 })
    expect(getVersorgungsfreibetragTableRow(2055)).toEqual({ percentage: 0, maxAmount: 0, zuschlag: 0 })
  })

  it('keeps maxAmount and zuschlag consistent with the percentage for every year', () => {
    for (let year = 2005; year <= 2040; year++) {
      const row = getVersorgungsfreibetragTableRow(year)
      expect(row.maxAmount).toBeCloseTo(row.percentage * 75, 6)
      expect(row.zuschlag).toBeCloseTo(row.percentage * 22.5, 6)
    }
  })
})

describe('calculateVersorgungsfreibetrag', () => {
  it('caps the Freibetrag at the Höchstbetrag for a high pension (first payment 2026)', () => {
    const result = calculateVersorgungsfreibetrag(2026, 36000)
    expect(result.freibetrag).toBe(840)
    expect(result.zuschlag).toBe(252)
    expect(result.percentage).toBe(11.2)
    expect(result.maxAmount).toBe(840)
  })

  it('uses the percentage of the first-year pension below the cap', () => {
    // 500 EUR/month = 6,000 EUR/year; 11.2 % = 672 EUR
    const result = calculateVersorgungsfreibetrag(2026, 6000)
    expect(result.freibetrag).toBeCloseTo(672, 6)
    expect(result.zuschlag).toBe(252)
  })

  it('returns zero for a non-positive pension', () => {
    expect(calculateVersorgungsfreibetrag(2026, 0)).toMatchObject({ freibetrag: 0, zuschlag: 0 })
    expect(calculateVersorgungsfreibetrag(2026, -100)).toMatchObject({ freibetrag: 0, zuschlag: 0 })
  })
})

describe('calculateVersorgungsbezugTaxation', () => {
  it('deducts Freibetrag, Zuschlag and Werbungskosten-Pauschbetrag in the first year (2026)', () => {
    const result = calculateVersorgungsbezugTaxation({
      firstPaymentYear: 2026,
      firstYearAnnualBezug: 36000,
      annualBezug: 36000,
    })
    expect(WERBUNGSKOSTEN_PAUSCHBETRAG_VERSORGUNGSBEZUG).toBe(102)
    expect(result.freibetrag).toBe(840)
    expect(result.zuschlag).toBe(252)
    expect(result.werbungskostenPauschbetrag).toBe(102)
    expect(result.taxableAmount).toBe(36000 - 840 - 252 - 102)
  })

  it('keeps Freibetrag and Zuschlag fixed in euro in 2030 while the pension grows', () => {
    const first = calculateVersorgungsbezugTaxation({
      firstPaymentYear: 2026,
      firstYearAnnualBezug: 36000,
      annualBezug: 36000,
    })
    const grown = 36000 * Math.pow(1.02, 4)
    const later = calculateVersorgungsbezugTaxation({
      firstPaymentYear: 2026,
      firstYearAnnualBezug: 36000,
      annualBezug: grown,
    })
    expect(later.freibetrag).toBe(first.freibetrag)
    expect(later.zuschlag).toBe(first.zuschlag)
    expect(later.freibetrag).toBe(840)
    expect(later.zuschlag).toBe(252)
    expect(later.taxableAmount).toBeCloseTo(grown - 840 - 252 - 102, 6)
  })

  it('keeps a percentage-based Freibetrag fixed when the pension is below the cap', () => {
    const later = calculateVersorgungsbezugTaxation({
      firstPaymentYear: 2026,
      firstYearAnnualBezug: 6000,
      annualBezug: 7000,
    })
    expect(later.freibetrag).toBeCloseTo(672, 6)
    expect(later.zuschlag).toBe(252)
    expect(later.taxableAmount).toBeCloseTo(7000 - 672 - 252 - 102, 6)
  })

  it('never lets the deductions exceed the pension', () => {
    const result = calculateVersorgungsbezugTaxation({
      firstPaymentYear: 2026,
      firstYearAnnualBezug: 300,
      annualBezug: 300,
    })
    expect(result.freibetrag + result.zuschlag + result.werbungskostenPauschbetrag).toBeLessThanOrEqual(300)
    expect(result.taxableAmount).toBe(0)
  })

  it('omits the Pauschbetrag when it was already used by another source', () => {
    const result = calculateVersorgungsbezugTaxation({
      firstPaymentYear: 2026,
      firstYearAnnualBezug: 36000,
      annualBezug: 36000,
      includeWerbungskostenPauschbetrag: false,
    })
    expect(result.werbungskostenPauschbetrag).toBe(0)
    expect(result.taxableAmount).toBe(36000 - 840 - 252)
  })

  it('returns zero for a zero pension', () => {
    const result = calculateVersorgungsbezugTaxation({
      firstPaymentYear: 2026,
      firstYearAnnualBezug: 0,
      annualBezug: 0,
    })
    expect(result).toMatchObject({ freibetrag: 0, zuschlag: 0, werbungskostenPauschbetrag: 0, taxableAmount: 0 })
  })
})
