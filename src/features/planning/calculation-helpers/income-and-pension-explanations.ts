import { formatCurrency } from '../../../utils/currency'
import { STEP_COLORS } from '../../../utils/calculation-colors'
import type { CalculationExplanation, CalculationStep } from './types'

/**
 * Other income calculation explanation
 */
export function createOtherIncomeExplanation(
  totalNetAmount: number,
  totalTaxAmount: number,
  sourceCount: number,
  _otherIncomeData: unknown,
): CalculationExplanation {
  const totalGrossAmount = totalNetAmount + totalTaxAmount

  return {
    title: '💰 Andere Einkünfte Schritt für Schritt',
    introduction: `Die anderen Einkünfte umfassen ${sourceCount} Einkommensquelle${sourceCount === 1 ? '' : 'n'} wie Mieteinnahmen, private Renten oder Gewerbeeinkünfte. Diese reduzieren die notwendigen Entnahmen aus dem Portfolio.`,
    steps: [
      {
        title: 'Schritt 1: Brutto-Einkünfte',
        description: `Gesamte Brutto-Einkünfte aus ${sourceCount} Quelle${sourceCount === 1 ? '' : 'n'}.`,
        calculation: `Brutto-Einkünfte = ${formatCurrency(totalGrossAmount)}`,
        result: formatCurrency(totalGrossAmount),
        ...STEP_COLORS.ORANGE_VARIANT,
      },
      {
        title: 'Schritt 2: Steuern berechnen',
        description: 'Steuern werden basierend auf den konfigurierten Steuersätzen der Brutto-Einkünfte berechnet.',
        calculation: `Steuern = ${formatCurrency(totalTaxAmount)}`,
        result: formatCurrency(totalTaxAmount),
        ...STEP_COLORS.RED_VARIANT,
      },
      {
        title: 'Schritt 3: Netto-Einkünfte',
        description: 'Die verfügbaren Netto-Einkünfte nach Abzug der Steuern.',
        calculation: `Netto-Einkünfte = ${formatCurrency(totalGrossAmount)} - ${formatCurrency(totalTaxAmount)}`,
        result: formatCurrency(totalNetAmount),
        ...STEP_COLORS.GREEN_DARK,
      },
    ],
    finalResult: {
      title: 'Zusammenfassung der anderen Einkünfte',
      values: [
        { label: 'Anzahl Einkommensquellen', value: sourceCount.toString() },
        { label: 'Brutto-Einkünfte gesamt', value: formatCurrency(totalGrossAmount) },
        { label: 'Steuern gesamt', value: formatCurrency(totalTaxAmount) },
        { label: 'Netto-Einkünfte verfügbar', value: formatCurrency(totalNetAmount) },
        { label: 'Entlastung des Portfolios', value: formatCurrency(totalNetAmount) },
      ],
    },
  }
}

function buildStatutoryPensionSteps(
  grossAnnualAmount: number,
  taxableAmount: number,
  incomeTax: number,
  netAnnualAmount: number,
  taxablePercentage: number,
): CalculationStep[] {
  return [
    {
      title: 'Schritt 1: Brutto-Renteneinkommen',
      description: 'Die jährliche Brutto-Rente, die Sie von der Deutschen Rentenversicherung erhalten.',
      calculation: `Brutto-Rente (jährlich) = ${formatCurrency(grossAnnualAmount)}`,
      result: formatCurrency(grossAnnualAmount),
      ...STEP_COLORS.GREEN_DARK,
    },
    {
      title: 'Schritt 2: Steuerpflichtiger Anteil',
      description: `Der steuerpflichtige Anteil der Rente beträgt ${taxablePercentage.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}% der Brutto-Rente.`,
      calculation: `Steuerpflichtiger Anteil = ${formatCurrency(grossAnnualAmount)} × ${taxablePercentage.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
      result: formatCurrency(taxableAmount),
      ...STEP_COLORS.ORANGE,
    },
    {
      title: 'Schritt 3: Einkommensteuer auf Rente',
      description: 'Auf den steuerpflichtigen Anteil wird die Einkommensteuer erhoben.',
      calculation: `Einkommensteuer = ${formatCurrency(taxableAmount)} - Grundfreibetrag, dann Steuersatz anwenden`,
      result: formatCurrency(incomeTax),
      ...STEP_COLORS.RED,
    },
    {
      title: 'Schritt 4: Netto-Renteneinkommen',
      description: 'Das verfügbare Netto-Einkommen aus der gesetzlichen Rente nach Abzug der Steuern.',
      calculation: `Netto-Rente = ${formatCurrency(grossAnnualAmount)} - ${formatCurrency(incomeTax)}`,
      result: formatCurrency(netAnnualAmount),
      ...STEP_COLORS.GREEN_DARK,
    },
  ]
}

/**
 * Creates a detailed explanation of German statutory pension (gesetzliche Rente) calculations.
 */
export function createStatutoryPensionExplanation(
  grossAnnualAmount: number,
  netAnnualAmount: number,
  incomeTax: number,
  taxableAmount: number,
  year: number,
): CalculationExplanation {
  const taxablePercentage = grossAnnualAmount > 0 ? (taxableAmount / grossAnnualAmount) * 100 : 0
  const monthlyNetAmount = netAnnualAmount / 12

  return {
    title: '🏛️ Gesetzliche Rente - Berechnung Schritt für Schritt',
    introduction: `Die gesetzliche Rente wird mit dem steuerpflichtigen Anteil versteuert. Hier sehen Sie die Berechnung für das Jahr ${year}.`,
    steps: buildStatutoryPensionSteps(grossAnnualAmount, taxableAmount, incomeTax, netAnnualAmount, taxablePercentage),
    finalResult: {
      title: 'Zusammenfassung der gesetzlichen Rente',
      values: [
        { label: 'Brutto-Rente (jährlich)', value: formatCurrency(grossAnnualAmount) },
        {
          label: 'Steuerpflichtiger Anteil',
          value: `${taxablePercentage.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
        },
        { label: 'Zu versteuernder Betrag', value: formatCurrency(taxableAmount) },
        { label: 'Einkommensteuer', value: formatCurrency(incomeTax) },
        { label: 'Netto-Rente (jährlich)', value: formatCurrency(netAnnualAmount) },
        { label: 'Netto-Rente (monatlich)', value: formatCurrency(monthlyNetAmount) },
        { label: 'Entlastung des Portfolios', value: formatCurrency(netAnnualAmount) },
      ],
    },
  }
}
