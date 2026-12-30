import { describe, expect, it } from 'vitest'
import { OFFICIAL_BASISZINSEN } from './basiszins-table'
import {
  EARLIEST_TAX_PRESET_YEAR,
  getTaxYearPreset,
  LATEST_STATUTORY_TAX_YEAR,
  TAX_YEAR_PRESETS,
  validateTaxYearPresets,
} from './tax-year-presets'

describe('TAX_YEAR_PRESETS', () => {
  it('exposes exact statutory values for 2024', () => {
    expect(TAX_YEAR_PRESETS[2024]).toEqual({
      year: 2024,
      grundfreibetragSingle: 11784,
      grundfreibetragCouple: 23568,
      sparerPauschbetragSingle: 1000,
      sparerPauschbetragCouple: 2000,
      basiszinsPercent: 2.29,
      bbgHealthCareMonthly: 5175,
      bbgPensionMonthlyWest: 7550,
      isProjected: false,
    })
  })

  it('exposes exact statutory values for 2025', () => {
    expect(TAX_YEAR_PRESETS[2025]).toEqual({
      year: 2025,
      grundfreibetragSingle: 12096,
      grundfreibetragCouple: 24192,
      sparerPauschbetragSingle: 1000,
      sparerPauschbetragCouple: 2000,
      basiszinsPercent: 2.53,
      bbgHealthCareMonthly: 5512.5,
      bbgPensionMonthlyWest: 8050,
      isProjected: false,
    })
  })

  it('exposes exact statutory values for 2026', () => {
    expect(TAX_YEAR_PRESETS[2026]).toEqual({
      year: 2026,
      grundfreibetragSingle: 12348,
      grundfreibetragCouple: 24696,
      sparerPauschbetragSingle: 1000,
      sparerPauschbetragCouple: 2000,
      basiszinsPercent: 3.2,
      bbgHealthCareMonthly: 5812.5,
      bbgPensionMonthlyWest: 8450,
      isProjected: false,
    })
  })

  it('keeps basiszinsPercent consistent with OFFICIAL_BASISZINSEN', () => {
    for (const year of [2024, 2025, 2026] as const) {
      const expected = Math.round(OFFICIAL_BASISZINSEN[year] * 10000) / 100
      expect(TAX_YEAR_PRESETS[year].basiszinsPercent).toBe(expected)
    }
  })

  it('defines expected statutory year boundaries', () => {
    expect(EARLIEST_TAX_PRESET_YEAR).toBe(2024)
    expect(LATEST_STATUTORY_TAX_YEAR).toBe(2026)
  })
})

describe('getTaxYearPreset', () => {
  it('returns statutory presets for 2024, 2025, and 2026', () => {
    expect(getTaxYearPreset(2024)).toBe(TAX_YEAR_PRESETS[2024])
    expect(getTaxYearPreset(2025)).toBe(TAX_YEAR_PRESETS[2025])
    expect(getTaxYearPreset(2026)).toBe(TAX_YEAR_PRESETS[2026])
  })

  it('falls back deterministically to 2026 statutory values for 2027+ by default', () => {
    const preset2027 = getTaxYearPreset(2027)
    const preset2030 = getTaxYearPreset(2030)

    expect(preset2027).toEqual({
      ...TAX_YEAR_PRESETS[2026],
      year: 2027,
      isProjected: true,
    })
    expect(preset2030).toEqual({
      ...TAX_YEAR_PRESETS[2026],
      year: 2030,
      isProjected: true,
    })
    expect(getTaxYearPreset(2027)).toEqual(preset2027)
  })

  it('supports deterministic inflation indexing for 2027+', () => {
    const preset2027 = getTaxYearPreset(2027, { annualInflationRate: 0.02 })
    const preset2028 = getTaxYearPreset(2028, { annualInflationRate: 0.02 })

    expect(preset2027.year).toBe(2027)
    expect(preset2027.isProjected).toBe(true)
    expect(preset2027.grundfreibetragSingle).toBe(Math.round(12348 * 1.02))
    expect(preset2027.grundfreibetragCouple).toBe(preset2027.grundfreibetragSingle * 2)
    expect(preset2027.bbgHealthCareMonthly).toBe(Math.round(5812.5 * 1.02 * 100) / 100)
    expect(preset2027.bbgPensionMonthlyWest).toBe(Math.round(8450 * 1.02 * 100) / 100)
    expect(preset2027.sparerPauschbetragSingle).toBe(1000)
    expect(preset2027.sparerPauschbetragCouple).toBe(2000)
    expect(preset2027.basiszinsPercent).toBe(3.2)

    expect(preset2028.grundfreibetragSingle).toBe(Math.round(12348 * 1.02 * 1.02))
    expect(preset2028.grundfreibetragCouple).toBe(preset2028.grundfreibetragSingle * 2)
  })

  it('treats negative or non-finite inflation rates as 0', () => {
    const neg = getTaxYearPreset(2027, { annualInflationRate: -0.05 })
    const nan = getTaxYearPreset(2027, { annualInflationRate: Number.NaN })

    expect(neg).toEqual(getTaxYearPreset(2027))
    expect(nan).toEqual(getTaxYearPreset(2027))
  })

  it('clamps pre-2024 years to 2024 values and handles non-finite years', () => {
    expect(getTaxYearPreset(2022)).toEqual({
      ...TAX_YEAR_PRESETS[2024],
      year: 2022,
      isProjected: true,
    })

    expect(getTaxYearPreset(Number.NaN)).toEqual({
      ...TAX_YEAR_PRESETS[2026],
      isProjected: true,
    })
  })
})

describe('validateTaxYearPresets', () => {
  it('validates the statutory TAX_YEAR_PRESETS table with zero errors', () => {
    expect(validateTaxYearPresets()).toEqual({
      valid: true,
      errors: [],
    })
  })

  it('rejects an empty preset table', () => {
    const result = validateTaxYearPresets({})
    expect(result.valid).toBe(false)
    expect(result.errors).toContain('Preset table must not be empty')
  })

  it('detects invariant violations in custom preset tables', () => {
    const invalidTable = {
      2024: {
        ...TAX_YEAR_PRESETS[2024],
        grundfreibetragCouple: 20000,
        basiszinsPercent: 1.5,
      },
      2025: {
        ...TAX_YEAR_PRESETS[2025],
        grundfreibetragSingle: 11000,
        grundfreibetragCouple: 22000,
        bbgPensionMonthlyWest: 4000,
      },
    }

    const result = validateTaxYearPresets(invalidTable)
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThanOrEqual(4)
  })
})
