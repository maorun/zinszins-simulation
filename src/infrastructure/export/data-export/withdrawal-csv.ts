import type { WithdrawalResult, WithdrawalResultElement } from '@domain/withdrawal'
import type { WithdrawalConfiguration } from '~/infrastructure/storage/config-storage'
import { formatPercentage, formatNumberGerman } from '~/utils/currency'
import { EXPORT_ERRORS } from '~/utils/error-messages'
import type { ExportData } from './types'
import { getWithdrawalStrategyLabel } from './shared-helpers'

/**
 * Formats Vorabpauschale base interest rate (Basiszins) for CSV export.
 * Converts percentage to German number format without the % symbol.
 */
function formatBasiszins(details: WithdrawalResultElement['vorabpauschaleDetails']): string {
  if (!details) {
    return '0,00'
  }
  return formatPercentage(details.basiszins * 100).replace('%', '')
}

/**
 * Parameters for building basic row data in withdrawal export.
 */
interface BasicRowDataParams {
  year: number
  month: number
  yearData: WithdrawalResultElement
  isMonthly: boolean
}

/**
 * Extracts and formats Vorabpauschale details for CSV export.
 * Safely handles missing details with fallback to default values.
 */
function extractVorabpauschaleDetails(yearData: WithdrawalResultElement): {
  basiszins: string
  basisertrag: string
  jahresgewinn: string
  steuerVorFreibetrag: string
} {
  const details = yearData.vorabpauschaleDetails
  return {
    basiszins: formatBasiszins(details),
    basisertrag: formatNumberGerman(details?.basisertrag || 0),
    jahresgewinn: formatNumberGerman(details?.jahresgewinn || 0),
    steuerVorFreibetrag: formatNumberGerman(details?.steuerVorFreibetrag || 0),
  }
}

/**
 * Build basic row data for CSV export including year, month, and core financial values.
 * Formats values according to German number format standards.
 */
function buildBasicRowData(params: BasicRowDataParams): string[] {
  const { year, month, yearData, isMonthly } = params
  const vDetails = extractVorabpauschaleDetails(yearData)

  return [
    year.toString(),
    isMonthly ? month.toString() : '12',
    formatNumberGerman(yearData.startkapital),
    formatNumberGerman(yearData.entnahme),
    formatNumberGerman(yearData.zinsen),
    formatNumberGerman(yearData.endkapital),
    vDetails.basiszins,
    vDetails.basisertrag,
    vDetails.jahresgewinn,
    formatNumberGerman(yearData.vorabpauschale || 0),
    vDetails.steuerVorFreibetrag,
    formatNumberGerman(yearData.bezahlteSteuer),
    formatNumberGerman(yearData.genutzterFreibetrag),
  ]
}

interface StrategyRowDataParams {
  row: string[]
  yearData: WithdrawalResultElement
  withdrawalConfig: WithdrawalConfiguration | null
}

/**
 * Add monthly fixed strategy specific data to CSV row.
 */
function addMonthlyFixedStrategyData(
  row: string[],
  yearData: WithdrawalResultElement,
  formValue: { inflationAktiv?: boolean; guardrailsAktiv?: boolean },
): void {
  row.push(formatNumberGerman(yearData.monatlicheEntnahme || 0))
  if (formValue.inflationAktiv) {
    row.push(formatNumberGerman(yearData.inflationAnpassung || 0))
  }
  if (formValue.guardrailsAktiv) {
    row.push(formatNumberGerman(yearData.portfolioAnpassung || 0))
  }
}

/**
 * Add dynamic strategy specific data to CSV row.
 */
function addDynamicStrategyData(row: string[], yearData: WithdrawalResultElement): void {
  row.push(formatPercentage(yearData.vorjahresRendite || 0))
  row.push(formatNumberGerman(yearData.dynamischeAnpassung || 0))
}

/**
 * Add strategy-specific data columns to the CSV row based on withdrawal strategy type.
 */
