import { describe, expect, it } from 'vitest'
import { formatCurrency } from '~/utils/currency'
import { formatCurrency as formatCurrencyRelative } from './currency'

describe('path alias ~', () => {
  it('resolves ~/utils/currency to the module in src/utils', () => {
    expect(formatCurrency).toBe(formatCurrencyRelative)
  })

  it('imports a working function through the alias', () => {
    expect(formatCurrency(1234.5)).toContain('1.234,50')
  })
})
