import { describe, it, expect } from 'vitest'
import { getTaxSuggestions, type TaxSuggestionInput } from './tax-suggestions'

const base: Omit<TaxSuggestionInput, 'accounts'> = {
  totalFreibetrag: 1000,
  steuerlast: 26.375,
  teilfreistellungsquote: 0,
}

describe('getTaxSuggestions', () => {
  it('suggests using an unused allowance with a saving above 0', () => {
    const result = getTaxSuggestions({
      ...base,
      accounts: [{ id: 'a', name: 'DKB', expectedCapitalGains: 1000, assignedFreibetrag: 0 }],
    })
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe('unused-freibetrag')
    expect(result[0].estimatedSaving).toBe(263.75)
    expect(result[0].title).toBe('Ungenutzten Sparerpauschbetrag zuweisen')
    expect(result[0].action).toContain('1.000,00 €')
  })

  it('returns an empty list when the allowance is fully used', () => {
    const result = getTaxSuggestions({
      ...base,
      accounts: [{ id: 'a', name: 'DKB', expectedCapitalGains: 1000, assignedFreibetrag: 1000 }],
    })
    expect(result).toEqual([])
  })

  it('returns an empty list without accounts', () => {
    expect(getTaxSuggestions({ ...base, accounts: [] })).toEqual([])
  })

  it('returns an empty list when gains are fully sheltered after Teilfreistellung', () => {
    const result = getTaxSuggestions({
      ...base,
      teilfreistellungsquote: 30,
      accounts: [{ id: 'a', name: 'ING', expectedCapitalGains: 1000, assignedFreibetrag: 700 }],
    })
    expect(result).toEqual([])
  })

  it('suggests redistribution when allowance sits on an account without gains', () => {
    const result = getTaxSuggestions({
      ...base,
      accounts: [
        { id: 'a', name: 'Leer', expectedCapitalGains: 0, assignedFreibetrag: 1000 },
        { id: 'b', name: 'Depot', expectedCapitalGains: 1000, assignedFreibetrag: 0 },
      ],
    })
    const redistribute = result.find(s => s.id === 'redistribute-freistellungsauftrag')
    expect(redistribute).toBeDefined()
    expect(redistribute!.estimatedSaving).toBe(263.75)
    expect(redistribute!.title).toBe('Freistellungsaufträge umverteilen')
    expect(redistribute!.action).toContain('höchsten steuerpflichtigen Erträgen')
    expect(result.find(s => s.id === 'unused-freibetrag')).toBeUndefined()
  })

  it('returns both suggestions sorted by saving without double counting', () => {
    const result = getTaxSuggestions({
      ...base,
      accounts: [
        { id: 'a', name: 'Leer', expectedCapitalGains: 0, assignedFreibetrag: 600 },
        { id: 'b', name: 'Depot', expectedCapitalGains: 1000, assignedFreibetrag: 0 },
      ],
    })
    expect(result.map(s => s.id)).toEqual(['redistribute-freistellungsauftrag', 'unused-freibetrag'])
    expect(result[0].estimatedSaving).toBe(158.25)
    expect(result[1].estimatedSaving).toBe(105.5)
    expect(result[0].estimatedSaving + result[1].estimatedSaving).toBeCloseTo(263.75, 5)
  })

  it('applies the Teilfreistellung to the saving', () => {
    const result = getTaxSuggestions({
      ...base,
      teilfreistellungsquote: 30,
      accounts: [{ id: 'a', name: 'ING', expectedCapitalGains: 1000, assignedFreibetrag: 0 }],
    })
    expect(result).toHaveLength(1)
    expect(result[0].estimatedSaving).toBe(184.63)
  })

  it('ignores NaN and negative account values', () => {
    const result = getTaxSuggestions({
      ...base,
      accounts: [
        { id: 'a', name: 'NaN', expectedCapitalGains: Number.NaN, assignedFreibetrag: Number.NaN },
        { id: 'b', name: 'Negativ', expectedCapitalGains: -500, assignedFreibetrag: -100 },
      ],
    })
    expect(result).toEqual([])
  })

  it('caps the saving at the available allowance', () => {
    const result = getTaxSuggestions({
      ...base,
      accounts: [{ id: 'a', name: 'DKB', expectedCapitalGains: 5000, assignedFreibetrag: 400 }],
    })
    expect(result).toHaveLength(1)
    expect(result[0].estimatedSaving).toBeCloseTo(600 * 0.26375, 5)
  })

  it('is deterministic and ignores invalid numbers', () => {
    const input: TaxSuggestionInput = {
      ...base,
      steuerlast: Number.NaN,
      accounts: [{ id: 'a', name: 'X', expectedCapitalGains: 1000, assignedFreibetrag: 0 }],
    }
    expect(getTaxSuggestions(input)).toEqual(getTaxSuggestions(input))
    expect(getTaxSuggestions(input)).toEqual([])
  })
})
