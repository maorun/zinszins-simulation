import { formatCurrency } from '../../../utils/currency'
import { STEP_COLORS } from '../../../utils/calculation-colors'
import type { CalculationExplanation, CalculationStep } from './types'

/**
 * Parameters for taxable income calculation during withdrawal phase.
 * Includes all income sources and deductible expenses.
 */
interface TaxableIncomeParams {
  entnahme: number
  grundfreibetrag: number
  statutoryPensionTaxableAmount?: number
  otherIncomeGrossAmount?: number
  healthCareInsuranceAnnual?: number
}

/**
 * Calculates total taxable income from all sources including deductions.
 * Combines portfolio withdrawals, statutory pension, and other income,
 * then subtracts deductible health care insurance premiums.
 */
function calculateTotalTaxableIncome(params: TaxableIncomeParams): number {
  let total = params.entnahme

  if (params.statutoryPensionTaxableAmount) {
    total += params.statutoryPensionTaxableAmount
  }

  if (params.otherIncomeGrossAmount) {
    total += params.otherIncomeGrossAmount
  }

  if (params.healthCareInsuranceAnnual && params.healthCareInsuranceAnnual > 0) {
    total -= params.healthCareInsuranceAnnual
  }

  return total
}

function addStatutoryPensionStep(steps: CalculationStep[], amount: number): void {
  steps.push({
    title: 'Schritt 2: Gesetzliche Rente (steuerpflichtiger Anteil)',
    description: 'Der steuerpflichtige Anteil der gesetzlichen Rente wird zu den Einkünften hinzugefügt.',
    calculation: `Steuerpflichtiger Rentenanteil = ${formatCurrency(amount)}`,
    result: formatCurrency(amount),
    ...STEP_COLORS.BLUE_VARIANT,
  })
}

function addOtherIncomeStep(steps: CalculationStep[], amount: number): void {
  steps.push({
    title: `Schritt ${steps.length + 1}: Andere Einkünfte`,
    description: 'Weitere Einkünfte (Mieteinnahmen, Nebeneinkünfte, etc.) werden zu den Einkünften hinzugefügt.',
    calculation: `Andere Einkünfte = ${formatCurrency(amount)}`,
    result: formatCurrency(amount),
    ...STEP_COLORS.PURPLE_VARIANT,
  })
}

function addHealthCareInsuranceStep(steps: CalculationStep[], amount: number): void {
  steps.push({
    title: `Schritt ${steps.length + 1}: Krankenversicherung abziehen`,
    description:
      'Kranken- und Pflegeversicherungsbeiträge sind in Deutschland steuerlich absetzbar und werden von den ' +
      'Brutto-Einkünften abgezogen.',
    calculation: `Krankenversicherungsbeiträge = ${formatCurrency(amount)} ` + '(steuerlich absetzbar)',
    result: `-${formatCurrency(amount)}`,
    ...STEP_COLORS.LIGHT_BLUE,
  })
}

interface IncomeComponent {
  condition: boolean
  labelText: string
  amount: number
  operator: '+' | '-'
}

function getIncomeComponents(params: TaxableIncomeParams): IncomeComponent[] {
  return [
    {
      condition: !!(params.statutoryPensionTaxableAmount && params.statutoryPensionTaxableAmount > 0),
      labelText: 'Gesetzliche Rente',
      amount: params.statutoryPensionTaxableAmount || 0,
      operator: '+' as const,
    },
    {
      condition: !!(params.otherIncomeGrossAmount && params.otherIncomeGrossAmount > 0),
      labelText: 'Andere Einkünfte',
      amount: params.otherIncomeGrossAmount || 0,
      operator: '+' as const,
    },
    {
      condition: !!(params.healthCareInsuranceAnnual && params.healthCareInsuranceAnnual > 0),
      labelText: 'Krankenversicherung',
      amount: params.healthCareInsuranceAnnual || 0,
      operator: '-' as const,
    },
  ].filter(component => component.condition)
}

function buildTotalIncomeCalculationText(params: TaxableIncomeParams, totalIncome: number): string {
  const components = getIncomeComponents(params)

  let text = `Gesamte Einkünfte = Portfolio-Entnahme`
  components.forEach(comp => {
    text += ` ${comp.operator} ${comp.labelText}`
  })

  text += `<br/>${formatCurrency(params.entnahme)}`
  components.forEach(comp => {
    text += ` ${comp.operator} ${formatCurrency(comp.amount)}`
  })

  text += ` = ${formatCurrency(totalIncome)}`
  return text
}

function addTotalIncomeStepIfNeeded(steps: CalculationStep[], params: TaxableIncomeParams, totalIncome: number): void {
  const hasMultipleSources =
    params.statutoryPensionTaxableAmount ||
    params.otherIncomeGrossAmount ||
    (params.healthCareInsuranceAnnual && params.healthCareInsuranceAnnual > 0)

  if (!hasMultipleSources) {
    return
  }

  const calculationText = buildTotalIncomeCalculationText(params, totalIncome)

  steps.push({
    title: `Schritt ${steps.length + 1}: Gesamte Einkünfte`,
    description: 'Alle Einkunftsarten werden zusammengefasst und steuerlich absetzbare Beiträge abgezogen.',
    calculation: calculationText,
    result: formatCurrency(totalIncome),
    ...STEP_COLORS.YELLOW,
  })
}

