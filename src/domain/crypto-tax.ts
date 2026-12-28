/**
 * Crypto tax rules for private sales (§ 23 EStG), German tax law only.
 *
 * - FIFO: the oldest lots are sold first.
 * - Holding period: a lot sold after more than one year is tax-free.
 * - Freigrenze: 600 EUR up to tax year 2023, 1000 EUR from 2024. Below the limit, the year total
 *   is tax-free. At or above the limit, the full year total is taxable. Losses offset gains.
 * The calculation is deterministic and reads no clock.
 */

import { getPrivateSaleFreigrenze, PRIVATE_SALE_CONSTANTS } from './tax-constants'

const roundCents = (value: number): number => Math.round(value * 100) / 100

export interface CryptoLot {
  /** Acquisition date (ISO string, YYYY-MM-DD) */
  acquiredAt: string
  /** Units bought */
  quantity: number
  /** Price per unit in EUR at acquisition */
  unitCost: number
}

export interface CryptoSaleInput {
  lots: CryptoLot[]
  /** Sale date (ISO string, YYYY-MM-DD) */
  soldAt: string
  /** Units sold */
  quantity: number
  /** Price per unit in EUR at sale */
  unitPrice: number
  /** Personal income tax rate as a fraction, e.g. 0.35 */
  incomeTaxRate: number
  /** Tax year of the Freigrenze. Must equal the year of soldAt. Without a year, the current rule (1000 EUR) applies, even for a sale before 2024. */
  taxYear?: number
  /** Net gain of all earlier § 23 EStG private sales in the same calendar year (losses negative). */
  priorTaxableGainsInYear?: number
}

export interface CryptoLotSale {
  acquiredAt: string
  quantity: number
  proceeds: number
  costBasis: number
  gain: number
  holdingDays: number
  /** true when the sale is inside the holding period (taxable) */
  insideHoldingPeriod: boolean
}

