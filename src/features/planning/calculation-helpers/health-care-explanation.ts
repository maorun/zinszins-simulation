import { formatCurrency } from '../../../utils/currency'
import { STEP_COLORS } from '../../../utils/calculation-colors'
import type { CalculationExplanation, CalculationStep } from './types'

function buildStatutoryInsuranceSteps(
  healthInsuranceAnnual: number,
  careInsuranceAnnual: number,
  totalAnnual: number,
  effectiveHealthInsuranceRate: number,
  effectiveCareInsuranceRate: number,
  baseIncomeForCalculation: number,
  employerText: string,
): CalculationStep[] {
  return [
    {
      title: 'Schritt 1: Beitragsbemessungsgrundlage',
      description: 'Das Einkommen, auf das die Kranken- und Pflegeversicherungsbeiträge berechnet werden.',
      calculation: `Bemessungsgrundlage = ${formatCurrency(baseIncomeForCalculation)}`,
      result: formatCurrency(baseIncomeForCalculation),
      ...STEP_COLORS.ORANGE_VARIANT,
    },
    {
      title: 'Schritt 2: Krankenversicherungsbeitrag',
      description: `Krankenversicherung: ${effectiveHealthInsuranceRate}% ${employerText}`,
      calculation: `Krankenversicherung = ${formatCurrency(baseIncomeForCalculation)} × ${effectiveHealthInsuranceRate}%`,
      result: formatCurrency(healthInsuranceAnnual),
      ...STEP_COLORS.LIGHT_BLUE_VARIANT,
    },
    {
      title: 'Schritt 3: Pflegeversicherungsbeitrag',
      description: `Pflegeversicherung: ${effectiveCareInsuranceRate}% ${employerText}`,
      calculation: `Pflegeversicherung = ${formatCurrency(baseIncomeForCalculation)} × ${effectiveCareInsuranceRate}%`,
      result: formatCurrency(careInsuranceAnnual),
      ...STEP_COLORS.GREEN_DARK,
    },
    {
      title: 'Schritt 4: Gesamtbeitrag',
      description: 'Die Summe aus Kranken- und Pflegeversicherungsbeiträgen.',
      calculation: `Gesamt = ${formatCurrency(healthInsuranceAnnual)} + ${formatCurrency(careInsuranceAnnual)}`,
      result: formatCurrency(totalAnnual),
      ...STEP_COLORS.PINK,
    },
  ]
}

function buildPrivateInsuranceSteps(
  healthInsuranceAnnual: number,
  careInsuranceAnnual: number,
  totalAnnual: number,
  monthlyHealthInsurance: number,
  monthlyCareInsurance: number,
  inflationAdjustmentFactor: number | undefined,
): CalculationStep[] {
  const steps: CalculationStep[] = []

  if (inflationAdjustmentFactor && inflationAdjustmentFactor > 1) {
    const inflationRate = (inflationAdjustmentFactor - 1) * 100
    steps.push({
      title: 'Schritt 1: Inflationsanpassung',
      description: `Die Beiträge werden jährlich um ${inflationRate.toFixed(1)}% angepasst.`,
      calculation: `Anpassungsfaktor = ${(inflationAdjustmentFactor * 100).toFixed(1)}%`,
      result: `+${inflationRate.toFixed(1)}%`,
      ...STEP_COLORS.ORANGE_VARIANT,
    })
  }

  steps.push(
    {
      title: `Schritt ${steps.length + 1}: Krankenversicherung (privat)`,
      description: 'Der monatliche Beitrag zur privaten Krankenversicherung.',
      calculation: `Krankenversicherung = ${formatCurrency(monthlyHealthInsurance)} × 12 Monate`,
      result: formatCurrency(healthInsuranceAnnual),
      ...STEP_COLORS.LIGHT_BLUE_VARIANT,
    },
    {
      title: `Schritt ${steps.length + 2}: Pflegeversicherung (privat)`,
      description: 'Der monatliche Beitrag zur privaten Pflegeversicherung.',
      calculation: `Pflegeversicherung = ${formatCurrency(monthlyCareInsurance)} × 12 Monate`,
      result: formatCurrency(careInsuranceAnnual),
      ...STEP_COLORS.GREEN_DARK,
    },
    {
      title: `Schritt ${steps.length + 3}: Gesamtbeitrag`,
      description: 'Die Summe aus Kranken- und Pflegeversicherungsbeiträgen.',
      calculation: `Gesamt = ${formatCurrency(healthInsuranceAnnual)} + ${formatCurrency(careInsuranceAnnual)}`,
      result: formatCurrency(totalAnnual),
      ...STEP_COLORS.PINK,
    },
  )

  return steps
}

function buildInsuranceTitle(insuranceType: 'statutory' | 'private'): string {
  return insuranceType === 'statutory'
    ? '🏥 Gesetzliche Kranken- & Pflegeversicherung - Berechnung'
    : '🏥 Private Kranken- & Pflegeversicherung - Berechnung'
}

function buildStatutoryIntroduction(isRetirementPhase: boolean | undefined): string {
  const phaseText = isRetirementPhase ? 'Rente' : 'vor der Rente'
  return `Die gesetzliche Kranken- und Pflegeversicherung wird basierend auf dem Einkommen berechnet. In der Phase ${phaseText} gelten besondere Beitragssätze.`
}

