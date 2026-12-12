import { describe, it, expect } from 'vitest'
import { CONFIGURATION_MIGRATIONS, CONFIGURATION_VERSION, migrateData } from './migrations'

describe('migrations', () => {
  it('uses one migration for each version step', () => {
    expect(CONFIGURATION_VERSION).toBe(CONFIGURATION_MIGRATIONS.length)
  })

  it('applies each step from the stored version in order', () => {
    const steps = [
      (data: unknown) => ({ ...(data as object), a: 1 }),
      (data: unknown) => ({ ...(data as object), b: 2 }),
    ]

    expect(migrateData({ version: 0 }, steps)).toEqual({ version: 2, a: 1, b: 2 })
    expect(migrateData({ version: 1 }, steps)).toEqual({ version: 2, b: 2 })
    expect(migrateData({ version: 2 }, steps)).toEqual({ version: 2 })
  })

  it('returns null for data without a version stamp', () => {
    expect(migrateData({ config: {} })).toBeNull()
  })

  it('returns null when a step returns no object', () => {
    expect(migrateData({ version: 0 }, [() => 'text'])).toBeNull()
    expect(migrateData({ version: 0 }, [() => null])).toBeNull()
  })

  it('returns null for unknown versions and invalid data', () => {
    expect(migrateData({ version: 99 })).toBeNull()
    expect(migrateData({ version: 'x' })).toBeNull()
    expect(migrateData({ version: -1 })).toBeNull()
    expect(migrateData(null)).toBeNull()
    expect(migrateData('text')).toBeNull()
  })
})
