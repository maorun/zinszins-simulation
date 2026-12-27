import type { WithdrawalFormValue } from '~/domain/types/withdrawal'
import { parseSimulationConfig, type SimulationConfig } from '@domain/types/simulation-config'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'
import { getStorageItem, setStorageItem, removeStorageItem } from './storage-helpers'
import { CONFIGURATION_VERSION, migrateData } from './migrations'
import { logError, logWarning } from '~/utils/logger'
export type { WithdrawalReturnMode, WithdrawalFrequency, WithdrawalFormValue, ComparisonStrategy, SegmentedComparisonStrategy, WithdrawalConfiguration } from '~/domain/types/withdrawal'

/**
 * Alias of SimulationConfig. Kept for existing imports.
 */
export type SavedConfiguration = SimulationConfig

const STORAGE_KEY = 'zinszins-simulation-config'
const STORAGE_VERSION = CONFIGURATION_VERSION

/**
 * Save configuration to localStorage
 */
export function saveConfiguration(config: SavedConfiguration): void {
  try {
    const dataToSave = {
      version: STORAGE_VERSION,
      timestamp: new Date().toISOString(),
      config,
    }
    setStorageItem(STORAGE_KEY, JSON.stringify(dataToSave))
  } catch (error) {
    logError('Failed to save configuration to localStorage:', 'config-storage', error instanceof Error ? error : undefined)
  }
}

/**
 * Legacy withdrawal form value with properties that have been moved to global configuration
 */
interface LegacyWithdrawalFormValue extends WithdrawalFormValue {
  endOfLife?: number
  rmdLifeExpectancyTable?: 'german_2020_22' | 'german_male_2020_22' | 'german_female_2020_22' | 'custom'
  rmdCustomLifeExpectancy?: number
}

/**
 * Migrate legacy endOfLife from withdrawal config to global config
 */
function migrateEndOfLifeSettings(config: SavedConfiguration): SavedConfiguration {
  // If we have a withdrawal config with endOfLife but no global endOfLife, migrate
  if (
    config.withdrawal?.formValue &&
    (config.withdrawal.formValue as LegacyWithdrawalFormValue).endOfLife &&
    config.endOfLife === undefined
  ) {
    const legacyFormValue = config.withdrawal.formValue as LegacyWithdrawalFormValue
    const withdrawalEndOfLife = legacyFormValue.endOfLife
    const lifeExpectancyTable = legacyFormValue.rmdLifeExpectancyTable || 'german_2020_22'
    const customLifeExpectancy = legacyFormValue.rmdCustomLifeExpectancy

    return {
      ...config,
      endOfLife: withdrawalEndOfLife,
      lifeExpectancyTable,
      customLifeExpectancy,
    }
  }

  // Ensure defaults if missing
  return {
    ...config,
    endOfLife: config.endOfLife ?? config.startEnd[1],
    lifeExpectancyTable: config.lifeExpectancyTable ?? 'german_2020_22',
  }
}

/**
 * Migrate legacy single steuerReduzierenEndkapital to phase-specific settings
 */
function migrateTaxSettings(config: SavedConfiguration): SavedConfiguration {
  // If we have the legacy setting but not the new ones, migrate
  if (
    config.steuerReduzierenEndkapital !== undefined &&
    config.steuerReduzierenEndkapitalSparphase === undefined &&
    config.steuerReduzierenEndkapitalEntspharphase === undefined
  ) {
    const legacyValue = config.steuerReduzierenEndkapital
    return {
      ...config,
      steuerReduzierenEndkapitalSparphase: legacyValue,
      steuerReduzierenEndkapitalEntspharphase: legacyValue,
    }
  }

  // Ensure all phase-specific settings have defaults if missing
  return {
    ...config,
    steuerReduzierenEndkapitalSparphase: config.steuerReduzierenEndkapitalSparphase ?? true,
    steuerReduzierenEndkapitalEntspharphase: config.steuerReduzierenEndkapitalEntspharphase ?? true,
  }
}

/**
 * Load configuration from localStorage
 * Returns null if no configuration exists or if loading fails
 */
export function loadConfiguration(): SavedConfiguration | null {
  try {
    const savedData = getStorageItem(STORAGE_KEY)
    if (!savedData) {
      return null
    }

    // Migrate old storage versions before the version check
    const parsedData = migrateData(JSON.parse(savedData)) as { version: number; config?: SavedConfiguration } | null

    // Check version compatibility
    if (!parsedData || parsedData.version !== STORAGE_VERSION || !parsedData.config) {
      logWarning('Configuration version unknown, using defaults', 'config-storage')
      return null
    }

    // Validate with zod. Replace missing or invalid fields with the defaults.
    const validatedConfig = parseSimulationConfig(parsedData.config, createDefaultConfiguration(), (fields) =>
      logWarning(`Configuration fields replaced with defaults: ${fields.join(', ')}`, 'config-storage'),
    )
    if (!validatedConfig) {
      logWarning('Configuration is invalid, using defaults', 'config-storage')
      return null
    }

    // Migrate legacy settings
    let migratedConfig = migrateTaxSettings(validatedConfig)
    migratedConfig = migrateEndOfLifeSettings(migratedConfig)
    return migratedConfig
  } catch (error) {
    logError('Failed to load configuration from localStorage:', 'config-storage', error instanceof Error ? error : undefined)
    return null
  }
}

/**
 * Clear saved configuration from localStorage
 */
export function clearConfiguration(): void {
  try {
    removeStorageItem(STORAGE_KEY)
  } catch (error) {
    logError('Failed to clear configuration from localStorage:', 'config-storage', error instanceof Error ? error : undefined)
  }
}

/**
 * Check if configuration exists in localStorage
 */
export function hasConfiguration(): boolean {
  try {
    return getStorageItem(STORAGE_KEY) !== null
  } catch (_error) {
    return false
  }
}
