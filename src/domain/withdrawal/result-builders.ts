import type {
  CoupleHealthInsuranceYearResult,
  HealthCareInsuranceConfig,
  HealthCareInsuranceYearResult,
} from '../health-care-insurance'
import type { OtherIncomeResult } from '../other-income'
import type { StatutoryPensionResult } from '../statutory-pension'
import type {
  BucketStrategyConfig,
  BuildFinalYearResultParams,
  BuildYearlyResultParams,
  GuenstigerPruefungResultType,
  IncomeSourceFields,
  WithdrawalResultElement,
  WithdrawalStrategy,
} from './types'

// Helper: Check if strategy needs dynamic fields
function needsDynamicFields(strategy: WithdrawalStrategy, bucketConfig?: BucketStrategyConfig): boolean {
  return strategy === 'dynamisch' || (strategy === 'bucket_strategie' && bucketConfig?.subStrategy === 'dynamisch')
}

function buildDynamicFields(
  hasDynamicFields: boolean,
  dynamischeAnpassung: number,
  vorjahresRendite: number | undefined,
) {
  if (!hasDynamicFields) return {}

  return {
    dynamischeAnpassung,
    vorjahresRendite,
  }
}

function buildBucketFields(
  strategy: WithdrawalStrategy,
  cashCushionAtStart: number,
  cashCushion: number,
  bucketUsed: 'portfolio' | 'cash' | undefined,
  refillAmount: number,
) {
  if (strategy !== 'bucket_strategie') return {}

  return {
    cashCushionStart: cashCushionAtStart,
    cashCushionEnd: cashCushion,
    bucketUsed,
    refillAmount: refillAmount > 0 ? refillAmount : undefined,
  }
}

function buildStrategySpecificFields(params: {
  strategy: WithdrawalStrategy
  dynamischeAnpassung: number
  vorjahresRendite: number | undefined
  bucketConfig: BucketStrategyConfig | undefined
  steueroptimierungAnpassung: number
  cashCushionAtStart: number
  cashCushion: number
  bucketUsed: 'portfolio' | 'cash' | undefined
  refillAmount: number
}): {
  dynamischeAnpassung?: number
  vorjahresRendite?: number
  steueroptimierungAnpassung?: number
  cashCushionStart?: number
  cashCushionEnd?: number
  bucketUsed?: 'portfolio' | 'cash'
  refillAmount?: number
} {
  const {
    strategy,
    dynamischeAnpassung,
    vorjahresRendite,
    bucketConfig,
    steueroptimierungAnpassung,
    cashCushionAtStart,
    cashCushion,
    bucketUsed,
    refillAmount,
  } = params

  const hasDynamicFields = needsDynamicFields(strategy, bucketConfig)

  return {
    ...buildDynamicFields(hasDynamicFields, dynamischeAnpassung, vorjahresRendite),
    steueroptimierungAnpassung: strategy === 'steueroptimiert' ? steueroptimierungAnpassung : undefined,
    ...buildBucketFields(strategy, cashCushionAtStart, cashCushion, bucketUsed, refillAmount),
  }
}

/**
 * Helper function: Build statutory pension field if applicable
 */
function buildStatutoryPensionField(year: number, statutoryPensionData: StatutoryPensionResult) {
  if (!statutoryPensionData[year] || statutoryPensionData[year].grossAnnualAmount <= 0) {
    return undefined
  }

  return {
    grossAnnualAmount: statutoryPensionData[year].grossAnnualAmount,
    netAnnualAmount: statutoryPensionData[year].netAnnualAmount,
    incomeTax: statutoryPensionData[year].incomeTax,
    taxableAmount: statutoryPensionData[year].taxableAmount,
  }
}

/**
 * Helper function: Build other income field if applicable
 */
function buildOtherIncomeField(year: number, otherIncomeData: OtherIncomeResult) {
  if (!otherIncomeData[year] || otherIncomeData[year].totalNetAnnualAmount <= 0) {
    return undefined
  }

  return {
    totalNetAmount: otherIncomeData[year].totalNetAnnualAmount,
    totalTaxAmount: otherIncomeData[year].totalTaxAmount,
    sourceCount: otherIncomeData[year].sources.length,
  }
}

/**
 * Helper function: Build health care insurance field if applicable
 */