function addStrategySpecificData(params: StrategyRowDataParams): void {
  const { row, yearData, withdrawalConfig } = params

  if (withdrawalConfig?.formValue.strategie === 'monatlich_fest') {
    addMonthlyFixedStrategyData(row, yearData, withdrawalConfig.formValue)
  } else if (withdrawalConfig?.formValue.strategie === 'dynamisch') {
    addDynamicStrategyData(row, yearData)
  }
}

interface TaxIncomeDataParams {
  row: string[]
  yearData: WithdrawalResultElement
  grundfreibetragAktiv: boolean
  hasOtherIncomeData: boolean
}

interface OtherIncomeField {
  totalNetAmount: number
  totalTaxAmount: number
  sourceCount: number
}

function getOtherIncomeValue(
  otherIncome: OtherIncomeField | undefined,
  field: 'totalNetAmount' | 'totalTaxAmount' | 'sourceCount',
): number {
  if (!otherIncome) {
    return 0
  }
  return otherIncome[field] ?? 0
}

/**
 * Add tax and income data columns to the CSV row.
 */
function addTaxAndIncomeData(params: TaxIncomeDataParams): void {
  const { row, yearData, grundfreibetragAktiv, hasOtherIncomeData } = params

  if (grundfreibetragAktiv) {
    const einkommensteuer = yearData.einkommensteuer ?? 0
    const grundfreibetrag = yearData.genutzterGrundfreibetrag ?? 0
    row.push(formatNumberGerman(einkommensteuer))
    row.push(formatNumberGerman(grundfreibetrag))
  }

  if (hasOtherIncomeData) {
    const otherIncome = yearData.otherIncome
    row.push(formatNumberGerman(getOtherIncomeValue(otherIncome, 'totalNetAmount')))
    row.push(formatNumberGerman(getOtherIncomeValue(otherIncome, 'totalTaxAmount')))
    row.push(getOtherIncomeValue(otherIncome, 'sourceCount').toString())
  }
}

interface WithdrawalHeaderParams {
  withdrawalConfig: WithdrawalConfiguration | null
  withdrawalData: WithdrawalResult
  grundfreibetragAktiv: boolean
}

function addMonthlyFixedHeaders(headers: string[], withdrawalConfig: WithdrawalConfiguration): void {
  headers.push('Monatliche Entnahme (EUR)')
  if (withdrawalConfig.formValue.inflationAktiv) {
    headers.push('Inflationsanpassung (EUR)')
  }
  if (withdrawalConfig.formValue.guardrailsAktiv) {
    headers.push('Portfolio-Anpassung (EUR)')
  }
}

function addDynamicHeaders(headers: string[]): void {
  headers.push('Vorjahres-Rendite (%)')
  headers.push('Dynamische Anpassung (EUR)')
}

function addIncomeTaxHeaders(headers: string[]): void {
  headers.push('Einkommensteuer (EUR)')
  headers.push('Genutzter Grundfreibetrag (EUR)')
}

function hasOtherIncome(withdrawalData: WithdrawalResult): boolean {
  return Object.values(withdrawalData).some(yearData => (yearData.otherIncome?.totalNetAmount ?? 0) > 0)
}

function addOtherIncomeHeaders(headers: string[]): void {
  headers.push('Andere Einkünfte Netto (EUR)')
  headers.push('Steuern auf andere Einkünfte (EUR)')
  headers.push('Anzahl Einkommensquellen')
}

/**
 * Generate CSV headers for withdrawal phase export.
 */