function buildTaxableIncomeFinalValues(
  params: TaxableIncomeParams,
  totalIncome: number,
  steuerpflichtig: number,
): Array<{ label: string; value: string }> {
  const values = [{ label: 'Portfolio-Entnahme', value: formatCurrency(params.entnahme) }]

  if (params.statutoryPensionTaxableAmount && params.statutoryPensionTaxableAmount > 0) {
    values.push({
      label: 'Gesetzliche Rente (steuerpflichtig)',
      value: formatCurrency(params.statutoryPensionTaxableAmount),
    })
  }

  if (params.otherIncomeGrossAmount && params.otherIncomeGrossAmount > 0) {
    values.push({ label: 'Andere Einkünfte', value: formatCurrency(params.otherIncomeGrossAmount) })
  }

  if (params.healthCareInsuranceAnnual && params.healthCareInsuranceAnnual > 0) {
    values.push({
      label: 'Krankenversicherung (absetzbar)',
      value: `-${formatCurrency(params.healthCareInsuranceAnnual)}`,
    })
  }

  values.push(
    { label: 'Gesamte Einkünfte', value: formatCurrency(totalIncome) },
    { label: 'Grundfreibetrag', value: formatCurrency(params.grundfreibetrag) },
    { label: 'Zu versteuerndes Einkommen', value: formatCurrency(steuerpflichtig) },
  )

  return values
}

function buildTaxableIncomeSteps(
  params: TaxableIncomeParams,
  totalTaxableIncome: number,
  steuerpflichtigesEinkommen: number,
): CalculationStep[] {
  const steps: CalculationStep[] = [
    {
      title: 'Schritt 1: Portfolio-Entnahme',
      description: 'Die Entnahme aus dem Portfolio vor Steuern.',
      calculation: `Portfolio-Entnahme = ${formatCurrency(params.entnahme)}`,
      result: formatCurrency(params.entnahme),
      ...STEP_COLORS.ORANGE,
    },
  ]

  if (params.statutoryPensionTaxableAmount && params.statutoryPensionTaxableAmount > 0) {
    addStatutoryPensionStep(steps, params.statutoryPensionTaxableAmount)
  }

  if (params.otherIncomeGrossAmount && params.otherIncomeGrossAmount > 0) {
    addOtherIncomeStep(steps, params.otherIncomeGrossAmount)
  }

  if (params.healthCareInsuranceAnnual && params.healthCareInsuranceAnnual > 0) {
    addHealthCareInsuranceStep(steps, params.healthCareInsuranceAnnual)
  }

  addTotalIncomeStepIfNeeded(steps, params, totalTaxableIncome)

  steps.push({
    title: `Schritt ${steps.length + 1}: Grundfreibetrag abziehen`,
    description: `Der steuerfreie Grundfreibetrag von ${formatCurrency(params.grundfreibetrag)} wird von den gesamten Einkünften abgezogen.`,
    calculation: `Zu versteuerndes Einkommen = max(0, Gesamte Einkünfte - Grundfreibetrag)<br/>max(0, ${formatCurrency(totalTaxableIncome)} - ${formatCurrency(params.grundfreibetrag)})`,
    result: formatCurrency(steuerpflichtigesEinkommen),
    ...STEP_COLORS.GREEN,
  })

  return steps
}

/**
 * Taxable income calculation explanation
 */
export function createTaxableIncomeExplanation(
  entnahme: number,
  grundfreibetrag: number,
  statutoryPensionTaxableAmount?: number,
  otherIncomeGrossAmount?: number,
  healthCareInsuranceAnnual?: number,
): CalculationExplanation {
  const params: TaxableIncomeParams = {
    entnahme,
    grundfreibetrag,
    statutoryPensionTaxableAmount,
    otherIncomeGrossAmount,
    healthCareInsuranceAnnual,
  }

  const totalTaxableIncome = calculateTotalTaxableIncome(params)
  const steuerpflichtigesEinkommen = Math.max(0, totalTaxableIncome - grundfreibetrag)
  const steps = buildTaxableIncomeSteps(params, totalTaxableIncome, steuerpflichtigesEinkommen)
  const finalResultValues = buildTaxableIncomeFinalValues(params, totalTaxableIncome, steuerpflichtigesEinkommen)

  return {
    title: '💰 Zu versteuerndes Einkommen Schritt für Schritt',
    introduction:
      'Das zu versteuernde Einkommen ergibt sich aus allen Einkunftsarten (Portfolio-Entnahme, gesetzliche Rente, andere Einkünfte) nach Abzug steuerlich absetzbarer Beiträge (z.B. Krankenversicherung) und dem Grundfreibetrag. Dies ist die Grundlage für die Berechnung der Einkommensteuer.',
    steps,
    finalResult: {
      title: 'Endergebnis',
      values: finalResultValues,
    },
  }
}
