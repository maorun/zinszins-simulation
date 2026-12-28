import { describe, test, expect } from 'vitest'
import { calculateCryptoSaleTax, isInsideHoldingPeriod } from './crypto-tax'
import { getPrivateSaleFreigrenze } from './tax-constants'

const roundCents = (value: number): number => Math.round(value * 100) / 100

const RATE = 0.4

function sale(soldAt: string, gainPerUnit: number, extra: Partial<Parameters<typeof calculateCryptoSaleTax>[0]> = {}) {
  return calculateCryptoSaleTax({
    lots: [{ acquiredAt: '2024-03-10', quantity: 1, unitCost: 10000 }],
    soldAt,
    quantity: 1,
    unitPrice: 10000 + gainPerUnit,
    incomeTaxRate: RATE,
    ...extra,
  })
}

describe('holding period', () => {
  test('sale after 364 days is taxable and warns', () => {
    const result = sale('2025-03-09', 5000)
    expect(result.lotSales[0].holdingDays).toBe(364)
    expect(result.warnings).toHaveLength(1)
    expect(result.warnings[0]).toContain('2024-03-10')
    expect(result.freigrenzeApplied).toBe(false)
    expect(result.taxableGain).toBe(5000)
    expect(result.yearIncomeTax).toBe(2000)
  })

  test('sale after 366 days is tax-free and has no warning', () => {
    const result = sale('2025-03-11', 5000)
    expect(result.lotSales[0].holdingDays).toBe(366)
    expect(result.warnings).toHaveLength(0)
    expect(result.taxableGain).toBe(0)
    expect(result.yearIncomeTax).toBe(0)
  })

  test('sale on the anniversary is still inside the holding period', () => {
    expect(isInsideHoldingPeriod('2024-03-10', '2025-03-10')).toBe(true)
    expect(isInsideHoldingPeriod('2024-03-10', '2025-03-11')).toBe(false)
  })

  test('29 February acquisition ends on 28 February', () => {
    expect(isInsideHoldingPeriod('2024-02-29', '2025-02-28')).toBe(true)
    expect(isInsideHoldingPeriod('2024-02-29', '2025-03-01')).toBe(false)
  })
})

describe('FIFO', () => {
  test('sells the oldest lot first and mixes taxable and tax-free lots', () => {
    const result = calculateCryptoSaleTax({
      lots: [
        { acquiredAt: '2024-06-01', quantity: 1, unitCost: 20000 },
        { acquiredAt: '2023-01-01', quantity: 1, unitCost: 10000 },
      ],
      soldAt: '2025-03-01',
      quantity: 2,
      unitPrice: 30000,
      incomeTaxRate: RATE,
    })
    expect(result.lotSales.map(l => l.acquiredAt)).toEqual(['2023-01-01', '2024-06-01'])
    expect(result.taxableGainBeforeFreigrenze).toBe(10000)
    expect(result.yearIncomeTax).toBe(4000)
  })

  test('rejects a sale larger than the lots', () => {
    expect(() => sale('2025-03-09', 1, { quantity: 2 })).toThrow(/exceeds the available lots/)
  })
})

describe('Freigrenze', () => {
  test('returns the limit by tax year', () => {
    expect(getPrivateSaleFreigrenze(2023)).toBe(600)
    expect(getPrivateSaleFreigrenze(2022)).toBe(600)
    expect(getPrivateSaleFreigrenze(2024)).toBe(1000)
    expect(getPrivateSaleFreigrenze(2027)).toBe(1000)
    expect(getPrivateSaleFreigrenze()).toBe(1000)
  })

  test.each([
    [2023, 600],
    [2024, 1000],
    [2025, 1000],
    [2026, 1000],
    [2027, 1000],
  ])('year %i: below, at and above the limit %i', (taxYear, limit) => {
    const soldAt = `${taxYear}-03-01`
    const lots = [{ acquiredAt: `${taxYear}-01-10`, quantity: 1, unitCost: 10000 }]
    const run = (gain: number) =>
      calculateCryptoSaleTax({ lots, soldAt, quantity: 1, unitPrice: 10000 + gain, incomeTaxRate: RATE, taxYear })

    const below = run(limit - 1)
    expect(below.freigrenzeApplied).toBe(true)
    expect(below.yearIncomeTax).toBe(0)

    const at = run(limit)
    expect(at.freigrenzeApplied).toBe(false)
    expect(at.yearIncomeTax).toBe(roundCents(limit * RATE))
    expect(at.taxableGain).toBe(limit)
    expect(at.freigrenze).toBe(limit)

    const above = run(limit + 1)
    expect(above.yearIncomeTax).toBe(roundCents((limit + 1) * RATE))
    expect(above.taxableGain).toBe(limit + 1)
  })

  test('prior gains reaching the limit make the whole year taxable', () => {
    const result = sale('2025-03-09', 500, { priorTaxableGainsInYear: 600, taxYear: 2025 })
    expect(result.freigrenzeApplied).toBe(false)
    expect(result.yearTotal).toBe(1100)
    expect(result.yearIncomeTax).toBe(440)
  })

  test('year total one cent below the limit stays tax-free', () => {
    const result = sale('2025-03-09', 500.01, { priorTaxableGainsInYear: 499.98, taxYear: 2025 })
    expect(result.yearTotal).toBe(999.99)
    expect(result.freigrenzeApplied).toBe(true)
    expect(result.yearIncomeTax).toBe(0)
  })

  test('prior losses offset the gain', () => {
    const result = sale('2025-03-09', 1500, { priorTaxableGainsInYear: -600, taxYear: 2025 })
    expect(result.yearTotal).toBe(900)
    expect(result.yearIncomeTax).toBe(0)
  })

  test.each([
    ['malformed date', { soldAt: '2025-3-9' }, /Invalid date/],
    ['rolled-over date', { soldAt: '2025-02-31' }, /Invalid date/],
    ['negative price', { unitPrice: -1 }, /unitPrice/],
    ['NaN quantity', { quantity: Number.NaN }, /quantity/],
    ['tax rate above 1', { incomeTaxRate: 35 }, /fraction/],
    ['negative lot quantity', { lots: [{ acquiredAt: '2024-03-10', quantity: -1, unitCost: 1 }] }, /lot quantity/],
    [
      'lot acquired after sale',
      { lots: [{ acquiredAt: '2025-04-01', quantity: 1, unitCost: 1 }] },
      /later than soldAt/,
    ],
    ['non-finite prior gains', { priorTaxableGainsInYear: Number.POSITIVE_INFINITY }, /priorTaxableGainsInYear/],
    ['negative lot unitCost', { lots: [{ acquiredAt: '2024-03-10', quantity: 1, unitCost: -1 }] }, /unitCost/],
    ['zero sale quantity', { quantity: 0 }, /positive/],
    ['fractional tax year', { taxYear: 2025.5 }, /integer/],
    ['tax year differs from sale year', { taxYear: 2024 }, /year of soldAt/],
  ])('rejects invalid input: %s', (_name, override, message) => {
    expect(() => sale('2025-03-09', 1, override)).toThrow(message)
  })

  test('a loss gives no tax', () => {
    expect(sale('2025-03-09', -500).yearIncomeTax).toBe(0)
  })
})
