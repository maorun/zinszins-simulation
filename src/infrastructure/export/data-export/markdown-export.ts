import type { SimulationStoreState } from '~/state'
import type { WithdrawalResult } from '@domain/withdrawal'
import type { OtherIncomeSource } from '@domain/other-income'
import type { ReadonlyRecord } from '~/types'
import { formatCurrency, formatPercentage } from '~/utils/currency'
import { isEmpty } from '~/utils/array-utils'
import type { SparplanElement } from '@domain/types/sparplan'
import type { ExportData } from './types'
import { getElementContributionForYear, getWithdrawalStrategyLabel } from './shared-helpers'

/**
 * Get income type label for display
 */
function getIncomeTypeLabel(type: string): string {
  const incomeTypes: ReadonlyRecord<string, string> = {
    rental: 'Mieteinnahmen',
    pension: 'Rente/Pension',
    business: 'Gewerbeeinkünfte',
    investment: 'Kapitalerträge',
    kindergeld: 'Kindergeld',
    bu_rente: 'BU-Rente',
    versorgungsbezug: 'Beamtenpension (Versorgungsbezug)',
    survivor_pension: 'Hinterbliebenenrente (Witwenrente)',
    kapitallebensversicherung: 'Kapitallebensversicherung',
    other: 'Sonstige Einkünfte',
  }
  return incomeTypes[type] || type
}

/**
 * Format income source details for markdown
 */
function formatIncomeSourceDetails(source: OtherIncomeSource): string[] {
  const incomeType = getIncomeTypeLabel(source.type)
  const grossNet = source.amountType === 'gross' ? 'Brutto' : 'Netto'
  const endYear = source.endYear ? source.endYear.toString() : 'Unbegrenzt'

  const details: string[] = [
    `  - **${source.name}** (${incomeType})`,
    `    - Betrag: ${formatCurrency(source.monthlyAmount * 12)}/Jahr (${grossNet})`,
    `    - Zeitraum: ${source.startYear} - ${endYear}`,
    `    - Inflation: ${formatPercentage(source.inflationRate)}`,
  ]

  if (source.amountType === 'gross') {
    details.push(`    - Steuersatz: ${formatPercentage(source.taxRate)}`)
  }
  if (source.notes) {
    details.push(`    - Notizen: ${source.notes}`)
  }

  return details
}

/**
 * Add other income sources section to markdown lines
 */
function addOtherIncomeSection(context: SimulationStoreState, lines: string[]): void {
  const withdrawalConfig = context.withdrawalConfig
  if (!withdrawalConfig?.otherIncomeConfig?.enabled || withdrawalConfig.otherIncomeConfig.sources.length === 0) {
    return
  }

  lines.push('')
  lines.push('### Andere Einkünfte')
  lines.push(`- **Anzahl Einkommensquellen:** ${withdrawalConfig.otherIncomeConfig.sources.length}`)

  withdrawalConfig.otherIncomeConfig.sources.forEach((source: OtherIncomeSource) => {
    const sourceDetails = formatIncomeSourceDetails(source)
    lines.push(...sourceDetails)
  })
}

/**
 * Add calculation explanations section to markdown lines
 */
function addCalculationExplanations(lines: string[]): void {
  lines.push('## Berechnungsgrundlagen')
  lines.push('')
  lines.push('### Zinseszinsrechnung')
  lines.push('Die Berechnung erfolgt nach der Formel:')
  lines.push('```')
  lines.push('Endkapital = Startkapital × (1 + Rendite)^Laufzeit + Einzahlungen')
  lines.push('```')
  lines.push('')

  lines.push('### Vorabpauschale')
  lines.push('Die Vorabpauschale wird nach folgender Formel berechnet:')
  lines.push('```')
  lines.push('Basisertrag = Startkapital × Basiszins × 0,7')
  lines.push('Vorabpauschale = min(Basisertrag, tatsächlicher Gewinn)')
  lines.push('```')
  lines.push('')

  lines.push('### Steuerberechnung')
  lines.push('```')
  lines.push('Steuer vor Freibetrag = Vorabpauschale × (1 - Teilfreistellung) × Steuersatz')
  lines.push('Bezahlte Steuer = max(0, Steuer vor Freibetrag - verfügbarer Freibetrag)')
  lines.push('```')
  lines.push('')
}

/**
 * Extract year data from element
 */
function extractYearDataFromElement(element: unknown, year: number): Record<string, unknown> | null {
  if (typeof element !== 'object' || element === null || !('simulation' in element)) {
    return null
  }

  const simulation = (element as Record<string, unknown>).simulation as Record<string, unknown> | undefined
  const yearData = simulation?.[year] as Record<string, unknown> | undefined

  return yearData || null
}

/**
 * Process element for yearly summary
 */