function generateWithdrawalCSVHeaders(params: WithdrawalHeaderParams): string[] {
  const { withdrawalConfig, withdrawalData, grundfreibetragAktiv } = params

  const headers = [
    'Jahr',
    'Monat',
    'Startkapital (EUR)',
    'Entnahme (EUR)',
    'Zinsen (EUR)',
    'Endkapital (EUR)',
    'Basiszins (%)',
    'Basisertrag (EUR)',
    'Tatsächlicher Gewinn (EUR)',
    'Vorabpauschale (EUR)',
    'Steuerbasis vor Freibetrag (EUR)',
    'Bezahlte Steuer (EUR)',
    'Genutzter Freibetrag (EUR)',
  ]

  // Add conditional headers based on strategy
  if (withdrawalConfig?.formValue.strategie === 'monatlich_fest') {
    addMonthlyFixedHeaders(headers, withdrawalConfig)
  }

  if (withdrawalConfig?.formValue.strategie === 'dynamisch') {
    addDynamicHeaders(headers)
  }

  if (grundfreibetragAktiv) {
    addIncomeTaxHeaders(headers)
  }

  if (hasOtherIncome(withdrawalData)) {
    addOtherIncomeHeaders(headers)
  }

  return headers
}

interface WithdrawalMetadataParams {
  withdrawalConfig: WithdrawalConfiguration | null
  endOfLife: number
}

function generateWithdrawalMetadataLines(params: WithdrawalMetadataParams): string[] {
  const { withdrawalConfig, endOfLife } = params
  const lines: string[] = []

  lines.push('# Entnahmephase - Simulationsdaten')

  if (!withdrawalConfig?.formValue) {
    lines.push('')
    return lines
  }

  lines.push('# Lebensende: ' + endOfLife)

  // Handle segmented withdrawal - multiple strategies
  const hasMultipleSegments =
    withdrawalConfig.useSegmentedWithdrawal &&
    (withdrawalConfig.withdrawalSegments?.length ?? 0) > 1

  if (hasMultipleSegments) {
    lines.push('# Strategie: Segmentierte Entnahme')
    withdrawalConfig.withdrawalSegments!.forEach((segment, index: number) => {
      const strategyLabel = getWithdrawalStrategyLabel(segment.strategy)
      lines.push(`# Segment ${index + 1} (${segment.name}): ${strategyLabel} (${segment.startYear}-${segment.endYear})`)
    })
  } else {
    lines.push('# Strategie: ' + getWithdrawalStrategyLabel(withdrawalConfig.formValue.strategie))
  }

  lines.push('# Entnahme-Rendite: ' + formatPercentage(withdrawalConfig.formValue.rendite))
  lines.push(
    '# Häufigkeit: ' + (withdrawalConfig.formValue.withdrawalFrequency === 'yearly' ? 'Jährlich' : 'Monatlich'),
  )
  lines.push('')

  return lines
}

/**
 * Export withdrawal phase data to CSV format
 */
export function exportWithdrawalDataToCSV(data: ExportData): string {
  const { withdrawalData, context } = data

  if (!withdrawalData) {
    throw new Error(EXPORT_ERRORS.NO_WITHDRAWAL_DATA)
  }

  const withdrawalConfig = context.withdrawalConfig

  // Add header with parameter information
  const lines = generateWithdrawalMetadataLines({
    withdrawalConfig,
    endOfLife: context.endOfLife,
  })

  // CSV header for withdrawal phase
  const headers = generateWithdrawalCSVHeaders({
    withdrawalConfig,
    withdrawalData,
    grundfreibetragAktiv: context.grundfreibetragAktiv,
  })

  lines.push(headers.join(';'))

  // Process withdrawal data
  const years = Object.keys(withdrawalData).map(Number).sort()
  const hasOtherIncomeData = Object.values(withdrawalData).some(
    yearData => (yearData.otherIncome?.totalNetAmount ?? 0) > 0,
  )

  for (const year of years) {
    const yearData = withdrawalData[year]
    if (!yearData) continue

    const isMonthly = withdrawalConfig?.formValue?.withdrawalFrequency === 'monthly'
    const months = isMonthly ? 12 : 1

    for (let month = 1; month <= months; month++) {
      const row = buildBasicRowData({ year, month, yearData, isMonthly })

      addStrategySpecificData({ row, yearData, withdrawalConfig })

      addTaxAndIncomeData({
        row,
        yearData,
        grundfreibetragAktiv: context.grundfreibetragAktiv,
        hasOtherIncomeData,
      })

      lines.push(row.join(';'))
    }
  }

  return lines.join('\n')
}
