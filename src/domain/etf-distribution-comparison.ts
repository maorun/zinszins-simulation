import { DEFAULT_TAX_RATES, FREIBETRAG_CONSTANTS } from './tax-constants'

export interface EtfDistributionComparisonInput {
  initialInvestment: number
  annualContribution: number
  horizonYears: number
  totalReturnRate: number
  dividendYield: number
  basiszins: number
  teilfreistellungsquote: number
  annualSparerPauschbetrag: number
  taxRate?: number
}

export interface EtfVariantResult {
  variant: 'accumulating' | 'distributing'
  label: string
  grossEndValue: number
  totalTaxPaidDuringHorizon: number
  totalFreibetragUsed: number
  finalSaleTax: number
  netEndWealth: number
}

export interface EtfDistributionComparisonResult {
  accumulating: EtfVariantResult
  distributing: EtfVariantResult
  advantageNetWealth: number
  betterVariant: 'accumulating' | 'distributing' | 'equal'
}

export function createDefaultEtfDistributionComparisonInput(): EtfDistributionComparisonInput {
  return {
    initialInvestment: 25_000,
    annualContribution: 6_000,
    horizonYears: 25,
    totalReturnRate: 0.07,
    dividendYield: 0.02,
    basiszins: 0.0253,
    teilfreistellungsquote: 0.3,
    annualSparerPauschbetrag: FREIBETRAG_CONSTANTS.LEGACY_INDIVIDUAL,
    taxRate: DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER,
  }
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

function simulateAccumulating(input: EtfDistributionComparisonInput, taxRate: number): EtfVariantResult {
  const years = Math.min(40, Math.max(1, Math.floor(input.horizonYears)))
  const tf = Math.min(1, clampNonNegative(input.teilfreistellungsquote))
  const freibetrag = clampNonNegative(input.annualSparerPauschbetrag)
  const basiszins = clampNonNegative(input.basiszins)

  let value = clampNonNegative(input.initialInvestment)
  let costBasis = value
  let cumulativeVorab = 0
  let totalTaxPaid = 0
  let totalFreibetragUsed = 0

  for (let y = 0; y < years; y++) {
    const startValue = value + clampNonNegative(input.annualContribution)
    costBasis += clampNonNegative(input.annualContribution)
    const endBeforeTax = startValue * (1 + input.totalReturnRate)
    const gain = endBeforeTax - startValue
    const basisertrag = startValue * basiszins * 0.7
    const vorabpauschale = gain > 0 ? Math.min(basisertrag, gain) : 0

    const taxableVorab = vorabpauschale * (1 - tf)
    const usedFreibetrag = Math.min(freibetrag, taxableVorab)
    const tax = Math.max(0, taxableVorab - usedFreibetrag) * taxRate

    totalFreibetragUsed += usedFreibetrag
    totalTaxPaid += tax
    cumulativeVorab += vorabpauschale
    value = Math.max(0, endBeforeTax - tax)
  }

  const finalTaxableGain = Math.max(0, value - costBasis - cumulativeVorab)
  const finalSaleTax = finalTaxableGain * (1 - tf) * taxRate
  return {
    variant: 'accumulating',
    label: 'Thesaurierend (Vorabpauschale § 18 InvStG)',
    grossEndValue: value,
    totalTaxPaidDuringHorizon: totalTaxPaid,
    totalFreibetragUsed,
    finalSaleTax,
    netEndWealth: value - finalSaleTax,
  }
}

function simulateDistributing(input: EtfDistributionComparisonInput, taxRate: number): EtfVariantResult {
  const years = Math.min(40, Math.max(1, Math.floor(input.horizonYears)))
  const tf = Math.min(1, clampNonNegative(input.teilfreistellungsquote))
  const freibetrag = clampNonNegative(input.annualSparerPauschbetrag)
  const basiszins = clampNonNegative(input.basiszins)
  const divYield = Math.min(input.totalReturnRate, clampNonNegative(input.dividendYield))
  const priceReturn = input.totalReturnRate - divYield

  let value = clampNonNegative(input.initialInvestment)
  let costBasis = value
  let cumulativeResidualVorab = 0
  let totalTaxPaid = 0
  let totalFreibetragUsed = 0

  for (let y = 0; y < years; y++) {
    const startValue = value + clampNonNegative(input.annualContribution)
    costBasis += clampNonNegative(input.annualContribution)

    const dividend = startValue * divYield
    const priceEnd = startValue * (1 + priceReturn)
    const totalGain = priceEnd + dividend - startValue
    const basisertrag = startValue * basiszins * 0.7
    const residualVorab = totalGain > 0 ? Math.max(0, Math.min(basisertrag, totalGain) - dividend) : 0

    const taxableIncome = (dividend + residualVorab) * (1 - tf)
    const usedFreibetrag = Math.min(freibetrag, taxableIncome)
    const tax = Math.max(0, taxableIncome - usedFreibetrag) * taxRate
    const netDividend = Math.max(0, dividend - tax)

    totalFreibetragUsed += usedFreibetrag
    totalTaxPaid += tax
    cumulativeResidualVorab += residualVorab
    costBasis += netDividend
    value = priceEnd + netDividend
  }

  const finalTaxableGain = Math.max(0, value - costBasis - cumulativeResidualVorab)
  const finalSaleTax = finalTaxableGain * (1 - tf) * taxRate
  return {
    variant: 'distributing',
    label: 'Ausschüttend (Wiederanlage)',
    grossEndValue: value,
    totalTaxPaidDuringHorizon: totalTaxPaid,
    totalFreibetragUsed,
    finalSaleTax,
    netEndWealth: value - finalSaleTax,
  }
}

export function calculateEtfDistributionComparison(
  input: EtfDistributionComparisonInput,
): EtfDistributionComparisonResult {
  const taxRate = input.taxRate ?? DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER
  const accumulating = simulateAccumulating(input, taxRate)
  const distributing = simulateDistributing(input, taxRate)
  const diff = accumulating.netEndWealth - distributing.netEndWealth
  const betterVariant = Math.abs(diff) < 1 ? 'equal' : diff > 0 ? 'accumulating' : 'distributing'

  return {
    accumulating,
    distributing,
    advantageNetWealth: Math.abs(diff),
    betterVariant,
  }
}
