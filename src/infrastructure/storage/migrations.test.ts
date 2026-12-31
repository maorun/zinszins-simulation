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

  describe('Grundfreibetrag migration (version 1 -> 2)', () => {
    const migrate = (config: Record<string, unknown>) =>
      migrateData({ version: 1, timestamp: 'x', config }) as { version: number; config: Record<string, unknown> }

    it('moves the old default 23,208 € to the official mode', () => {
      const result = migrate({ grundfreibetragAktiv: true, grundfreibetragBetrag: 23208 })

      expect(result.version).toBe(CONFIGURATION_VERSION)
      expect(result.config.grundfreibetragManuell).toBe(false)
    })

    it('moves the single value 11,604 € to the official mode', () => {
      expect(migrate({ grundfreibetragBetrag: 11604 }).config.grundfreibetragManuell).toBe(false)
    })

    it('keeps a custom value as manual value', () => {
      const result = migrate({ grundfreibetragBetrag: 15000 })

      expect(result.config.grundfreibetragManuell).toBe(true)
      expect(result.config.grundfreibetragBetrag).toBe(15000)
    })

    it('leaves a configuration without a Grundfreibetrag value unchanged', () => {
      expect(migrate({ rendite: 5 }).config).toEqual({ rendite: 5 })
    })

    it('keeps an explicit mode of the stored configuration', () => {
      const result = migrate({ grundfreibetragBetrag: 23208, grundfreibetragManuell: true })

      expect(result.config.grundfreibetragManuell).toBe(true)
    })

    it('keeps a non-number amount unchanged', () => {
      expect(migrate({ grundfreibetragBetrag: '23208' }).config).toEqual({ grundfreibetragBetrag: '23208' })
    })

    it('gives the same result when it runs a second time on migrated data', () => {
      const once = migrate({ grundfreibetragBetrag: 15000 })

      expect(migrateData(once)).toEqual(once)
    })

    it('keeps a configuration without an object config', () => {
      expect(migrateData({ version: 1, timestamp: 'x' })).toEqual({ version: CONFIGURATION_VERSION, timestamp: 'x' })
    })
  })
})