function processElementForYearlySummary(
  element: unknown,
  year: number,
  totals: {
    startkapital: number
    zinsen: number
    endkapital: number
    bezahlteSteuer: number
    vorabpauschale: number
    contributions: number
  },
): void {
  const yearData = extractYearDataFromElement(element, year)

  if (yearData) {
    totals.startkapital += (yearData.startkapital as number) || 0
    totals.zinsen += (yearData.zinsen as number) || 0
    totals.endkapital += (yearData.endkapital as number) || 0
    totals.bezahlteSteuer += (yearData.bezahlteSteuer as number) || 0
    totals.vorabpauschale += (yearData.vorabpauschale as number) || 0
  }

  const elementContribution = getElementContributionForYear(element, year, false)
  totals.contributions += elementContribution
}

/**
 * Add savings phase data from simulation structure
 */
function addSavingsPhaseSimulationData(sparplanElements: SparplanElement[], lines: string[]): void {
  const allYears = new Set<number>()
  for (const element of sparplanElements) {
    if (typeof element === 'object' && element !== null && 'simulation' in element) {
      const simulation = (element as Record<string, unknown>).simulation
      if (simulation && typeof simulation === 'object') {
        Object.keys(simulation).forEach(year => allYears.add(parseInt(year)))
      }
    }
  }

  const sortedYears = Array.from(allYears).sort((a, b) => a - b)

  for (const year of sortedYears) {
    const totals = {
      startkapital: 0,
      zinsen: 0,
      endkapital: 0,
      bezahlteSteuer: 0,
      vorabpauschale: 0,
      contributions: 0,
    }

    sparplanElements.forEach((element: unknown) => {
      processElementForYearlySummary(element, year, totals)
    })

    lines.push(
      `| ${year} | ${formatCurrency(totals.startkapital)} | ${formatCurrency(totals.zinsen)} | ${formatCurrency(totals.contributions)} | ${formatCurrency(totals.endkapital)} | ${formatCurrency(totals.vorabpauschale)} | ${formatCurrency(totals.bezahlteSteuer)} |`,
    )
  }
}

/**
 * Extract contribution amount from mock data element
 */
function extractContributionAmount(data: Record<string, unknown>): number {
  return (data.einzahlung as number) || (data.amount as number) || (data.monthlyAmount as number) || 0
}

/**
 * Format savings phase row for markdown export
 */
function formatSavingsPhaseRow(year: number, data: Record<string, unknown>, contribution: number): string {
  return `| ${year} | ${formatCurrency((data.startkapital as number) || 0)} | ${formatCurrency((data.zinsen as number) || 0)} | ${formatCurrency(contribution)} | ${formatCurrency((data.endkapital as number) || 0)} | ${formatCurrency((data.vorabpauschale as number) || 0)} | ${formatCurrency((data.bezahlteSteuer as number) || 0)} |`
}

/**
 * Add savings phase data from mock structure
 */
function addSavingsPhaseMockData(sparplanElements: SparplanElement[], lines: string[]): void {
  for (const yearData of sparplanElements) {
    if (!yearData || typeof yearData !== 'object') continue

    const data = yearData as Record<string, unknown>
    const year = new Date(data.start as string).getFullYear()
    const contribution = extractContributionAmount(data)

    lines.push(formatSavingsPhaseRow(year, data, contribution))
  }
}

/**
 * Add savings phase markdown section to lines
 */
function addSavingsPhaseSection(savingsData: ExportData['savingsData'], lines: string[]): void {
  if (!savingsData?.sparplanElements || savingsData.sparplanElements.length === 0) {
    lines.push('## Sparphase')
    lines.push('')
    lines.push(
      '> ℹ️ Keine Sparplan-Daten verfügbar. Führen Sie eine Simulation durch oder wechseln Sie zum Ansparen-Tab, um Daten zu generieren.',
    )
    lines.push('')
    return
  }

  lines.push('## Sparphase')
  lines.push('')
  lines.push('| Jahr | Startkapital | Zinsen | Einzahlungen | Endkapital | Vorabpauschale | Steuer |')
  lines.push('|------|--------------|--------|--------------|------------|----------------|--------|')

  const hasSimulationProperty = savingsData.sparplanElements.some(
    element => typeof element === 'object' && element !== null && 'simulation' in element,
  )

  if (hasSimulationProperty) {
    addSavingsPhaseSimulationData(savingsData.sparplanElements, lines)
  } else {
    addSavingsPhaseMockData(savingsData.sparplanElements, lines)
  }

  lines.push('')
}

/**
 * Add withdrawal parameters section
 */
