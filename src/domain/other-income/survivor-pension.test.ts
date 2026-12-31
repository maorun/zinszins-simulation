import { describe, it, expect } from 'vitest'
import {
  calculateOtherIncome,
  syncSurvivorPensionMonthlyAmount,
  createDefaultOtherIncomeSource,
  getIncomeTypeDisplayName,
  getTaxableOtherIncomeAmount,
  type OtherIncomeSource,
} from '../other-income'
import { isAltersentlastungsbetragEligibleIncomeType } from '../altersentlastungsbetrag'

function createSurvivorPensionSource(overrides: Partial<OtherIncomeSource> = {}): OtherIncomeSource {
  return {
    ...createDefaultOtherIncomeSource('survivor_pension'),
    id: 'witwenrente',
    startYear: 2030,
    endYear: null,
    inflationRate: 0,
    taxRate: 20,
    amountType: 'gross',
    survivorPensionConfig: {
      partnerMonthlyPension: 2000,
      partnerPensionStartYear: 2015,
      ownNetMonthlyIncome: 0,
      numberOfChildren: 0,
    },
    ...overrides,
  }
}

describe('Survivor pension as other income source', () => {
  it('creates a default source with a config', () => {
    const source = createDefaultOtherIncomeSource('survivor_pension')
    expect(source.type).toBe('survivor_pension')
    expect(source.amountType).toBe('gross')
    expect(source.survivorPensionConfig).toBeDefined()
    expect(source.survivorPensionConfig?.ownNetMonthlyIncome).toBe(0)
    expect(getIncomeTypeDisplayName('survivor_pension')).toBe('Hinterbliebenenrente (Witwenrente)')
  })

  it('pays 55 % of the partner pension without own income', () => {
    const result = calculateOtherIncome({ enabled: true, sources: [createSurvivorPensionSource()] }, 2030, 2032)
    expect(result[2030].sources[0].grossMonthlyAmount).toBeCloseTo(1100, 6)
    expect(result[2030].sources[0].grossAnnualAmount).toBeCloseTo(13200, 6)
    expect(result[2030].sources[0].survivorPensionDetails?.offsetMonthly).toBe(0)
  })

  it('applies the income offset of § 97 SGB VI with own income', () => {
    const source = createSurvivorPensionSource({
      survivorPensionConfig: {
        partnerMonthlyPension: 2000,
        partnerPensionStartYear: 2015,
        ownNetMonthlyIncome: 2000,
        numberOfChildren: 0,
      },
    })
    const result = calculateOtherIncome({ enabled: true, sources: [source] }, 2030, 2030)
    const freibetrag = 26.4 * 42.52
    const expectedMonthly = 1100 - 0.4 * (2000 - freibetrag)
    expect(result[2030].sources[0].grossMonthlyAmount).toBeCloseTo(expectedMonthly, 6)
    expect(result[2030].sources[0].survivorPensionDetails?.freibetragMonthly).toBeCloseTo(freibetrag, 6)
  })

  it('taxes the pension with the Besteuerungsanteil of the first pension of the partner', () => {
    const result = calculateOtherIncome({ enabled: true, sources: [createSurvivorPensionSource()] }, 2030, 2033)
    const details = result[2030].sources[0].survivorPensionDetails
    expect(details?.besteuerungsanteil).toBe(70)
    // Rentenfreibetrag: 30 % of the gross annual amount of the year after the start (13,200 EUR)
    expect(details?.rentenfreibetrag).toBeCloseTo(3960, 6)
    expect(details?.taxableAmount).toBeCloseTo(9240, 6)
    expect(result[2033].sources[0].survivorPensionDetails?.rentenfreibetrag).toBeCloseTo(3960, 6)
    expect(result[2030].sources[0].taxAmount).toBeCloseTo(9240 * 0.2, 6)
  })

  it('feeds the taxable part into the taxable income of the withdrawal phase', () => {
    const result = calculateOtherIncome({ enabled: true, sources: [createSurvivorPensionSource()] }, 2030, 2030)
    expect(getTaxableOtherIncomeAmount(result[2030].sources[0])).toBeCloseTo(9240, 6)
  })

  it('adjusts the pension with the inflation rate of the source', () => {
    const source = createSurvivorPensionSource({ inflationRate: 2 })
    const result = calculateOtherIncome({ enabled: true, sources: [source] }, 2030, 2032)
    expect(result[2032].sources[0].grossAnnualAmount).toBeCloseTo(13200 * 1.02 ** 2, 6)
  })

  it('pays nothing before the start year', () => {
    const result = calculateOtherIncome({ enabled: true, sources: [createSurvivorPensionSource()] }, 2028, 2029)
    expect(result[2029].sources).toHaveLength(0)
  })

  it('is not eligible for the Altersentlastungsbetrag', () => {
    expect(isAltersentlastungsbetragEligibleIncomeType('survivor_pension')).toBe(false)
  })

  it('keeps the fixed Rentenfreibetrag while the pension grows with inflation', () => {
    const source = createSurvivorPensionSource({ inflationRate: 2 })
    const result = calculateOtherIncome({ enabled: true, sources: [source] }, 2030, 2033)
    // Gross annual amount of the year after the start: 13,200 x 1.02 = 13,464 EUR; 30 % stay tax-free
    const expectedFreibetrag = 13200 * 1.02 * 0.3
    expect(result[2030].sources[0].survivorPensionDetails?.rentenfreibetrag).toBeCloseTo(expectedFreibetrag, 6)
    expect(result[2033].sources[0].survivorPensionDetails?.rentenfreibetrag).toBeCloseTo(expectedFreibetrag, 6)
    expect(result[2033].sources[0].survivorPensionDetails?.taxableAmount).toBeCloseTo(
      13200 * 1.02 ** 3 - expectedFreibetrag,
      6,
    )
  })

  it('raises the Freibetrag with children and lowers the offset', () => {
    const config = { partnerMonthlyPension: 2000, partnerPensionStartYear: 2015, ownNetMonthlyIncome: 2000 }
    const withoutChild = createSurvivorPensionSource({ survivorPensionConfig: { ...config, numberOfChildren: 0 } })
    const withChild = createSurvivorPensionSource({ survivorPensionConfig: { ...config, numberOfChildren: 1 } })
    const resultNoChild = calculateOtherIncome({ enabled: true, sources: [withoutChild] }, 2030, 2030)
    const resultChild = calculateOtherIncome({ enabled: true, sources: [withChild] }, 2030, 2030)
    const diff =
      (resultChild[2030].sources[0].survivorPensionDetails?.survivorPensionMonthly ?? 0) -
      (resultNoChild[2030].sources[0].survivorPensionDetails?.survivorPensionMonthly ?? 0)
    expect(diff).toBeCloseTo(0.4 * 5.6 * 42.52, 6)
  })

  it('uses the table Rentenwert for a start year inside the table and grows it afterwards', () => {
    const source = createSurvivorPensionSource({
      startYear: 2026,
      inflationRate: 2,
      survivorPensionConfig: {
        partnerMonthlyPension: 2000,
        partnerPensionStartYear: 2015,
        ownNetMonthlyIncome: 2000,
        numberOfChildren: 0,
      },
    })
    const result = calculateOtherIncome({ enabled: true, sources: [source] }, 2026, 2028)
    expect(result[2026].sources[0].survivorPensionDetails?.freibetragMonthly).toBeCloseTo(26.4 * 42.52, 6)
    expect(result[2028].sources[0].survivorPensionDetails?.freibetragMonthly).toBeCloseTo(26.4 * 42.52 * 1.02 ** 2, 6)
  })

  it('handles a negative adjustment rate without a negative pension', () => {
    const source = createSurvivorPensionSource({ inflationRate: -2 })
    const result = calculateOtherIncome({ enabled: true, sources: [source] }, 2030, 2032)
    expect(result[2032].sources[0].grossMonthlyAmount).toBeCloseTo(1100 * 0.98 ** 2, 6)
  })

  it('uses the entered amount of a net source and adds no taxable part', () => {
    const source = createSurvivorPensionSource({ amountType: 'net', monthlyAmount: 900 })
    const result = calculateOtherIncome({ enabled: true, sources: [source] }, 2030, 2030)
    const year = result[2030].sources[0]
    expect(year.survivorPensionDetails).toBeUndefined()
    expect(year.grossMonthlyAmount).toBeCloseTo(900, 6)
    expect(year.taxAmount).toBe(0)
    expect(getTaxableOtherIncomeAmount(year)).toBeCloseTo(10800, 6)
  })

  describe('syncSurvivorPensionMonthlyAmount', () => {
    it('sets the monthly amount to the calculated pension of the start year', () => {
      const source = createSurvivorPensionSource({ monthlyAmount: 5 })
      expect(syncSurvivorPensionMonthlyAmount(source).monthlyAmount).toBeCloseTo(1100, 2)
    })

    it('follows a change of the start year and of the adjustment rate', () => {
      const config = { partnerMonthlyPension: 2000, partnerPensionStartYear: 2015, ownNetMonthlyIncome: 2000, numberOfChildren: 0 }
      const early = syncSurvivorPensionMonthlyAmount(
        createSurvivorPensionSource({ startYear: 2026, survivorPensionConfig: config }),
      )
      const late = syncSurvivorPensionMonthlyAmount(
        createSurvivorPensionSource({ startYear: 2036, inflationRate: 2, survivorPensionConfig: config }),
      )
      expect(early.monthlyAmount).toBeCloseTo(1100 - 0.4 * (2000 - 26.4 * 42.52), 2)
      expect(late.monthlyAmount).toBeCloseTo(1100 - 0.4 * (2000 - 26.4 * 42.52 * 1.02 ** 10), 2)
      expect(late.monthlyAmount).toBeGreaterThan(early.monthlyAmount)
    })

    it('leaves net sources and other types unchanged', () => {
      const net = createSurvivorPensionSource({ amountType: 'net', monthlyAmount: 900 })
      expect(syncSurvivorPensionMonthlyAmount(net)).toBe(net)
      const rental = createDefaultOtherIncomeSource('rental')
      expect(syncSurvivorPensionMonthlyAmount(rental)).toBe(rental)
    })
  })

  it('uses the start year of the source when the partner start year is later', () => {
    const source = createSurvivorPensionSource({
      survivorPensionConfig: {
        partnerMonthlyPension: 2000,
        partnerPensionStartYear: 2040,
        ownNetMonthlyIncome: 0,
        numberOfChildren: 0,
      },
    })
    const result = calculateOtherIncome({ enabled: true, sources: [source] }, 2030, 2030)
    // Besteuerungsanteil of the year 2030: 82.5 + 0.5 * 7 = 86 %
    expect(result[2030].sources[0].survivorPensionDetails?.besteuerungsanteil).toBe(86)
  })

  it('stays finite and not negative for an adjustment rate of -150 percent', () => {
    const source = createSurvivorPensionSource({ inflationRate: -150 })
    const result = calculateOtherIncome({ enabled: true, sources: [source] }, 2030, 2033)
    for (const year of [2030, 2031, 2032, 2033]) {
      const gross = result[year].sources[0].grossMonthlyAmount
      expect(Number.isFinite(gross)).toBe(true)
      expect(gross).toBeGreaterThanOrEqual(0)
    }
  })

  it('uses the monthly amount and the source start year when the config is missing', () => {
    const source = createSurvivorPensionSource({ monthlyAmount: 1000, survivorPensionConfig: undefined })
    const result = calculateOtherIncome({ enabled: true, sources: [source] }, 2030, 2031)
    const details = result[2030].sources[0].survivorPensionDetails
    expect(result[2030].sources[0].grossMonthlyAmount).toBeCloseTo(1000, 6)
    // Besteuerungsanteil of the year 2030 (86 %) applies and 14 % stay tax-free
    expect(details?.besteuerungsanteil).toBe(86)
    expect(details?.rentenfreibetrag).toBeCloseTo(12000 * 0.14, 6)
    expect(getTaxableOtherIncomeAmount(result[2030].sources[0])).toBeCloseTo(12000 * 0.86, 6)
  })

  it('replaces invalid config numbers with safe values', () => {
    const source = createSurvivorPensionSource({
      survivorPensionConfig: {
        partnerMonthlyPension: Number.NaN,
        partnerPensionStartYear: Number.NaN,
        ownNetMonthlyIncome: -100,
        numberOfChildren: Number.POSITIVE_INFINITY,
      },
    })
    const result = calculateOtherIncome({ enabled: true, sources: [source] }, 2030, 2031)
    for (const year of [2030, 2031]) {
      const yearResult = result[year].sources[0]
      expect(Number.isFinite(yearResult.grossAnnualAmount)).toBe(true)
      expect(Number.isFinite(yearResult.taxAmount)).toBe(true)
      expect(yearResult.grossAnnualAmount).toBe(0)
    }
  })

  it('does not sync the monthly amount of a source without a config', () => {
    const source = createSurvivorPensionSource({ monthlyAmount: 1000, survivorPensionConfig: undefined })
    expect(syncSurvivorPensionMonthlyAmount(source)).toBe(source)
  })
})
