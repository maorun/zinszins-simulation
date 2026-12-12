import type { BasiszinsConfiguration } from '~/services/bundesbank-api'
import type { StatutoryPensionConfig, CoupleStatutoryPensionConfig } from '@domain/statutory-pension'
import type { OtherIncomeConfiguration } from '@domain/other-income'
import type { CareCostConfiguration } from '@domain/care-cost-simulation'
import type { FinancialGoal } from '@domain/financial-goals'

import type { WithdrawalFormValue, WithdrawalConfiguration } from '~/domain/types/withdrawal'
import type { ReturnMode } from '@domain/types/returns'
import type { Sparplan } from '@domain/types/sparplan'
import type { SimulationAnnualType } from '@domain/types/simulation'
import { getStorageItem, setStorageItem, removeStorageItem } from './storage-helpers'
import { CONFIGURATION_VERSION, migrateData } from './migrations'
export type { WithdrawalReturnMode, WithdrawalFrequency, WithdrawalFormValue, ComparisonStrategy, SegmentedComparisonStrategy, WithdrawalConfiguration } from '~/domain/types/withdrawal'

/**
 * Configuration interface for values that should be persisted
 */
export interface SavedConfiguration {
  rendite: number
  steuerlast: number
  teilfreistellungsquote: number
  freibetragPerYear: { [year: number]: number }
  // Basiszins configuration for Vorabpauschale calculation
  basiszinsConfiguration?: BasiszinsConfiguration
  // Legacy single setting for backward compatibility
  steuerReduzierenEndkapital?: boolean
  // New phase-specific settings
  steuerReduzierenEndkapitalSparphase?: boolean
  steuerReduzierenEndkapitalEntspharphase?: boolean
  // Grundfreibetrag settings
  grundfreibetragAktiv?: boolean
  grundfreibetragBetrag?: number
  // Personal income tax settings for Günstigerprüfung
  personalTaxRate?: number
  guenstigerPruefungAktiv?: boolean
  returnMode: ReturnMode
  averageReturn: number
  standardDeviation: number
  randomSeed?: number
  variableReturns: Record<number, number>
  historicalIndex?: string
  // Inflation settings for savings phase
  inflationAktivSparphase?: boolean
  inflationsrateSparphase?: number
  inflationAnwendungSparphase?: 'sparplan' | 'gesamtmenge'
  startEnd: [number, number]
  sparplan: Sparplan[]
  simulationAnnual: SimulationAnnualType
  // Global End of Life and Life Expectancy configuration
  endOfLife?: number
  lifeExpectancyTable?: 'german_2020_22' | 'german_male_2020_22' | 'german_female_2020_22' | 'custom'
  customLifeExpectancy?: number
  // Gender and couple planning configuration
  planningMode?: 'individual' | 'couple'
  gender?: 'male' | 'female'
  // Couple planning fields
  spouse?: {
    birthYear?: number
    gender: 'male' | 'female'
  }
  // Birth year helper for end of life calculation
  birthYear?: number
  expectedLifespan?: number
  useAutomaticCalculation?: boolean
  // Withdrawal configuration
  withdrawal?: WithdrawalConfiguration
  // Statutory pension configuration
  statutoryPensionConfig?: StatutoryPensionConfig
  // Couple statutory pension configuration (new enhanced version)
  coupleStatutoryPensionConfig?: CoupleStatutoryPensionConfig
  // Other income sources configuration
  otherIncome?: OtherIncomeConfiguration
  // Care cost configuration
  careCostConfiguration?: CareCostConfiguration
  // Financial goals configuration
  financialGoals?: FinancialGoal[]
}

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
    console.error('Failed to save configuration to localStorage:', error)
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
      console.warn('Configuration version unknown, using defaults')
      return null
    }

    // Migrate legacy settings
    let migratedConfig = migrateTaxSettings(parsedData.config)
    migratedConfig = migrateEndOfLifeSettings(migratedConfig)
    return migratedConfig
  } catch (error) {
    console.error('Failed to load configuration from localStorage:', error)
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
    console.error('Failed to clear configuration from localStorage:', error)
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
