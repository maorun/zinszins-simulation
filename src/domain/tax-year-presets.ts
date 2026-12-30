import { OFFICIAL_BASISZINSEN } from './basiszins-table'

/**
 * Statutory German tax years with enacted parameter presets.
 */
export type StatutoryTaxYear = 2024 | 2025 | 2026

/**
 * Earliest statutory year in `TAX_YEAR_PRESETS`.
 */
export const EARLIEST_TAX_PRESET_YEAR: StatutoryTaxYear = 2024

/**
 * Latest statutory year in `TAX_YEAR_PRESETS`.
 */
export const LATEST_STATUTORY_TAX_YEAR: StatutoryTaxYear = 2026

/**
 * Annual German tax and social-insurance parameters for a calendar year.
 * All monetary amounts are in euros.
 */
export interface TaxYearPreset {
  readonly year: number
  /** Annual basic tax-free allowance (Grundfreibetrag, § 32a EStG) for single filers */
  readonly grundfreibetragSingle: number
  /** Annual basic tax-free allowance (Grundfreibetrag) for married couples filing jointly */
  readonly grundfreibetragCouple: number
  /** Annual saver's allowance (Sparer-Pauschbetrag, § 20 Abs. 9 EStG) for single filers */
  readonly sparerPauschbetragSingle: number
  /** Annual saver's allowance (Sparer-Pauschbetrag) for married couples filing jointly */
  readonly sparerPauschbetragCouple: number
  /** Official Basiszins in percent (e.g. 2.29 for 2.29%) used for Vorabpauschale */
  readonly basiszinsPercent: number
  /** Monthly contribution assessment ceiling for statutory health/care insurance (BBG KV/PV) */
  readonly bbgHealthCareMonthly: number
  /** Monthly contribution assessment ceiling for statutory pension insurance West (BBG RV West) */
  readonly bbgPensionMonthlyWest: number
  /** True when the preset is a deterministic projection or fallback rather than enacted law */
  readonly isProjected: boolean
}

/**
 * Options for resolving future (2027+) tax year presets.
 */
export interface TaxYearPresetOptions {
  /**
   * Optional annual inflation/indexation rate as decimal (e.g. 0.02 for 2% p.a.).
   * When omitted or 0, future years (2027+) reuse the latest statutory year unchanged.
   */
  readonly annualInflationRate?: number
}

/**
 * Result returned by `validateTaxYearPresets`.
 */
export interface TaxYearPresetValidationResult {
  readonly valid: boolean
  readonly errors: string[]
}

function toBasiszinsPercent(year: StatutoryTaxYear): number {
  const rate = OFFICIAL_BASISZINSEN[year]
  return Math.round(rate * 10000) / 100
}

/**
 * Centralized table of statutory German tax parameters by year.
 */
export const TAX_YEAR_PRESETS: Readonly<Record<StatutoryTaxYear, TaxYearPreset>> = {
  2024: {
    year: 2024,
    grundfreibetragSingle: 11784,
    grundfreibetragCouple: 23568,
    sparerPauschbetragSingle: 1000,
    sparerPauschbetragCouple: 2000,
    basiszinsPercent: toBasiszinsPercent(2024),
    bbgHealthCareMonthly: 5175,
    bbgPensionMonthlyWest: 7550,
    isProjected: false,
  },
  2025: {
    year: 2025,
    grundfreibetragSingle: 12096,
    grundfreibetragCouple: 24192,
    sparerPauschbetragSingle: 1000,
    sparerPauschbetragCouple: 2000,
    basiszinsPercent: toBasiszinsPercent(2025),
    bbgHealthCareMonthly: 5512.5,
    bbgPensionMonthlyWest: 8050,
    isProjected: false,
  },
  2026: {
    year: 2026,
    grundfreibetragSingle: 12348,
    grundfreibetragCouple: 24696,
    sparerPauschbetragSingle: 1000,
    sparerPauschbetragCouple: 2000,
    basiszinsPercent: toBasiszinsPercent(2026),
    bbgHealthCareMonthly: 5812.5,
    bbgPensionMonthlyWest: 8450,
    isProjected: false,
  },
}

function isStatutoryYear(year: number): year is StatutoryTaxYear {
  return year === 2024 || year === 2025 || year === 2026
}

function normalizeInflationRate(rate: number | undefined): number {
  if (rate === undefined || !Number.isFinite(rate) || rate <= 0) {
    return 0
  }
  return rate
}

function roundToCents(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Resolves German tax and social-insurance parameters for a given calendar year.
 *
 * - For statutory years (2024–2026), returns the exact enacted preset.
 * - For years before 2024, clamps deterministically to the earliest statutory preset (2024).
 * - For 2027 and later (or non-finite inputs), falls back deterministically to the latest
 *   statutory year (2026), optionally scaled by `options.annualInflationRate`.
 */
export function getTaxYearPreset(
  year: number,
  options: TaxYearPresetOptions = {},
): TaxYearPreset {
  if (!Number.isFinite(year)) {
    return { ...TAX_YEAR_PRESETS[LATEST_STATUTORY_TAX_YEAR], isProjected: true }
  }

  const normalizedYear = Math.trunc(year)

  if (isStatutoryYear(normalizedYear)) {
    return TAX_YEAR_PRESETS[normalizedYear]
  }

  if (normalizedYear < EARLIEST_TAX_PRESET_YEAR) {
    return {
      ...TAX_YEAR_PRESETS[EARLIEST_TAX_PRESET_YEAR],
      year: normalizedYear,
      isProjected: true,
    }
  }

  const base = TAX_YEAR_PRESETS[LATEST_STATUTORY_TAX_YEAR]
  const rate = normalizeInflationRate(options.annualInflationRate)
  const yearsAhead = normalizedYear - LATEST_STATUTORY_TAX_YEAR
  const factor = rate > 0 ? Math.pow(1 + rate, yearsAhead) : 1
  const grundfreibetragSingle = Math.round(base.grundfreibetragSingle * factor)

  return {
    year: normalizedYear,
    grundfreibetragSingle,
    grundfreibetragCouple: grundfreibetragSingle * 2,
    sparerPauschbetragSingle: base.sparerPauschbetragSingle,
    sparerPauschbetragCouple: base.sparerPauschbetragCouple,
    basiszinsPercent: base.basiszinsPercent,
    bbgHealthCareMonthly: roundToCents(base.bbgHealthCareMonthly * factor),
    bbgPensionMonthlyWest: roundToCents(base.bbgPensionMonthlyWest * factor),
    isProjected: true,
  }
}

function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0
}