function addWithdrawalParametersSection(context: SimulationStoreState, lines: string[]): void {
  const withdrawalConfig = context.withdrawalConfig
  if (!withdrawalConfig?.formValue) {
    return
  }

  lines.push('### Entnahme-Parameter')

  const hasMultipleSegments =
    withdrawalConfig.useSegmentedWithdrawal &&
    (withdrawalConfig.withdrawalSegments?.length ?? 0) > 1

  if (hasMultipleSegments && withdrawalConfig.withdrawalSegments) {
    lines.push(`- **Strategie:** Segmentierte Entnahme`)
    withdrawalConfig.withdrawalSegments.forEach((segment, index) => {
      const strategyLabel = getWithdrawalStrategyLabel(segment.strategy)
      const segmentInfo = `  - **Segment ${index + 1} (${segment.name}):** ${strategyLabel} (${segment.startYear}-${segment.endYear})`
      lines.push(segmentInfo)
    })
  } else {
    lines.push(`- **Strategie:** ${getWithdrawalStrategyLabel(withdrawalConfig.formValue.strategie)}`)
  }

  lines.push(`- **Lebensende:** ${context.endOfLife}`)
  lines.push(`- **Entnahme-Rendite:** ${formatPercentage(withdrawalConfig.formValue.rendite)}`)
  lines.push('')
}

/**
 * Add withdrawal data table
 */
function addWithdrawalDataTable(withdrawalData: WithdrawalResult, lines: string[]): void {
  lines.push('| Jahr | Startkapital | Entnahme | Zinsen | Endkapital | Vorabpauschale Details | Steuer |')
  lines.push('|------|--------------|----------|--------|------------|------------------------|--------|')

  const years = Object.keys(withdrawalData).map(Number).sort()
  for (const year of years) {
    const yearData = withdrawalData[year]
    if (!yearData) continue

    let vorabDetails = 'N/A'
    if (yearData.vorabpauschaleDetails) {
      const details = yearData.vorabpauschaleDetails
      vorabDetails =
        `Basiszins: ${formatPercentage(details.basiszins * 100)} / ` +
        `Basisertrag: ${formatCurrency(details.basisertrag)} / ` +
        `Jahresgewinn: ${formatCurrency(details.jahresgewinn)} / ` +
        `Vorabpauschale: ${formatCurrency(yearData.vorabpauschale || 0)}`
    }

    lines.push(
      `| ${year} | ${formatCurrency(yearData.startkapital)} | ${formatCurrency(yearData.entnahme)} | ${formatCurrency(yearData.zinsen)} | ${formatCurrency(yearData.endkapital)} | ${vorabDetails} | ${formatCurrency(yearData.bezahlteSteuer)} |`,
    )
  }
}

/**
 * Add withdrawal phase markdown section to lines
 */
function addWithdrawalPhaseSection(
  withdrawalData: WithdrawalResult | undefined,
  context: SimulationStoreState,
  lines: string[],
): void {
  if (!withdrawalData || isEmpty(withdrawalData)) {
    lines.push('## Entnahmephase')
    lines.push('')
    lines.push(
      '> ℹ️ Keine Entnahme-Daten verfügbar. Wechseln Sie zum Entnehmen-Tab und konfigurieren Sie eine Entnahmestrategie, um Daten zu generieren.',
    )
    lines.push('')
    return
  }

  lines.push('## Entnahmephase')
  lines.push('')

  addWithdrawalParametersSection(context, lines)
  addWithdrawalDataTable(withdrawalData, lines)
  lines.push('')
}

/**
 * Export all simulation data to Markdown format
 */
export function exportDataToMarkdown(data: ExportData): string {
  const { savingsData, withdrawalData, context } = data

  const lines: string[] = []

  // Header
  lines.push('# Simulationsdaten Export')
  lines.push('')
  lines.push(`**Exportiert am:** ${new Date().toLocaleDateString('de-DE')}`)
  lines.push('')

  // Parameters section
  lines.push('## Parameter')
  lines.push('')
  lines.push('### Grundparameter')
  lines.push(`- **Zeitraum:** ${context.startEnd[0]} - ${context.startEnd[1]}`)
  lines.push(`- **Rendite:** ${formatPercentage(context.rendite)}`)
  lines.push(`- **Kapitalertragsteuer:** ${formatPercentage(context.steuerlast)}`)
  lines.push(`- **Teilfreistellungsquote:** ${formatPercentage(context.teilfreistellungsquote)}`)
  lines.push(`- **Berechnungsmodus:** ${context.simulationAnnual === 'yearly' ? 'Jährlich' : 'Monatlich'}`)

  addOtherIncomeSection(context, lines)

  lines.push('')

  addCalculationExplanations(lines)
  addSavingsPhaseSection(savingsData, lines)
  addWithdrawalPhaseSection(withdrawalData, context, lines)

  return lines.join('\n')
}
