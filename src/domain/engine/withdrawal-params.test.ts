import { describe, it, expect } from 'vitest'
import {
  buildComparisonWithdrawalParams,
  buildGrundfreibetragPerYear,
  type CalculateComparisonStrategyParams,
} from './withdrawal-params'
import { getGrundfreibetragForYear, LATEST_TAX_YEAR } from '@domain/tax-years'

describe('buildGrundfreibetragPerYear', () => {
  it('uses the official value of each year in couple mode', () => {
    const perYear = buildGrundfreibetragPerYear(2025, 2030, { manuell: false, betrag: 23208, planningMode: 'couple' })

    expect(perYear[2026]).toBe(2 * 12348)
    expect(perYear[2026]).toBe(2 * getGrundfreibetragForYear(2026))
    expect(perYear[2025]).toBeUndefined()
    expect(Object.keys(perYear).map(Number)).toEqual([2026, 2027, 2028, 2029, 2030])
  })

  it('uses the official value of each year in individual mode', () => {
    const perYear = buildGrundfreibetragPerYear(2023, 2026, { manuell: false, betrag: 11604, planningMode: 'individual' })

    expect(perYear[2024]).toBe(getGrundfreibetragForYear(2024))
    expect(perYear[2026]).toBe(12348)
    expect(perYear[2026]).not.toBe(perYear[2024])
  })

  it('keeps the value of the latest known year after the table ends', () => {
    const perYear = buildGrundfreibetragPerYear(LATEST_TAX_YEAR, LATEST_TAX_YEAR + 3, {
      manuell: false,
      betrag: 11604,
      planningMode: 'individual',
    })

    expect(perYear[LATEST_TAX_YEAR + 3]).toBe(getGrundfreibetragForYear(LATEST_TAX_YEAR))
  })

  it('writes the manual value into each year in manual mode', () => {
    const perYear = buildGrundfreibetragPerYear(2025, 2028, { manuell: true, betrag: 20000, planningMode: 'couple' })

    expect(perYear).toEqual({ 2026: 20000, 2027: 20000, 2028: 20000 })
  })
})

describe('buildComparisonWithdrawalParams - Grundfreibetrag', () => {
  const comparisonParams = (overrides: Partial<CalculateComparisonStrategyParams>): CalculateComparisonStrategyParams => ({
    strategy: { id: 'a', name: 'A', strategie: '4prozent', rendite: 5 },
    elements: [],
    startOfIndependence: 2025,
    endOfLife: 2028,
    steuerlast: 0.26375,
    teilfreistellungsquote: 0.3,
    planningMode: 'couple',
    grundfreibetragAktiv: true,
    grundfreibetragBetrag: 11604,
    grundfreibetragManuell: false,
    steuerReduzierenEndkapitalEntspharphase: true,
    effectiveStatutoryPensionConfig: null,
    otherIncomeConfig: undefined,
    healthCareInsuranceConfig: undefined,
    birthYear: undefined,
    customLifeExpectancy: undefined,
    guenstigerPruefungAktiv: false,
    getEffectiveLifeExpectancyTable: () => 'german_2020_22',
    ...overrides,
  })
  const returnConfig = { mode: 'fixed', fixedRate: 0.05 } as const

  it('uses the official value of each year times two in couple mode', () => {
    const params = buildComparisonWithdrawalParams(comparisonParams({}), returnConfig)

    expect(params.grundfreibetragPerYear?.[2026]).toBe(2 * 12348)
  })

  it('uses the manual value in the manual mode', () => {
    const params = buildComparisonWithdrawalParams(
      comparisonParams({ grundfreibetragManuell: true, grundfreibetragBetrag: 15000 }),
      returnConfig,
    )

    expect(params.grundfreibetragPerYear).toEqual({ 2026: 15000, 2027: 15000, 2028: 15000 })
  })
})