function validateAllowances(yearKey: number, preset: TaxYearPreset): string[] {
  const errors: string[] = []

  if (!Number.isInteger(preset.year) || preset.year !== yearKey) {
    errors.push(`Preset year ${preset.year} does not match key ${yearKey}`)
  }
  if (!isPositiveFinite(preset.grundfreibetragSingle)) {
    errors.push(`Year ${yearKey}: grundfreibetragSingle must be positive`)
  }
  if (preset.grundfreibetragCouple !== preset.grundfreibetragSingle * 2) {
    errors.push(`Year ${yearKey}: grundfreibetragCouple must equal 2x grundfreibetragSingle`)
  }
  if (!isPositiveFinite(preset.sparerPauschbetragSingle)) {
    errors.push(`Year ${yearKey}: sparerPauschbetragSingle must be positive`)
  }
  if (preset.sparerPauschbetragCouple !== preset.sparerPauschbetragSingle * 2) {
    errors.push(`Year ${yearKey}: sparerPauschbetragCouple must equal 2x sparerPauschbetragSingle`)
  }
  return errors
}

function validateBasiszins(yearKey: number, preset: TaxYearPreset): string[] {
  const errors: string[] = []

  if (!Number.isFinite(preset.basiszinsPercent) || preset.basiszinsPercent < 0) {
    errors.push(`Year ${yearKey}: basiszinsPercent must be non-negative`)
  }
  const officialRate = OFFICIAL_BASISZINSEN[yearKey]
  if (officialRate !== undefined) {
    const expectedPercent = Math.round(officialRate * 10000) / 100
    if (preset.basiszinsPercent !== expectedPercent) {
      errors.push(`Year ${yearKey}: basiszinsPercent (${preset.basiszinsPercent}) !== ${expectedPercent}`)
    }
  }
  return errors
}

function validateContributionCeilings(yearKey: number, preset: TaxYearPreset): string[] {
  const errors: string[] = []

  if (!isPositiveFinite(preset.bbgHealthCareMonthly)) {
    errors.push(`Year ${yearKey}: bbgHealthCareMonthly must be positive`)
  }
  if (!isPositiveFinite(preset.bbgPensionMonthlyWest)) {
    errors.push(`Year ${yearKey}: bbgPensionMonthlyWest must be positive`)
  }
  if (preset.bbgPensionMonthlyWest < preset.bbgHealthCareMonthly) {
    errors.push(`Year ${yearKey}: bbgPensionMonthlyWest must be >= bbgHealthCareMonthly`)
  }
  return errors
}

function validateYearProgression(sortedYears: number[], presets: Record<number, TaxYearPreset>): string[] {
  const errors: string[] = []

  for (let i = 1; i < sortedYears.length; i++) {
    const prev = presets[sortedYears[i - 1]]
    const curr = presets[sortedYears[i]]
    if (curr.grundfreibetragSingle < prev.grundfreibetragSingle) {
      errors.push(`Year ${curr.year}: grundfreibetragSingle decreased vs ${prev.year}`)
    }
    if (curr.bbgHealthCareMonthly < prev.bbgHealthCareMonthly) {
      errors.push(`Year ${curr.year}: bbgHealthCareMonthly decreased vs ${prev.year}`)
    }
    if (curr.bbgPensionMonthlyWest < prev.bbgPensionMonthlyWest) {
      errors.push(`Year ${curr.year}: bbgPensionMonthlyWest decreased vs ${prev.year}`)
    }
  }
  return errors
}

/**
 * Validates all statutory presets in `TAX_YEAR_PRESETS` (or a supplied preset table)
 * against structural, statutory, and monotonicity invariants.
 */
export function validateTaxYearPresets(
  presets: Readonly<Record<number, TaxYearPreset>> = TAX_YEAR_PRESETS,
): TaxYearPresetValidationResult {
  const sortedYears = Object.keys(presets)
    .map(Number)
    .filter(Number.isFinite)
    .sort((a, b) => a - b)

  if (sortedYears.length === 0) {
    return { valid: false, errors: ['Preset table must not be empty'] }
  }

  const errors: string[] = []
  for (const yearKey of sortedYears) {
    const preset = presets[yearKey]
    errors.push(...validateAllowances(yearKey, preset))
    errors.push(...validateBasiszins(yearKey, preset))
    errors.push(...validateContributionCeilings(yearKey, preset))
  }
  errors.push(...validateYearProgression(sortedYears, presets))

  return {
    valid: errors.length === 0,
    errors,
  }
}
