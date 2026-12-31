import { describe, it, expect } from 'vitest'
import {
  calculateOtherIncome,
  createDefaultOtherIncomeSource,
  getIncomeTypeDisplayName,
  getTaxableOtherIncomeAmount,
  type OtherIncomeSource,
} from '../other-income'
import { calculateYearIncomeTax } from '../withdrawal/income-tax'
import { isAltersentlastungsbetragEligibleIncomeType } from '../altersentlastungsbetrag'

function createVersorgungsbezugSource(overrides: Partial<OtherIncomeSource> = {}): OtherIncomeSource {
  return {
    ...createDefaultOtherIncomeSource('versorgungsbezug'),
    id: 'beamtenpension',
    monthlyAmount: 3000,
    startYear: 2026,
    endYear: null,
    inflationRate: 2,
    taxRate: 30,
    amountType: 'gross',
    versorgungsbezugConfig: { firstPaymentYear: 2026 },
    ...overrides,
  }
}

describe('Versorgungsbezug as other income source', () => {
  it('creates a default source with a config for the current year', () => {
    const source = createDefaultOtherIncomeSource('versorgungsbezug')
    expect(source.type).toBe('versorgungsbezug')
    expect(source.amountType).toBe('gross')
    expect(source.versorgungsbezugConfig?.firstPaymentYear).toBe(new Date().getFullYear())
    expect(getIncomeTypeDisplayName('versorgungsbezug')).toBe('Versorgungsbezug (Beamtenpension)')
  })

  it('computes Freibetrag and Zuschlag in 2026 and keeps them fixed in 2030', () => {
    const result = calculateOtherIncome({ enabled: true, sources: [createVersorgungsbezugSource()] }, 2026, 2030)

    const first = result[2026].sources[0]
    expect(first.grossAnnualAmount).toBe(36000)
    expect(first.versorgungsbezugDetails).toMatchObject({
      freibetrag: 840,
      zuschlag: 252,
      werbungskostenPauschbetrag: 102,
      taxableAmount: 36000 - 840 - 252 - 102,
    })

    const later = result[2030].sources[0]
    expect(later.grossAnnualAmount).toBeCloseTo(36000 * Math.pow(1.02, 4), 6)
    expect(later.versorgungsbezugDetails?.freibetrag).toBe(840)
    expect(later.versorgungsbezugDetails?.zuschlag).toBe(252)
    expect(later.versorgungsbezugDetails?.taxableAmount).toBeCloseTo(later.grossAnnualAmount - 840 - 252 - 102, 6)
  })

  it('applies the personal tax rate only to the taxable amount', () => {
    const result = calculateOtherIncome({ enabled: true, sources: [createVersorgungsbezugSource()] }, 2026, 2026)
    const year = result[2026].sources[0]
    expect(year.taxAmount).toBeCloseTo((36000 - 840 - 252 - 102) * 0.3, 6)
    expect(year.netAnnualAmount).toBeCloseTo(36000 - year.taxAmount, 6)
  })

  it('uses the Bemessungsgrundlage of the first payment year when the simulation starts later', () => {
    const source = createVersorgungsbezugSource({
      startYear: 2030,
      monthlyAmount: 4000,
      versorgungsbezugConfig: { firstPaymentYear: 2026, firstYearMonthlyAmount: 500 },
    })
    const result = calculateOtherIncome({ enabled: true, sources: [source] }, 2030, 2030)
    const details = result[2030].sources[0].versorgungsbezugDetails
    expect(details?.freibetrag).toBeCloseTo(672, 6) // 11.2 % of 6,000 EUR
    expect(details?.zuschlag).toBe(252)
  })

  it('excludes Versorgungsbezüge from the Altersentlastungsbetrag (§ 24a EStG)', () => {
    expect(isAltersentlastungsbetragEligibleIncomeType('versorgungsbezug')).toBe(false)
  })

  it('pays nothing before the first payment year', () => {
    const source = createVersorgungsbezugSource({
      startYear: 2026,
      versorgungsbezugConfig: { firstPaymentYear: 2028 },
    })
    const result = calculateOtherIncome({ enabled: true, sources: [source] }, 2026, 2028)
    expect(result[2027].sources[0].grossAnnualAmount).toBe(0)
    expect(result[2028].sources[0].grossAnnualAmount).toBeGreaterThan(0)
  })

  it('deducts the Werbungskosten-Pauschbetrag only once for several sources in a year', () => {
    const second = createVersorgungsbezugSource({ id: 'second', monthlyAmount: 1000 })
    const result = calculateOtherIncome(
      { enabled: true, sources: [createVersorgungsbezugSource(), second] },
      2026,
      2026,
    )
    const [a, b] = result[2026].sources
    expect(a.versorgungsbezugDetails?.werbungskostenPauschbetrag).toBe(102)
    expect(b.versorgungsbezugDetails?.werbungskostenPauschbetrag).toBe(0)
    expect(b.versorgungsbezugDetails?.taxableAmount).toBeCloseTo(12000 - 840 - 252 - 0, 6)
  })

  it('skips Freibetrag and Zuschlag for a net amount', () => {
    const source = createVersorgungsbezugSource({ amountType: 'net' })
    const result = calculateOtherIncome({ enabled: true, sources: [source] }, 2026, 2026)
    expect(result[2026].sources[0].versorgungsbezugDetails).toBeUndefined()
    expect(result[2026].sources[0].taxAmount).toBe(0)
  })

  it('uses the start year as first payment year when the config is missing', () => {
    const source = createVersorgungsbezugSource({ versorgungsbezugConfig: undefined })
    const result = calculateOtherIncome({ enabled: true, sources: [source] }, 2026, 2026)
    expect(result[2026].sources[0].versorgungsbezugDetails?.freibetrag).toBe(840)
  })

  it('gives the Pauschbetrag to the next source when the first source is disabled', () => {
    const disabled = createVersorgungsbezugSource({ id: 'disabled', enabled: false })
    const active = createVersorgungsbezugSource({ id: 'active', monthlyAmount: 1000 })
    const result = calculateOtherIncome({ enabled: true, sources: [disabled, active] }, 2026, 2026)
    expect(result[2026].sources).toHaveLength(1)
    expect(result[2026].sources[0].versorgungsbezugDetails?.werbungskostenPauschbetrag).toBe(102)
  })

  it('returns the taxable part for a Versorgungsbezug and the gross amount for other sources', () => {
    expect(getTaxableOtherIncomeAmount({ grossAnnualAmount: 36000, versorgungsbezugDetails: { taxableAmount: 34806 } })).toBe(
      34806,
    )
    expect(getTaxableOtherIncomeAmount({ grossAnnualAmount: 12000 })).toBe(12000)
    expect(getTaxableOtherIncomeAmount({})).toBe(0)
  })

  it('adds only the taxable amount to the income of the withdrawal phase', () => {
    const otherIncomeData = calculateOtherIncome({ enabled: true, sources: [createVersorgungsbezugSource()] }, 2026, 2026)
    const result = calculateYearIncomeTax({
      enableGrundfreibetrag: true,
      entnahme: 0,
      year: 2026,
      getGrundfreibetragForYear: () => 12348,
      statutoryPensionData: {},
      otherIncomeData,
      healthCareInsuranceData: undefined,
      healthCareInsuranceConfig: undefined,
      incomeTaxRate: 0.3,
      kirchensteuerAktiv: false,
      kirchensteuersatz: 0,
    })
    expect(result.taxableIncome).toBeCloseTo(36000 - 840 - 252 - 102 - 12348, 6)
    expect(result.altersentlastungsbetrag).toBe(0)
  })
})
