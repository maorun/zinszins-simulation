import type { WorkBook, WorkSheet } from '@e965/xlsx'
import { formatNumberGerman } from '~/utils/currency'
import { downloadTextAsFile } from './data-export/file-actions'

export interface BatchScenarioYearlyRow {
  year: number
  capital: number
  contributions: number
  returns: number
  tax: number
  withdrawal: number
}

export interface BatchExportScenario {
  id?: string
  name: string
  initialCapital: number
  monthlySavings: number
  years: number
  returnPercent: number
  terminalWealth: number
  totalTaxes: number
  netWithdrawal: number
  yearlyBreakdown?: BatchScenarioYearlyRow[]
}

const EXCEL_MAX_SHEET_NAME_LENGTH = 31
const FORBIDDEN_SHEET_CHARS = /[:\\/?*[\]]/g
const SUMMARY_SHEET_NAME = 'Übersicht'
const EMPTY_SCENARIOS_ERROR = 'Mindestens ein Szenario muss für den Export ausgewählt werden.'

type XLSXModule = typeof import('@e965/xlsx')

async function loadXLSX(): Promise<XLSXModule> {
  return await import('@e965/xlsx')
}

function escapeCsvField(value: string): string {
  if (value.includes(';') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

function assertNonEmptyScenarios(scenarios: readonly BatchExportScenario[]): void {
  if (scenarios.length === 0) {
    throw new Error(EMPTY_SCENARIOS_ERROR)
  }
}

/**
 * Sanitize and deduplicate an Excel worksheet name to at most 31 characters.
 */
export function sanitizeExcelSheetName(name: string, usedNames?: Set<string>): string {
  const cleaned = name
    .replace(FORBIDDEN_SHEET_CHARS, '_')
    .trim()
    .replace(/^'+|'+$/g, '')
    .trim()
  const baseName = cleaned.length > 0 ? cleaned : 'Szenario'
  const truncated = baseName.slice(0, EXCEL_MAX_SHEET_NAME_LENGTH).trim() || 'Szenario'

  if (!usedNames) {
    return truncated
  }

  return deduplicateSheetName(truncated, usedNames)
}

function deduplicateSheetName(base: string, usedNames: Set<string>): string {
  if (!usedNames.has(base.toLowerCase())) {
    usedNames.add(base.toLowerCase())
    return base
  }

  let counter = 2
  while (counter < 1000) {
    const suffix = `_${counter}`
    const maxBaseLength = EXCEL_MAX_SHEET_NAME_LENGTH - suffix.length
    const candidate = `${base.slice(0, maxBaseLength)}${suffix}`
    if (!usedNames.has(candidate.toLowerCase())) {
      usedNames.add(candidate.toLowerCase())
      return candidate
    }
    counter += 1
  }

  return base.slice(0, EXCEL_MAX_SHEET_NAME_LENGTH)
}

/**
 * Export multiple scenarios into a semicolon-separated CSV summary string.
 */
export function exportScenariosToCsv(scenarios: readonly BatchExportScenario[]): string {
  assertNonEmptyScenarios(scenarios)

  const headers = [
    'Name',
    'Anfangskapital (EUR)',
    'Monatliche Sparrate (EUR)',
    'Laufzeit (Jahre)',
    'Rendite (% p.a.)',
    'Endkapital (EUR)',
    'Steuern gesamt (EUR)',
    'Netto-Entnahme (EUR)',
  ]

  const rows = scenarios.map(scenario => [
    escapeCsvField(scenario.name),
    formatNumberGerman(scenario.initialCapital),
    formatNumberGerman(scenario.monthlySavings),
    String(scenario.years),
    formatNumberGerman(scenario.returnPercent),
    formatNumberGerman(scenario.terminalWealth),
    formatNumberGerman(scenario.totalTaxes),
    formatNumberGerman(scenario.netWithdrawal),
  ])

  return [headers.join(';'), ...rows.map(row => row.join(';'))].join('\n')
}

function buildSummarySheet(XLSX: XLSXModule, scenarios: readonly BatchExportScenario[]): WorkSheet {
  const headers = [
    'Name',
    'Anfangskapital (EUR)',
    'Monatliche Sparrate (EUR)',
    'Laufzeit (Jahre)',
    'Rendite (% p.a.)',
    'Endkapital (EUR)',
    'Steuern gesamt (EUR)',
    'Netto-Entnahme (EUR)',
  ]

  const rows = scenarios.map(scenario => [
    scenario.name,
    scenario.initialCapital,
    scenario.monthlySavings,
    scenario.years,
    scenario.returnPercent,
    scenario.terminalWealth,
    scenario.totalTaxes,
    scenario.netWithdrawal,
  ])

  return XLSX.utils.aoa_to_sheet([headers, ...rows])
}

function buildScenarioDetailSheet(XLSX: XLSXModule, scenario: BatchExportScenario): WorkSheet {
  const summaryRows: Array<[string, string | number]> = [
    ['Szenario', scenario.name],
    ['Anfangskapital (EUR)', scenario.initialCapital],
    ['Monatliche Sparrate (EUR)', scenario.monthlySavings],
    ['Laufzeit (Jahre)', scenario.years],
    ['Rendite (% p.a.)', scenario.returnPercent],
    ['Endkapital (EUR)', scenario.terminalWealth],
    ['Steuern gesamt (EUR)', scenario.totalTaxes],
    ['Netto-Entnahme (EUR)', scenario.netWithdrawal],
  ]

  if (!scenario.yearlyBreakdown || scenario.yearlyBreakdown.length === 0) {
    return XLSX.utils.aoa_to_sheet(summaryRows)
  }

  const breakdownHeader = ['Jahr', 'Kapital (EUR)', 'Einzahlungen (EUR)', 'Rendite (EUR)', 'Steuern (EUR)', 'Entnahme (EUR)']
  const breakdownRows = scenario.yearlyBreakdown.map(row => [
    row.year,
    row.capital,
    row.contributions,
    row.returns,
    row.tax,
    row.withdrawal,
  ])

  return XLSX.utils.aoa_to_sheet([...summaryRows, [], breakdownHeader, ...breakdownRows])
}

async function buildBatchScenariosWorkbook(scenarios: readonly BatchExportScenario[]): Promise<WorkBook> {
  assertNonEmptyScenarios(scenarios)

  const XLSX = await loadXLSX()
  const workbook = XLSX.utils.book_new()
  const usedNames = new Set<string>([SUMMARY_SHEET_NAME.toLowerCase()])

  const summarySheet = buildSummarySheet(XLSX, scenarios)
  XLSX.utils.book_append_sheet(workbook, summarySheet, SUMMARY_SHEET_NAME)

  for (const scenario of scenarios) {
    const sheetName = sanitizeExcelSheetName(scenario.name, usedNames)
    const sheet = buildScenarioDetailSheet(XLSX, scenario)
    XLSX.utils.book_append_sheet(workbook, sheet, sheetName)
  }

  return workbook
}

/**
 * Generate an Excel workbook buffer containing a summary sheet and one sheet per scenario.
 */
export async function exportScenariosToExcelBuffer(scenarios: readonly BatchExportScenario[]): Promise<Uint8Array> {
  const workbook = await buildBatchScenariosWorkbook(scenarios)
  const XLSX = await loadXLSX()
  const output: unknown = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' })

  if (output instanceof Uint8Array) {
    return output
  }
  if (output instanceof ArrayBuffer) {
    return new Uint8Array(output)
  }
  throw new Error('Unerwartetes Ausgabeformat beim Excel-Export.')
}

/**
 * Download multiple scenarios as a single multi-sheet Excel workbook.
 */
export async function downloadBatchScenariosExcel(
  scenarios: readonly BatchExportScenario[],
  filename = 'Szenarien_Vergleich.xlsx',
): Promise<void> {
  const workbook = await buildBatchScenariosWorkbook(scenarios)
  const XLSX = await loadXLSX()
  XLSX.writeFile(workbook, filename)
}

/**
 * Download multiple scenarios as a combined CSV summary file.
 */
export function downloadBatchScenariosCsv(
  scenarios: readonly BatchExportScenario[],
  filename = 'Szenarien_Vergleich.csv',
): void {
  const csvContent = exportScenariosToCsv(scenarios)
  downloadTextAsFile(csvContent, filename, 'text/csv')
}
