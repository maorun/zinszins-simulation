import { DEFAULT_TAX_RATES, FREIBETRAG_CONSTANTS } from './tax-constants'

export type StepUpFilingStatus = 'single' | 'married'

export interface FreibetragStepUpInput {
  filingStatus: StepUpFilingStatus
  alreadyUsedFreibetrag: number
  etfTeilfreistellungsquote: number
  unrealizedGainRatio: number
  taxRate?: number
}

export interface FreibetragStepUpResult {
  annualFreibetrag: number
  unusedFreibetrag: number
  taxableFractionOfGain: number
  requiredGrossGain: number
  requiredGrossSaleAmount: number
  costBasisStepUp: number
  estimatedFutureTaxSaved: number
}

export function createDefaultFreibetragStepUpInput(): FreibetragStepUpInput {
  return {
    filingStatus: 'single',
    alreadyUsedFreibetrag: 0,
    etfTeilfreistellungsquote: 30,
    unrealizedGainRatio: 40,
    taxRate: DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER,
  }
}

export function getStatutorySparerPauschbetrag(filingStatus: StepUpFilingStatus): number {
  return filingStatus === 'married'
    ? FREIBETRAG_CONSTANTS.LEGACY_COUPLE
    : FREIBETRAG_CONSTANTS.LEGACY_INDIVIDUAL
}

function clampPercentage(value: number): number {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0
}

export function calculateFreibetragStepUp(input: FreibetragStepUpInput): FreibetragStepUpResult {
  const annualFreibetrag = getStatutorySparerPauschbetrag(input.filingStatus)
  const used = Number.isFinite(input.alreadyUsedFreibetrag) ? Math.max(0, input.alreadyUsedFreibetrag) : 0
  const unusedFreibetrag = Math.max(0, annualFreibetrag - used)

  const tfQuote = clampPercentage(input.etfTeilfreistellungsquote)
  const taxableFractionOfGain = Math.max(0, 1 - tfQuote / 100)

  const requiredGrossGain =
    unusedFreibetrag > 0 && taxableFractionOfGain > 0 ? unusedFreibetrag / taxableFractionOfGain : 0

  const gainRatio = clampPercentage(input.unrealizedGainRatio) / 100
  const requiredGrossSaleAmount =
    requiredGrossGain > 0 && gainRatio > 0 ? requiredGrossGain / gainRatio : 0

  const taxRate = input.taxRate ?? DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER
  const estimatedFutureTaxSaved = unusedFreibetrag * taxRate

  return {
    annualFreibetrag,
    unusedFreibetrag,
    taxableFractionOfGain,
    requiredGrossGain,
    requiredGrossSaleAmount,
    costBasisStepUp: requiredGrossGain,
    estimatedFutureTaxSaved,
  }
}
