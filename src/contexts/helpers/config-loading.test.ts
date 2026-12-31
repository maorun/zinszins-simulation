import { describe, it, expect, vi } from 'vitest'
import { loadBasicConfig, loadTaxConfig, migrateBasiszinsConfiguration } from './config-loading'
import { createDefaultConfiguration } from './default-config'
import { OFFICIAL_BASISZINSEN } from '@domain/basiszins-table'
import { getBasiszinsForYear } from '@domain/steuer'
import type { BasiszinsConfiguration } from '@domain/types/basiszins'
import type { ExtendedSavedConfiguration } from './config-types'

function createSavedConfig(basiszinsConfiguration?: BasiszinsConfiguration): ExtendedSavedConfiguration {
  const defaultConfig = createDefaultConfiguration()
  return {
    ...defaultConfig,
    basiszinsConfiguration,
  }
}

function createBasicSetters() {
  return {
    setRendite: vi.fn(),
    setSteuerlast: vi.fn(),
    setTeilfreistellungsquote: vi.fn(),
    setFreibetragPerYear: vi.fn(),
    setBasiszinsConfiguration: vi.fn(),
  }
}

describe('migrateBasiszinsConfiguration', () => {
  it('replaces fallback entries with official BMF values', () => {
    const saved: BasiszinsConfiguration = {
      2024: { year: 2024, rate: 0.0255, source: 'fallback', lastUpdated: '2024-01-01T00:00:00.000Z' },
      2025: { year: 2025, rate: 0.02, source: 'fallback', lastUpdated: '2025-01-01T00:00:00.000Z' },
    }

    const migrated = migrateBasiszinsConfiguration(saved)

    expect(migrated[2024]).toEqual({
      year: 2024,
      rate: OFFICIAL_BASISZINSEN[2024],
      source: 'fallback',
      lastUpdated: '2024-01-01T00:00:00.000Z',
    })
    expect(migrated[2024].rate).toBe(0.0229)
    expect(migrated[2025].rate).toBe(OFFICIAL_BASISZINSEN[2025])
  })

  it('keeps manual and api entries unchanged', () => {
    const saved: BasiszinsConfiguration = {
      2024: { year: 2024, rate: 0.035, source: 'manual', lastUpdated: '2024-02-01T00:00:00.000Z' },
      2025: { year: 2025, rate: 0.029, source: 'api', lastUpdated: '2025-02-01T00:00:00.000Z' },
    }

    const migrated = migrateBasiszinsConfiguration(saved)

    expect(migrated[2024]).toEqual(saved[2024])
    expect(migrated[2025]).toEqual(saved[2025])
  })

  it('keeps fallback entries for years not in the official table unchanged', () => {
    const saved: BasiszinsConfiguration = {
      2035: { year: 2035, rate: 0.028, source: 'fallback', lastUpdated: '2024-01-01T00:00:00.000Z' },
    }

    const migrated = migrateBasiszinsConfiguration(saved)

    expect(migrated[2035]).toEqual(saved[2035])
  })

  it('does not mutate the input configuration', () => {
    const saved: BasiszinsConfiguration = {
      2024: { year: 2024, rate: 0.0255, source: 'fallback' },
    }

    migrateBasiszinsConfiguration(saved)

    expect(saved[2024].rate).toBe(0.0255)
  })
})

describe('loadBasicConfig', () => {
  it('migrates a saved fallback entry of 2.55 % for 2024 to 2.29 %', () => {
    const defaultConfig = createDefaultConfiguration()
    const savedConfig = createSavedConfig({
      2024: { year: 2024, rate: 0.0255, source: 'fallback', lastUpdated: '2024-01-01T00:00:00.000Z' },
    })
    const setters = createBasicSetters()

    loadBasicConfig(savedConfig, defaultConfig, setters)

    expect(setters.setBasiszinsConfiguration).toHaveBeenCalledTimes(1)
    const loadedBasiszins = setters.setBasiszinsConfiguration.mock.calls[0][0] as BasiszinsConfiguration
    expect(loadedBasiszins[2024].rate).toBe(0.0229)
    expect(getBasiszinsForYear(2024, loadedBasiszins)).toBe(0.0229)
  })

  it('keeps a saved manual entry for 2024 unchanged', () => {
    const defaultConfig = createDefaultConfiguration()
    const savedConfig = createSavedConfig({
      2024: { year: 2024, rate: 0.04, source: 'manual', lastUpdated: '2024-03-15T00:00:00.000Z' },
    })
    const setters = createBasicSetters()

    loadBasicConfig(savedConfig, defaultConfig, setters)

    const loadedBasiszins = setters.setBasiszinsConfiguration.mock.calls[0][0] as BasiszinsConfiguration
    expect(loadedBasiszins[2024]).toEqual({
      year: 2024,
      rate: 0.04,
      source: 'manual',
      lastUpdated: '2024-03-15T00:00:00.000Z',
    })
    expect(getBasiszinsForYear(2024, loadedBasiszins)).toBe(0.04)
  })

  it('keeps api entries unchanged while migrating fallback entries in the same configuration', () => {
    const defaultConfig = createDefaultConfiguration()
    const savedConfig = createSavedConfig({
      2023: { year: 2023, rate: 0.031, source: 'api' },
      2024: { year: 2024, rate: 0.0255, source: 'fallback' },
      2025: { year: 2025, rate: 0.042, source: 'manual' },
    })
    const setters = createBasicSetters()

    loadBasicConfig(savedConfig, defaultConfig, setters)

    const loadedBasiszins = setters.setBasiszinsConfiguration.mock.calls[0][0] as BasiszinsConfiguration
    expect(loadedBasiszins[2023].rate).toBe(0.031)
    expect(loadedBasiszins[2024].rate).toBe(0.0229)
    expect(loadedBasiszins[2025].rate).toBe(0.042)
  })

  it('uses default basiszinsConfiguration when savedConfig has none', () => {
    const defaultConfig = createDefaultConfiguration()
    const savedConfig = createSavedConfig(undefined)
    const setters = createBasicSetters()

    loadBasicConfig(savedConfig, defaultConfig, setters)

    expect(setters.setBasiszinsConfiguration).toHaveBeenCalledWith(defaultConfig.basiszinsConfiguration)
  })
})

describe('loadTaxConfig - Grundfreibetrag mode', () => {
  const load = (saved: Record<string, unknown>) => {
    const setGrundfreibetragManuell = vi.fn()
    loadTaxConfig(saved as ExtendedSavedConfiguration, createDefaultConfiguration(), {
      setSteuerReduzierenEndkapitalSparphase: vi.fn(),
      setSteuerReduzierenEndkapitalEntspharphase: vi.fn(),
      setGrundfreibetragAktiv: vi.fn(),
      setGrundfreibetragBetrag: vi.fn(),
      setGrundfreibetragManuell,
      setPersonalTaxRate: vi.fn(),
      setGuenstigerPruefungAktiv: vi.fn(),
      setAssetClass: vi.fn(),
      setCustomTeilfreistellungsquote: vi.fn(),
    })
    return setGrundfreibetragManuell
  }

  it.each([
    [{ grundfreibetragBetrag: 11604 }, false],
    [{ grundfreibetragBetrag: 23208 }, false],
    [{}, false],
    [{ grundfreibetragBetrag: 15000 }, true],
    [{ grundfreibetragBetrag: 23208, grundfreibetragManuell: true }, true],
    [{ grundfreibetragBetrag: 15000, grundfreibetragManuell: 'yes' }, true],
  ])('sets the mode of %j to manual=%s', (saved, expected) => {
    expect(load(saved)).toHaveBeenCalledWith(expected)
  })
})
