import { PRIVATE_SALE_CONSTANTS } from './tax-constants'

export type PreciousMetalType = 'gold' | 'silver'

export interface PreciousMetalsCostInput {
  metal: PreciousMetalType
  investmentAmount: number
  holdingMonths: number
  expectedAnnualReturn: number
  bidAskSpreadPercent: number
  annualStorageFeePercent: number
  marginalTaxRate: number
}

export interface PreciousMetalsCostResult {
  metal: PreciousMetalType
  vatRate: number
  vatCost: number
  spreadCost: number
  initialNetMetalValue: number
  grossEndValue: number
  storageFeesTotal: number
  speculationTaxApplies: boolean
  speculationTax: number
  netEndValue: number
  netTotalReturnPercent: number
  netAnnualizedReturnPercent: number
  annualCostDragPercent: number
}

export const SILVER_VAT_RATE = 0.19

export function createDefaultPreciousMetalsCostInput(): PreciousMetalsCostInput {
  return {
    metal: 'gold',
    investmentAmount: 10_000,
    holdingMonths: 60,
    expectedAnnualReturn: 0.05,
    bidAskSpreadPercent: 3.5,
    annualStorageFeePercent: 0.6,
    marginalTaxRate: 0.35,
  }
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

export function calculatePreciousMetalsCost(input: PreciousMetalsCostInput): PreciousMetalsCostResult {
  const amount = clampNonNegative(input.investmentAmount)
  const months = Math.max(1, Math.floor(clampNonNegative(input.holdingMonths)))
  const years = months / 12
  const grossReturn = clampNonNegative(input.expectedAnnualReturn)
  const spread = Math.min(0.5, clampNonNegative(input.bidAskSpreadPercent) / 100)
  const storageFee = Math.min(0.1, clampNonNegative(input.annualStorageFeePercent) / 100)
  const taxRate = Math.min(0.5, clampNonNegative(input.marginalTaxRate))

  const vatRate = input.metal === 'silver' ? SILVER_VAT_RATE : 0
  const afterVat = amount / (1 + vatRate)
  const vatCost = amount - afterVat
  const initialNetMetalValue = afterVat / (1 + spread)
  const spreadCost = afterVat - initialNetMetalValue

  const grossNoFeeEnd = initialNetMetalValue * Math.pow(1 + grossReturn, years)
  const netReturnRate = grossReturn - storageFee
  const grossEndValue = initialNetMetalValue * Math.pow(1 + netReturnRate, years)
  const storageFeesTotal = Math.max(0, grossNoFeeEnd - grossEndValue)

  const gain = grossEndValue - amount
  const speculationTaxApplies = months <= 12 && gain >= PRIVATE_SALE_CONSTANTS.FREIGRENZE_FROM_2024
  const speculationTax = speculationTaxApplies ? gain * taxRate : 0

  const netEndValue = Math.max(0, grossEndValue - speculationTax)
  const netTotalReturnPercent = amount > 0 ? ((netEndValue - amount) / amount) * 100 : 0
  const netAnnualizedReturnPercent =
    amount > 0 && netEndValue > 0 ? (Math.pow(netEndValue / amount, 1 / years) - 1) * 100 : -100
  const annualCostDragPercent = grossReturn * 100 - netAnnualizedReturnPercent

  return {
    metal: input.metal,
    vatRate,
    vatCost,
    spreadCost,
    initialNetMetalValue,
    grossEndValue,
    storageFeesTotal,
    speculationTaxApplies,
    speculationTax,
    netEndValue,
    netTotalReturnPercent,
    netAnnualizedReturnPercent,
    annualCostDragPercent,
  }
}
