import { DEFAULT_TAX_RATES } from './tax-constants'

export type ForeignWithholdingCountry = 'usa' | 'switzerland' | 'france' | 'austria' | 'custom'

export const FOREIGN_WITHHOLDING_PRESETS: Record<
  Exclude<ForeignWithholdingCountry, 'custom'>,
  { label: string; withholdingRatePercent: number }
> = {
  usa: { label: 'USA (15 % Quellensteuer)', withholdingRatePercent: 15 },
  switzerland: { label: 'Schweiz (35 % Quellensteuer)', withholdingRatePercent: 35 },
  france: { label: 'Frankreich (25 % Quellensteuer)', withholdingRatePercent: 25 },
  austria: { label: 'Österreich (27,5 % Quellensteuer)', withholdingRatePercent: 27.5 },
}

export const GERMAN_WITHHOLDING_CREDIT_CAP = 0.15
const GERMAN_BASE_ABGELTUNG_RATE = 0.25
const SOLZ_RATE = 0.055

export interface ForeignWithholdingDragInput {
  portfolioValue: number
  grossDividendYieldPercent: number
  country: ForeignWithholdingCountry
  foreignWithholdingRatePercent: number
  remainingSparerPauschbetrag: number
  reclaimRatePercent: number
}

export interface ForeignWithholdingDragResult {
  grossDividend: number
  taxableDividend: number
  foreignTaxWithheld: number
  creditableForeignTax: number
  remainingGermanTax: number
  nonCreditableExcessDrag: number
  reclaimedForeignTax: number
  finalUnreclaimedDrag: number
  totalTaxBurden: number
  netDividend: number
  netDividendYieldPercent: number
  effectiveTotalTaxRatePercent: number
  referenceGermanOnlyRatePercent: number
}

export function createDefaultForeignWithholdingDragInput(): ForeignWithholdingDragInput {
  return {
    portfolioValue: 100_000,
    grossDividendYieldPercent: 3.5,
    country: 'switzerland',
    foreignWithholdingRatePercent: FOREIGN_WITHHOLDING_PRESETS.switzerland.withholdingRatePercent,
    remainingSparerPauschbetrag: 0,
    reclaimRatePercent: 0,
  }
}

export function calculateForeignWithholdingDrag(
  input: ForeignWithholdingDragInput,
): ForeignWithholdingDragResult {
  const portfolioValue = Math.max(0, input.portfolioValue)
  const grossYield = Math.max(0, input.grossDividendYieldPercent) / 100
  const grossDividend = portfolioValue * grossYield
  const pauschbetrag = Math.max(0, input.remainingSparerPauschbetrag)
  const taxableDividend = Math.max(0, grossDividend - pauschbetrag)

  const withholdingRate = Math.min(50, Math.max(0, input.foreignWithholdingRatePercent)) / 100
  const foreignTaxWithheld = grossDividend * withholdingRate

  const baseGermanAbgeltung = taxableDividend * GERMAN_BASE_ABGELTUNG_RATE
  const maxCreditable = taxableDividend * GERMAN_WITHHOLDING_CREDIT_CAP
  const creditableForeignTax = Math.min(foreignTaxWithheld, maxCreditable, baseGermanAbgeltung)

  const remainingGermanBase = Math.max(0, baseGermanAbgeltung - creditableForeignTax)
  const remainingGermanTax = remainingGermanBase * (1 + SOLZ_RATE)

  const nonCreditableExcessDrag = Math.max(0, foreignTaxWithheld - creditableForeignTax)
  const reclaimRate = Math.min(100, Math.max(0, input.reclaimRatePercent)) / 100
  const reclaimedForeignTax = nonCreditableExcessDrag * reclaimRate
  const finalUnreclaimedDrag = nonCreditableExcessDrag - reclaimedForeignTax

  const totalTaxBurden = foreignTaxWithheld - reclaimedForeignTax + remainingGermanTax
  const netDividend = Math.max(0, grossDividend - totalTaxBurden)
  const netDividendYieldPercent = portfolioValue > 0 ? (netDividend / portfolioValue) * 100 : 0
  const effectiveTotalTaxRatePercent = grossDividend > 0 ? (totalTaxBurden / grossDividend) * 100 : 0

  return {
    grossDividend,
    taxableDividend,
    foreignTaxWithheld,
    creditableForeignTax,
    remainingGermanTax,
    nonCreditableExcessDrag,
    reclaimedForeignTax,
    finalUnreclaimedDrag,
    totalTaxBurden,
    netDividend,
    netDividendYieldPercent,
    effectiveTotalTaxRatePercent,
    referenceGermanOnlyRatePercent: DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER_PERCENT,
  }
}
