import { describe, it, expect } from 'vitest'
import { getGrundfreibetragForYear } from './grundfreibetrag'

describe('getGrundfreibetragForYear', () => {
  it.each([
    [2023, 10908],
    [2024, 11784],
    [2025, 12096],
    [2026, 12348],
  ])('returns the official value for %i', (year, expected) => {
    expect(getGrundfreibetragForYear(year)).toBe(expected)
  })

  it('uses the latest known value for later years', () => {
    expect(getGrundfreibetragForYear(2040)).toBe(12348)
  })

  it('uses the earliest known value for earlier years', () => {
    expect(getGrundfreibetragForYear(2020)).toBe(10908)
  })

  it('uses the earliest known value when the year is NaN', () => {
    expect(getGrundfreibetragForYear(Number.NaN)).toBe(10908)
  })
})