function buildHealthCareInsuranceField(
  healthCareInsuranceData: HealthCareInsuranceYearResult | undefined,
  healthCareInsuranceConfig: HealthCareInsuranceConfig | undefined,
  coupleHealthCareInsuranceData: CoupleHealthInsuranceYearResult | undefined,
) {
  if (!healthCareInsuranceData || !healthCareInsuranceConfig?.enabled) {
    return undefined
  }

  return {
    healthInsuranceAnnual: healthCareInsuranceData.healthInsuranceAnnual,
    careInsuranceAnnual: healthCareInsuranceData.careInsuranceAnnual,
    totalAnnual: healthCareInsuranceData.totalAnnual,
    healthInsuranceMonthly: healthCareInsuranceData.healthInsuranceMonthly,
    careInsuranceMonthly: healthCareInsuranceData.careInsuranceMonthly,
    totalMonthly: healthCareInsuranceData.totalMonthly,
    usedFixedAmounts: healthCareInsuranceData.usedFixedAmounts || false,
    isRetirementPhase: healthCareInsuranceData.isRetirementPhase,
    effectiveHealthInsuranceRate: healthCareInsuranceData.effectiveHealthInsuranceRate || 0,
    effectiveCareInsuranceRate: healthCareInsuranceData.effectiveCareInsuranceRate || 0,
    capitalIncomeIncluded: healthCareInsuranceData.capitalIncomeIncluded,
    coupleDetails: coupleHealthCareInsuranceData,
  }
}

/**
 * Helper function: Build income source fields for result
 */
function buildIncomeSourceFields(params: {
  year: number
  statutoryPensionData: StatutoryPensionResult
  otherIncomeData: OtherIncomeResult
  healthCareInsuranceData: HealthCareInsuranceYearResult | undefined
  healthCareInsuranceConfig: HealthCareInsuranceConfig | undefined
  coupleHealthCareInsuranceData: CoupleHealthInsuranceYearResult | undefined
}): IncomeSourceFields {
  const {
    year,
    statutoryPensionData,
    otherIncomeData,
    healthCareInsuranceData,
    healthCareInsuranceConfig,
    coupleHealthCareInsuranceData,
  } = params

  return {
    statutoryPension: buildStatutoryPensionField(year, statutoryPensionData),
    otherIncome: buildOtherIncomeField(year, otherIncomeData),
    healthCareInsurance: buildHealthCareInsuranceField(
      healthCareInsuranceData,
      healthCareInsuranceConfig,
      coupleHealthCareInsuranceData,
    ),
  }
}

/**
 * Build base result fields
 */
function buildBaseResultFields(params: BuildYearlyResultParams) {
  return {
    startkapital: params.capitalAtStartOfYear,
    entnahme: params.entnahme,
    endkapital: params.finalCapitalAtEndOfYear,
    bezahlteSteuer: params.totalTaxForYear,
    genutzterFreibetrag: params.freibetragUsedOnGains + params.freibetragUsedOnVorab,
    zinsen: params.finalCapitalAtEndOfYear - (params.capitalAtStartOfYear - params.entnahme),
    monatlicheEntnahme: params.monthlyWithdrawalAmount,
  }
}

/**
 * Build conditional tax fields
 */
function getAltersentlastungsbetragField(
  enableGrundfreibetrag: boolean | undefined,
  altersentlastungsbetrag: number | undefined,
): number | undefined {
  if (!enableGrundfreibetrag || !altersentlastungsbetrag || altersentlastungsbetrag <= 0) {
    return undefined
  }
  return altersentlastungsbetrag
}

function buildConditionalTaxFields(params: BuildYearlyResultParams) {
  return {
    inflationAnpassung: params.inflationConfig?.inflationRate ? params.inflationAnpassung : undefined,
    einkommensteuer: params.enableGrundfreibetrag ? params.einkommensteuer : undefined,
    genutzterGrundfreibetrag: params.enableGrundfreibetrag ? params.genutzterGrundfreibetrag : undefined,
    taxableIncome: params.enableGrundfreibetrag ? params.taxableIncome : undefined,
    altersentlastungsbetrag: getAltersentlastungsbetragField(
      params.enableGrundfreibetrag,
      params.altersentlastungsbetrag,
    ),
  }
}

/**
 * Build Günstigerprüfung result field
 */
function buildGuenstigerPruefungField(guenstigerPruefungResult: GuenstigerPruefungResultType | undefined | null) {
  if (!guenstigerPruefungResult) return undefined

  return {
    abgeltungssteuerAmount: guenstigerPruefungResult.abgeltungssteuerAmount,
    personalTaxAmount: guenstigerPruefungResult.personalTaxAmount,
    usedTaxRate: guenstigerPruefungResult.usedTaxRate,
    isFavorable: guenstigerPruefungResult.isFavorable,
    explanation: guenstigerPruefungResult.explanation,
  }
}

