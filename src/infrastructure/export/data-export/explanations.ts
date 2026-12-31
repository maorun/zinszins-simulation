import type { SimulationStoreState } from '~/state'
import type { ReadonlyRecord } from '~/types'
import { formatCurrency, formatPercentage } from '~/utils/currency'
import type { WithdrawalSegment } from '@domain/types/withdrawal'
import { getWithdrawalStrategyLabel } from './shared-helpers'
import { describeGrundfreibetrag } from '../grundfreibetrag-text'

/**
 * Add segmented withdrawal strategy details to explanation lines
 */
function addSegmentedWithdrawalDetails(segments: WithdrawalSegment[], lines: string[]): void {
  lines.push('   Strategie: Segmentierte Entnahme')
  segments.forEach((segment, index) => {
    const strategyLabel = getWithdrawalStrategyLabel(segment.strategy)
    const segmentInfo = `   Segment ${index + 1} (${segment.name}): ${strategyLabel} (${segment.startYear}-${segment.endYear})`
    lines.push(segmentInfo)
  })
}

interface AddSingleStrategyDetailsParams {
  strategie: string
  variabelProzent?: number
  monatlicheBetrag?: number
  inflationAktiv?: boolean
  inflationsrate?: number
  dynamischBasisrate?: number
}

/**
 * Strategy detail formatters for single withdrawal strategies
 */
const strategyDetailFormatters: ReadonlyRecord<string, (params: AddSingleStrategyDetailsParams) => string[]> = {
  '4prozent': () => ['   Formel: Jährliche Entnahme = 4% vom Startkapital'],
  '3prozent': () => ['   Formel: Jährliche Entnahme = 3% vom Startkapital'],
  variabel_prozent: params => [
    `   Formel: Jährliche Entnahme = ${formatPercentage(params.variabelProzent || 0)} vom aktuellen Kapital`,
  ],
  monatlich_fest: params => {
    const details = [`   Monatliche Entnahme: ${formatCurrency(params.monatlicheBetrag || 0)}`]
    if (params.inflationAktiv) {
      details.push(`   Inflationsanpassung: ${formatPercentage(params.inflationsrate || 2)} jährlich`)
    }
    return details
  },
  dynamisch: params => [
    `   Basisrate: ${formatPercentage(params.dynamischBasisrate || 4)}`,
    '   Anpassung basierend auf Vorjahres-Performance',
  ],
}

/**
 * Add single withdrawal strategy details to explanation lines
 */
function addSingleStrategyDetails(params: AddSingleStrategyDetailsParams, lines: string[]): void {
  const { strategie } = params

  lines.push(`   Strategie: ${getWithdrawalStrategyLabel(strategie)}`)

  const formatter = strategyDetailFormatters[strategie]
  if (formatter) {
    const details = formatter(params)
    details.forEach(detail => lines.push(detail))
  }
}

interface AddWithdrawalStrategyParams {
  withdrawalConfig: {
    formValue?: {
      strategie: string
      variabelProzent?: number
      monatlicheBetrag?: number
      inflationAktiv?: boolean
      inflationsrate?: number
      dynamischBasisrate?: number
    }
    useSegmentedWithdrawal?: boolean
    withdrawalSegments?: WithdrawalSegment[]
  }
}

/**
 * Add withdrawal strategy section to explanation lines
 */
function addWithdrawalStrategySection(params: AddWithdrawalStrategyParams, lines: string[]): void {
  const { withdrawalConfig } = params

  if (!withdrawalConfig?.formValue) {
    return
  }

  lines.push('6. ENTNAHMESTRATEGIE')

  const hasMultipleSegments =
    withdrawalConfig.useSegmentedWithdrawal &&
    (withdrawalConfig.withdrawalSegments?.length ?? 0) > 1

  if (hasMultipleSegments && withdrawalConfig.withdrawalSegments) {
    addSegmentedWithdrawalDetails(withdrawalConfig.withdrawalSegments, lines)
  } else {
    addSingleStrategyDetails(withdrawalConfig.formValue, lines)
  }

  lines.push('')
}

/**
 * Generate calculation explanations text
 */
export function generateCalculationExplanations(context: SimulationStoreState): string {
  const lines: string[] = []

  lines.push('Berechnungsdetails und Formeln')
  lines.push('=================================')
  lines.push('')

  lines.push('1. ZINSESZINSRECHNUNG')
  lines.push('   Grundformel: Endkapital = Startkapital × (1 + Rendite)^Jahre')
  lines.push(`   Verwendete Rendite: ${formatPercentage(context.rendite)}`)
  lines.push('')

  lines.push('2. VORABPAUSCHALE-BERECHNUNG')
  lines.push('   a) Basisertrag = Kapital zu Jahresbeginn × Basiszins × 70%')
  lines.push('   b) Vorabpauschale = min(Basisertrag, tatsächlicher Jahresgewinn)')
  lines.push('   c) Nur bei positiver Vorabpauschale wird Steuer fällig')
  lines.push('')

  lines.push('3. STEUERBERECHNUNG')
  lines.push('   a) Steuer vor Freibetrag = Vorabpauschale × (1 - Teilfreistellung) × Steuersatz')
  lines.push(`   b) Teilfreistellungsquote: ${formatPercentage(context.teilfreistellungsquote)}`)
  lines.push(`   c) Kapitalertragsteuer: ${formatPercentage(context.steuerlast)}`)
  lines.push('   d) Bezahlte Steuer = max(0, Steuer vor Freibetrag - verfügbarer Freibetrag)')
  lines.push('')

  lines.push('4. FREIBETRÄGE')
  Object.entries(context.freibetragPerYear).forEach(([year, amount]) => {
    lines.push(`   ${year}: ${formatCurrency(amount)} Sparerpauschbetrag`)
  })
  lines.push('')

  if (context.grundfreibetragAktiv) {
    lines.push('5. GRUNDFREIBETRAG (ENTNAHMEPHASE)')
    lines.push(`   Grundfreibetrag: ${describeGrundfreibetrag(context)}`)
    lines.push('   Wird bei der Einkommensteuer-Berechnung berücksichtigt')
    lines.push('')
  }

  if (context.withdrawalConfig) {
    addWithdrawalStrategySection({ withdrawalConfig: context.withdrawalConfig }, lines)
  }

  return lines.join('\n')
}
