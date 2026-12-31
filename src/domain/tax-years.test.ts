import fs from 'node:fs'
import path from 'node:path'
import { describe, it, expect } from 'vitest'
import {
  GRUNDFREIBETRAG_2023,
  GRUNDFREIBETRAG_2024_INITIAL,
  GRUNDFREIBETRAG_BY_YEAR,
  INCOME_TAX_TARIFFS,
  LATEST_TAX_YEAR,
  OFFICIAL_BASISZINSEN,
  SOLI_THRESHOLDS,
  TAX_YEARS,
  getGrundfreibetragForYear,
  getTaxYearValues,
} from './tax-years'

function collectDomainSourceFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...collectDomainSourceFiles(fullPath))
    } else if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts')) {
      files.push(fullPath)
    }
  }
  return files
}

describe('tax-years', () => {
  it('exposes legacy Grundfreibetrag constants', () => {
    expect(GRUNDFREIBETRAG_2023).toBe(10908)
    expect(GRUNDFREIBETRAG_2024_INITIAL).toBe(11604)
  })

  it.each([
    [2023, 10908],
    [2024, 11784],
    [2025, 12096],
    [2026, 12348],
  ])('provides Grundfreibetrag for %i', (year, expected) => {
    expect(GRUNDFREIBETRAG_BY_YEAR[year]).toBe(expected)
    expect(getGrundfreibetragForYear(year)).toBe(expected)
  })

  it('combines Grundfreibetrag, Basiszins, Soli thresholds, and tariff per year', () => {
    expect(LATEST_TAX_YEAR).toBe(2026)

    const y2024 = getTaxYearValues(2024)
    expect(y2024.year).toBe(2024)
    expect(y2024.grundfreibetrag).toBe(11784)
    expect(y2024.basiszins).toBe(0.0229)
    expect(y2024.soli.freigrenzeIndividual).toBe(18130)
    expect(y2024.tariff.year).toBe(2024)

    const y2026 = TAX_YEARS[2026]
    expect(y2026.grundfreibetrag).toBe(12348)
    expect(y2026.basiszins).toBe(0.032)
    expect(y2026.soli.freigrenzeIndividual).toBe(20350)
    expect(y2026.tariff.year).toBe(2026)
  })

  it('handles out-of-range and non-finite years gracefully', () => {
    expect(getTaxYearValues(2040).grundfreibetrag).toBe(12348)
    expect(getTaxYearValues(2040).basiszins).toBe(0.032)
    expect(getTaxYearValues(2015).grundfreibetrag).toBe(10908)
    expect(getTaxYearValues(Number.NaN).year).toBe(LATEST_TAX_YEAR)
  })

  it('ensures no non-test file in src/domain/ other than tax-years.ts contains literals 10908 or 11604', () => {
    const domainDir = path.resolve(process.cwd(), 'src/domain')
    const files = collectDomainSourceFiles(domainDir)
    const offenders: Array<{ file: string; match: string }> = []

    for (const filePath of files) {
      if (path.basename(filePath) === 'tax-years.ts') {
        continue
      }
      const content = fs.readFileSync(filePath, 'utf8')
      const match = content.match(/\b(10908|11604)\b/)
      if (match) {
        offenders.push({
          file: path.relative(process.cwd(), filePath),
          match: match[1],
        })
      }
    }

    expect(offenders).toEqual([])
  })

  describe('table completeness', () => {
    // Expected year range. Change these values on purpose when a new tax year enters the tables.
    const FIRST_TAX_YEAR = 2023
    const EXPECTED_LATEST_TAX_YEAR = 2026
    // The tariff table starts in 2024. The year 2023 uses GRUNDFREIBETRAG_2023.
    const FIRST_TARIFF_YEAR = 2024

    const range = (from: number, to: number): number[] =>
      Array.from({ length: to - from + 1 }, (_, index) => from + index)

    it('pins the latest tax year to the expected year range', () => {
      expect(LATEST_TAX_YEAR).toBe(EXPECTED_LATEST_TAX_YEAR)
    })

    it.each(range(FIRST_TAX_YEAR, EXPECTED_LATEST_TAX_YEAR))('has a Basiszins entry for %i', (year) => {
      expect(Number.isFinite(OFFICIAL_BASISZINSEN[year])).toBe(true)
      expect(OFFICIAL_BASISZINSEN[year]).toBeGreaterThan(0)
    })

    it.each(range(FIRST_TAX_YEAR, EXPECTED_LATEST_TAX_YEAR))('has Soli thresholds for %i', (year) => {
      expect(SOLI_THRESHOLDS.some((entry) => entry.year === year)).toBe(true)
    })

    it.each(range(FIRST_TARIFF_YEAR, EXPECTED_LATEST_TAX_YEAR))('has an income tax tariff for %i', (year) => {
      expect(INCOME_TAX_TARIFFS.some((tariff) => tariff.year === year)).toBe(true)
    })

    it.each(range(FIRST_TAX_YEAR, EXPECTED_LATEST_TAX_YEAR))('has a Grundfreibetrag entry for %i', (year) => {
      expect(GRUNDFREIBETRAG_BY_YEAR[year]).toBeTypeOf('number')
    })

    it.each(range(FIRST_TAX_YEAR, EXPECTED_LATEST_TAX_YEAR))('has a TAX_YEARS entry for %i', (year) => {
      expect(TAX_YEARS[year]?.year).toBe(year)
    })

    it('has no duplicate year in the tariff and Soli tables', () => {
      const tariffYears = INCOME_TAX_TARIFFS.map((tariff) => tariff.year)
      const soliYears = SOLI_THRESHOLDS.map((entry) => entry.year)
      expect(new Set(tariffYears).size).toBe(tariffYears.length)
      expect(new Set(soliYears).size).toBe(soliYears.length)
    })

    it('has no tariff year after the expected latest tax year', () => {
      for (const tariff of INCOME_TAX_TARIFFS) {
        expect(tariff.year).toBeLessThanOrEqual(EXPECTED_LATEST_TAX_YEAR)
      }
    })

    it.each(INCOME_TAX_TARIFFS.map((tariff) => [tariff.year, tariff.grundfreibetrag] as const))(
      'matches the Grundfreibetrag of the %i tariff with GRUNDFREIBETRAG_BY_YEAR',
      (year, grundfreibetrag) => {
        expect(GRUNDFREIBETRAG_BY_YEAR[year]).toBe(grundfreibetrag)
        expect(getGrundfreibetragForYear(year)).toBe(grundfreibetrag)
      },
    )

    it('keeps the first tariff year and the 2023 Grundfreibetrag consistent', () => {
      expect(INCOME_TAX_TARIFFS[0].year).toBe(FIRST_TARIFF_YEAR)
      expect(GRUNDFREIBETRAG_BY_YEAR[FIRST_TAX_YEAR]).toBe(GRUNDFREIBETRAG_2023)
    })
  })
})