function buildPrivateIntroduction(inflationAdjustmentFactor: number | undefined): string {
  const inflationText = inflationAdjustmentFactor ? ' mit jährlicher Anpassung' : ''
  return `Die private Kranken- und Pflegeversicherung basiert auf festen monatlichen Beiträgen${inflationText}.`
}

function getStatutorySteps(
  healthInsuranceAnnual: number,
  careInsuranceAnnual: number,
  totalAnnual: number,
  effectiveHealthInsuranceRate: number | undefined,
  effectiveCareInsuranceRate: number | undefined,
  baseIncomeForCalculation: number | undefined,
  includesEmployerContribution: boolean | undefined,
): CalculationStep[] {
  if (!baseIncomeForCalculation || !effectiveHealthInsuranceRate || !effectiveCareInsuranceRate) {
    return []
  }

  const employerText = includesEmployerContribution ? 'inklusive Arbeitgeberanteil' : 'nur Arbeitnehmeranteil'

  return buildStatutoryInsuranceSteps(
    healthInsuranceAnnual,
    careInsuranceAnnual,
    totalAnnual,
    effectiveHealthInsuranceRate,
    effectiveCareInsuranceRate,
    baseIncomeForCalculation,
    employerText,
  )
}

function buildSummaryValues(
  insuranceType: 'statutory' | 'private',
  healthInsuranceAnnual: number,
  careInsuranceAnnual: number,
  totalAnnual: number,
  monthlyTotal: number,
  year: number | undefined,
): Array<{ label: string; value: string }> {
  const baseValues = [
    { label: 'Versicherungsart', value: insuranceType === 'statutory' ? 'Gesetzlich' : 'Privat' },
    { label: 'Krankenversicherung (jährlich)', value: formatCurrency(healthInsuranceAnnual) },
    { label: 'Pflegeversicherung (jährlich)', value: formatCurrency(careInsuranceAnnual) },
    { label: 'Gesamtbeitrag (jährlich)', value: formatCurrency(totalAnnual) },
    { label: 'Gesamtbeitrag (monatlich)', value: formatCurrency(monthlyTotal) },
    { label: 'Steuerliche Behandlung', value: 'Vollständig absetzbar' },
  ]

  if (year) {
    baseValues.push({ label: 'Jahr', value: year.toString() })
  }

  return baseValues
}

function buildHealthCareInsuranceSteps(
  insuranceType: 'statutory' | 'private',
  healthInsuranceAnnual: number,
  careInsuranceAnnual: number,
  totalAnnual: number,
  effectiveHealthInsuranceRate?: number,
  effectiveCareInsuranceRate?: number,
  baseIncomeForCalculation?: number,
  includesEmployerContribution?: boolean,
  monthlyHealthInsurance?: number,
  monthlyCareInsurance?: number,
  inflationAdjustmentFactor?: number,
): CalculationStep[] {
  return insuranceType === 'statutory'
    ? getStatutorySteps(
        healthInsuranceAnnual,
        careInsuranceAnnual,
        totalAnnual,
        effectiveHealthInsuranceRate,
        effectiveCareInsuranceRate,
        baseIncomeForCalculation,
        includesEmployerContribution,
      )
    : buildPrivateInsuranceSteps(
        healthInsuranceAnnual,
        careInsuranceAnnual,
        totalAnnual,
        monthlyHealthInsurance!,
        monthlyCareInsurance!,
        inflationAdjustmentFactor,
      )
}

export function createHealthCareInsuranceExplanation(
  healthInsuranceAnnual: number,
  careInsuranceAnnual: number,
  totalAnnual: number,
  insuranceType: 'statutory' | 'private',
  effectiveHealthInsuranceRate?: number,
  effectiveCareInsuranceRate?: number,
  baseIncomeForCalculation?: number,
  isRetirementPhase?: boolean,
  includesEmployerContribution?: boolean,
  inflationAdjustmentFactor?: number,
  year?: number,
): CalculationExplanation {
  const monthlyHealthInsurance = healthInsuranceAnnual / 12
  const monthlyCareInsurance = careInsuranceAnnual / 12
  const monthlyTotal = totalAnnual / 12
  const title = buildInsuranceTitle(insuranceType)
  const introduction =
    insuranceType === 'statutory'
      ? buildStatutoryIntroduction(isRetirementPhase)
      : buildPrivateIntroduction(inflationAdjustmentFactor)

  return {
    title,
    introduction,
    steps: buildHealthCareInsuranceSteps(
      insuranceType,
      healthInsuranceAnnual,
      careInsuranceAnnual,
      totalAnnual,
      effectiveHealthInsuranceRate,
      effectiveCareInsuranceRate,
      baseIncomeForCalculation,
      includesEmployerContribution,
      monthlyHealthInsurance,
      monthlyCareInsurance,
      inflationAdjustmentFactor,
    ),
    finalResult: {
      title: 'Zusammenfassung der Kranken- & Pflegeversicherung',
      values: buildSummaryValues(
        insuranceType,
        healthInsuranceAnnual,
        careInsuranceAnnual,
        totalAnnual,
        monthlyTotal,
        year,
      ),
    },
  }
}