/**
 * Build Vorabpauschale fields
 */
function buildVorabpauschaleFields(params: BuildYearlyResultParams) {
  return {
    vorabpauschale: params.totalVorabpauschale > 0 ? params.totalVorabpauschale : undefined,
    vorabpauschaleDetails: params.vorabpauschaleDetails,
  }
}

/**
 * Helper function: Build yearly result object
 */
function buildYearlyResult(params: BuildYearlyResultParams): WithdrawalResultElement {
  const strategyFields = buildStrategySpecificFields({
    strategy: params.strategy,
    dynamischeAnpassung: params.dynamischeAnpassung,
    vorjahresRendite: params.vorjahresRendite,
    bucketConfig: params.bucketConfig,
    steueroptimierungAnpassung: params.steueroptimierungAnpassung,
    cashCushionAtStart: params.cashCushionAtStart,
    cashCushion: params.cashCushion,
    bucketUsed: params.bucketUsed,
    refillAmount: params.refillAmount,
  })

  const incomeSourceFields = buildIncomeSourceFields({
    year: params.year,
    statutoryPensionData: params.statutoryPensionData,
    otherIncomeData: params.otherIncomeData,
    healthCareInsuranceData: params.healthCareInsuranceData,
    healthCareInsuranceConfig: params.healthCareInsuranceConfig,
    coupleHealthCareInsuranceData: params.coupleHealthCareInsuranceData,
  })

  return {
    ...buildBaseResultFields(params),
    ...buildConditionalTaxFields(params),
    guenstigerPruefungResultRealizedGains: buildGuenstigerPruefungField(params.guenstigerPruefungResultRealizedGains),
    ...buildVorabpauschaleFields(params),
    ...strategyFields,
    ...incomeSourceFields,
  }
}

/**
 * Build the final year result with all collected data
 */
export function buildFinalYearResult(params: BuildFinalYearResultParams): WithdrawalResultElement {
  return buildYearlyResult({
    year: params.year,
    capitalAtStartOfYear: params.capitalAtStartOfYear,
    entnahme: params.withdrawalData.entnahme,
    finalCapitalAtEndOfYear: params.refillData.finalCapitalAtEndOfYear,
    totalTaxForYear: params.totalTaxForYear,
    freibetragUsedOnGains: params.taxResults.freibetragUsedOnGains,
    freibetragUsedOnVorab: params.taxResults.freibetragUsedOnVorab,
    monthlyWithdrawalAmount: params.withdrawalData.monthlyWithdrawalAmount,
    inflationConfig: params.inflationConfig,
    inflationAnpassung: params.withdrawalData.inflationAnpassung,
    enableGrundfreibetrag: params.enableGrundfreibetrag,
    einkommensteuer: params.taxResults.einkommensteuer,
    genutzterGrundfreibetrag: params.taxResults.genutzterGrundfreibetrag,
    taxableIncome: params.taxResults.taxableIncome,
    altersentlastungsbetrag: params.taxResults.altersentlastungsbetrag,
    guenstigerPruefungResultRealizedGains: params.taxResults.guenstigerPruefungResultRealizedGains,
    strategy: params.strategy,
    dynamischeAnpassung: params.withdrawalData.dynamischeAnpassung,
    vorjahresRendite: params.withdrawalData.vorjahresRendite,
    bucketConfig: params.bucketConfig,
    steueroptimierungAnpassung: params.withdrawalData.steueroptimierungAnpassung,
    cashCushionAtStart: params.withdrawalData.cashCushionAtStart,
    cashCushion: params.refillData.finalCashCushion,
    bucketUsed: params.withdrawalData.bucketUsed,
    refillAmount: params.refillData.refillAmount,
    totalVorabpauschale: params.taxResults.totalVorabpauschale,
    vorabpauschaleDetails: params.taxResults.vorabpauschaleDetails,
    statutoryPensionData: params.statutoryPensionData,
    otherIncomeData: params.otherIncomeData,
    healthCareInsuranceData: params.withdrawalData.healthCareInsuranceData,
    healthCareInsuranceConfig: params.healthCareInsuranceConfig,
    coupleHealthCareInsuranceData: params.withdrawalData.coupleHealthCareInsuranceData,
  })
}
