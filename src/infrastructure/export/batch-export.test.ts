import { describe, it, expect, vi, afterEach } from 'vitest'
import * as XLSX from '@e965/xlsx'
import {
  exportScenariosToCsv,
  exportScenariosToExcelBuffer,
  downloadBatchScenariosExcel,
  sanitizeExcelSheetName,
  type BatchExportScenario,
} from './batch-export'

const sampleScenarios: BatchExportScenario[] = [
  {
    id: 'konservativ',
    name: 'Konservativ',
    initialCapital: 10000,
    monthlySavings: 300,
    years: 20,
    returnPercent: 4.5,
    terminalWealth: 141234.56,
    totalTaxes: 12345.67,
    netWithdrawal: 4500,
    yearlyBreakdown: [
      { year: 2026, capital: 13800, contributions: 3600, returns: 540, tax: 120, withdrawal: 0 },
      { year: 2027, capital: 18100, contributions: 3600, returns: 700, tax: 150, withdrawal: 0 },
    ],
  },
  {
    id: 'wachstum',
    name: 'Wachstum',
    initialCapital: 25000,
    monthlySavings: 500,
    years: 25,
    returnPercent: 7.0,
    terminalWealth: 520000.0,
    totalTaxes: 68000.25,
    netWithdrawal: 18000,
  },
]

describe('batch-export', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('sanitizeExcelSheetName', () => {
    it('replaces forbidden Excel characters and strips leading/trailing quotes', () => {
      expect(sanitizeExcelSheetName(" 'ETF: A/B\\C?*[2026]' ")).toBe('ETF_ A_B_C___2026_')
    })

    it('truncates sheet names to at most 31 characters', () => {
      const longName = 'Sehr_langer_Szenarioname_der_mehr_als_31_Zeichen_hat'
      const sanitized = sanitizeExcelSheetName(longName)
      expect(sanitized.length).toBeLessThanOrEqual(31)
      expect(sanitized).toBe(longName.slice(0, 31))
    })

    it('deduplicates colliding sheet names within 31 characters', () => {
      const used = new Set<string>(['übersicht'])
      const first = sanitizeExcelSheetName('Sehr_langer_Szenarioname_der_mehr_als_31_Zeichen', used)
      const second = sanitizeExcelSheetName('Sehr_langer_Szenarioname_der_mehr_als_31_Zeichen', used)
      const overviewCollision = sanitizeExcelSheetName('Übersicht', used)

      expect(first).not.toBe(second)
      expect(first.length).toBeLessThanOrEqual(31)
      expect(second.length).toBeLessThanOrEqual(31)
      expect(second.endsWith('_2')).toBe(true)
      expect(overviewCollision).toBe('Übersicht_2')
    })

    it('falls back to Szenario when name becomes empty after sanitization', () => {
      expect(sanitizeExcelSheetName("  ''  ")).toBe('Szenario')
    })
  })

  describe('exportScenariosToCsv', () => {
    it('generates semicolon-separated CSV with header and scenario summary rows', () => {
      const csv = exportScenariosToCsv(sampleScenarios)
      const lines = csv.split('\n')

      expect(lines).toHaveLength(3)
      expect(lines[0]).toBe(
        'Name;Anfangskapital (EUR);Monatliche Sparrate (EUR);Laufzeit (Jahre);Rendite (% p.a.);Endkapital (EUR);Steuern gesamt (EUR);Netto-Entnahme (EUR)',
      )
      expect(lines[1]).toContain('Konservativ;')
      expect(lines[1]).toContain('10.000,00')
      expect(lines[1]).toContain('141.234,56')
      expect(lines[2]).toContain('Wachstum;')
      expect(lines[2]).toContain('520.000,00')
    })

    it('escapes semicolons and quotes in scenario names', () => {
      const specialScenario: BatchExportScenario = {
        ...sampleScenarios[0],
        name: 'ETF; "Core" Plan',
      }
      const csv = exportScenariosToCsv([specialScenario])
      const lines = csv.split('\n')

      expect(lines[1].startsWith('"ETF; ""Core"" Plan";')).toBe(true)
    })

    it('throws an error when scenarios list is empty', () => {
      expect(() => exportScenariosToCsv([])).toThrow('Mindestens ein Szenario')
    })
  })

  describe('exportScenariosToExcelBuffer', () => {
    it('generates a workbook with summary sheet and one sheet per scenario', async () => {
      const buffer = await exportScenariosToExcelBuffer(sampleScenarios)
      expect(buffer).toBeInstanceOf(Uint8Array)
      expect(buffer.byteLength).toBeGreaterThan(0)

      const workbook = XLSX.read(buffer, { type: 'array' })
      expect(workbook.SheetNames).toEqual(['Übersicht', 'Konservativ', 'Wachstum'])

      const summaryRows = XLSX.utils.sheet_to_json(workbook.Sheets['Übersicht'], { header: 1 })
      expect(summaryRows).toHaveLength(3)
      expect(summaryRows[1]).toEqual(['Konservativ', 10000, 300, 20, 4.5, 141234.56, 12345.67, 4500])

      const konservativRows = XLSX.utils.sheet_to_json(workbook.Sheets['Konservativ'], { header: 1 })
      expect(konservativRows.length).toBeGreaterThan(8)
    })

    it('sanitizes and truncates scenario sheet names in the generated workbook', async () => {
      const longScenarios: BatchExportScenario[] = [
        { ...sampleScenarios[0], name: 'Szenario: A/B*C? [sehr langer Name über 31 Zeichen]' },
        { ...sampleScenarios[1], name: 'Szenario: A/B*C? [sehr langer Name über 31 Zeichen]' },
      ]

      const buffer = await exportScenariosToExcelBuffer(longScenarios)
      const workbook = XLSX.read(buffer, { type: 'array' })

      expect(workbook.SheetNames).toHaveLength(3)
      for (const sheetName of workbook.SheetNames) {
        expect(sheetName.length).toBeLessThanOrEqual(31)
      }
      expect(new Set(workbook.SheetNames).size).toBe(3)
    })

    it('throws an error when scenarios list is empty', async () => {
      await expect(exportScenariosToExcelBuffer([])).rejects.toThrow('Mindestens ein Szenario')
    })
  })

  describe('downloadBatchScenariosExcel', () => {
    it('throws an error when scenarios list is empty', async () => {
      await expect(downloadBatchScenariosExcel([])).rejects.toThrow('Mindestens ein Szenario')
    })
  })
})