export interface CryptoSaleResult {
  lotSales: CryptoLotSale[]
  /** Gain of lots inside the holding period (can be negative) */
  taxableGainBeforeFreigrenze: number
  /** Gain of this sale plus prior taxable gains of the year, rounded to cents */
  yearTotal: number
  freigrenze: number
  /** true when the Freigrenze makes the gain tax-free */
  freigrenzeApplied: boolean
  /** Taxable gain of the whole calendar year including prior sales */
  taxableGain: number
  /** Income tax of the whole calendar year on private sales, including prior sales */
  yearIncomeTax: number
  /** Warning texts (German) when the user sells inside the holding period */
  warnings: string[]
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

function parseDate(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  const date = match ? new Date(`${value}T00:00:00Z`) : null
  // Round trip rejects rolled-over dates such as 2024-02-31
  if (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error(`Invalid date (expected YYYY-MM-DD): ${value}`)
  }
  return date
}

function assertFiniteNonNegative(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a finite number of at least 0`)
  }
}

function addYears(date: Date, years: number): Date {
  const result = new Date(date.getTime())
  result.setUTCFullYear(result.getUTCFullYear() + years)
  // 29 February maps to 1 March in a non-leap year; keep the date in the same month
  if (result.getUTCMonth() !== date.getUTCMonth()) {
    result.setUTCDate(0)
  }
  return result
}

/** Holding period ends one year after the acquisition. A sale on that day is still taxable. */
export function isInsideHoldingPeriod(acquiredAt: string, soldAt: string): boolean {
  const end = addYears(parseDate(acquiredAt), PRIVATE_SALE_CONSTANTS.HOLDING_PERIOD_YEARS)
  return parseDate(soldAt).getTime() <= end.getTime()
}

function validateTaxYear(input: CryptoSaleInput): void {
  if (input.taxYear === undefined) return
  if (!Number.isInteger(input.taxYear)) {
    throw new Error('taxYear must be an integer')
  }
  if (input.taxYear !== parseDate(input.soldAt).getUTCFullYear()) {
    throw new Error('taxYear must equal the year of soldAt')
  }
}

function validateRates(input: CryptoSaleInput): void {
  assertFiniteNonNegative(input.unitPrice, 'unitPrice')
  assertFiniteNonNegative(input.incomeTaxRate, 'incomeTaxRate')
  if (input.incomeTaxRate > 1) {
    throw new Error('incomeTaxRate must be a fraction between 0 and 1')
  }
  if (!Number.isFinite(input.priorTaxableGainsInYear ?? 0)) {
    throw new Error('priorTaxableGainsInYear must be finite')
  }
}

function validateLots(input: CryptoSaleInput): void {
  for (const lot of input.lots) {
    assertFiniteNonNegative(lot.quantity, 'lot quantity')
    assertFiniteNonNegative(lot.unitCost, 'lot unitCost')
    if (parseDate(lot.acquiredAt).getTime() > parseDate(input.soldAt).getTime()) {
      throw new Error('Lot acquiredAt must not be later than soldAt')
    }
  }
}

function validateQuantity(input: CryptoSaleInput): void {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    throw new Error('Sale quantity must be a positive finite number')
  }
  const available = input.lots.reduce((sum, lot) => sum + lot.quantity, 0)
  if (input.quantity > available + 1e-12) {
    throw new Error('Sale quantity exceeds the available lots')
  }
}

function validate(input: CryptoSaleInput): void {
  parseDate(input.soldAt)
  validateTaxYear(input)
  validateRates(input)
  validateLots(input)
  validateQuantity(input)
}

function sellFifo(input: CryptoSaleInput): CryptoLotSale[] {
  const sorted = [...input.lots].sort((a, b) => a.acquiredAt.localeCompare(b.acquiredAt))
  const soldDate = parseDate(input.soldAt)
  let remaining = input.quantity
  const result: CryptoLotSale[] = []
  for (const lot of sorted) {
    if (remaining <= 0) break
    const quantity = Math.min(lot.quantity, remaining)
    remaining -= quantity
    const proceeds = quantity * input.unitPrice
    const costBasis = quantity * lot.unitCost
    result.push({
      acquiredAt: lot.acquiredAt,
      quantity,
      proceeds,
      costBasis,
      gain: proceeds - costBasis,
      holdingDays: Math.round((soldDate.getTime() - parseDate(lot.acquiredAt).getTime()) / MS_PER_DAY),
      insideHoldingPeriod: isInsideHoldingPeriod(lot.acquiredAt, input.soldAt),
    })
  }
  return result
}

/** Calculate the tax of a crypto sale with FIFO, holding period and Freigrenze. */
export function calculateCryptoSaleTax(input: CryptoSaleInput): CryptoSaleResult {
  validate(input)
  const lotSales = sellFifo(input)
  const taxableLots = lotSales.filter(lot => lot.insideHoldingPeriod)
  const taxableGainBeforeFreigrenze = roundCents(taxableLots.reduce((sum, lot) => sum + lot.gain, 0))
  const priorGains = input.priorTaxableGainsInYear ?? 0
  const yearTotal = roundCents(taxableGainBeforeFreigrenze + priorGains)
  const freigrenze = getPrivateSaleFreigrenze(input.taxYear)
  // Freigrenze: year total below the limit is tax-free, at the limit the full year total is taxable.
  // Prior gains of the year were tax-free only while they stayed below the limit. When this sale
  // reaches the limit, the earlier gains become taxable too (tax of the whole year minus tax already due).
  const freigrenzeApplied = yearTotal < freigrenze
  const taxableYearTotal = freigrenzeApplied ? 0 : Math.max(0, yearTotal)
  const yearIncomeTax = roundCents(taxableYearTotal * input.incomeTaxRate)

  const warnings: string[] = []
  if (taxableLots.length > 0) {
    warnings.push(
      `Verkauf innerhalb der Haltefrist von einem Jahr (Anschaffung am ${taxableLots.map(l => l.acquiredAt).join(', ')}): Der Gewinn ist als privates Veräußerungsgeschäft einkommensteuerpflichtig (§ 23 EStG), soweit die Freigrenze des Jahres nicht greift.`,
    )
  }

  return {
    lotSales,
    taxableGainBeforeFreigrenze,
    yearTotal,
    freigrenze,
    freigrenzeApplied,
    taxableGain: taxableYearTotal,
    yearIncomeTax,
    warnings,
  }
}
