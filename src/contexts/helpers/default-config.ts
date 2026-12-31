import type { BasiszinsConfiguration } from '~/infrastructure/api/bundesbank-api'
import type { DefaultConfiguration } from './config-types'
import { OFFICIAL_BASISZINSEN } from '@domain/basiszins-table'
import { getGrundfreibetragForYear, LATEST_TAX_YEAR } from '@domain/tax-years'
import { initialSparplan } from '@domain/sparplan-utils'
import { DEFAULT_TAX_RATES } from '../../utils/business-constants'
import { SimulationAnnual, type SimulationAnnualType } from '@domain/types/simulation'
import type { ReturnMode } from '@domain/types/returns'

export type DefaultConfigType = DefaultConfiguration & {
  randomSeed: undefined
  customLifeExpectancy: undefined
  gender: 'male' | 'female'
  spouse: { birthYear: number; gender: 'male' | 'female' }
  birthYear: number
  endOfLife: number
  expectedLifespan: number
  useAutomaticCalculation: boolean
  sparplan: Array<typeof initialSparplan>
  startEnd: [number, number]
  simulationAnnual: SimulationAnnualType
}

/**
 * Create default configuration with historical Basiszins rates
 */
export function createDefaultConfiguration(): DefaultConfigType {
  return {
    rendite: 5,
    steuerlast: DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER_PERCENT,
    teilfreistellungsquote: 30,
    freibetragPerYear: { 2023: 2000 },
    // Default Basiszins configuration with historical rates
    basiszinsConfiguration: {
      ...Object.fromEntries(
        Object.entries(OFFICIAL_BASISZINSEN).map(([year, rate]) => [
          year,
          { year: Number(year), rate, source: 'fallback' as const, lastUpdated: new Date().toISOString() },
        ]),
      ),
    } as BasiszinsConfiguration,
    // Default: taxes reduce capital for savings and withdrawal phases
    steuerReduzierenEndkapitalSparphase: true,
    steuerReduzierenEndkapitalEntspharphase: true,
    // Grundfreibetrag settings (German basic tax allowance for retirees)
    grundfreibetragAktiv: true,
    // Manual value per year. It applies only in the manual mode.
    grundfreibetragBetrag: getGrundfreibetragForYear(LATEST_TAX_YEAR),
    // Default: official Grundfreibetrag of each tax year
    grundfreibetragManuell: false,
    // Personal income tax rate for Günstigerprüfung (default: 25% - typical middle income tax rate)
    personalTaxRate: 25,
    // Günstigerprüfung settings (automatic tax optimization: Abgeltungssteuer vs personal income tax)
    guenstigerPruefungAktiv: true,
    returnMode: 'random' as ReturnMode,
    averageReturn: 7,
    standardDeviation: 15,
    randomSeed: undefined,
    variableReturns: {},
    historicalIndex: 'dax',
    // Inflation settings for savings phase (default: enabled with 2%)
    inflationAktivSparphase: true,
    inflationsrateSparphase: 2,
    inflationAnwendungSparphase: 'gesamtmenge' as 'sparplan' | 'gesamtmenge',
    startEnd: [2040, 2080] as [number, number],
    sparplan: [initialSparplan],
    simulationAnnual: SimulationAnnual.monthly,
    // Global End of Life and Life Expectancy settings
    endOfLife: 2080,
    lifeExpectancyTable: 'german_2020_22' as
      | 'german_2020_22'
      | 'german_male_2020_22'
      | 'german_female_2020_22'
      | 'custom',
    customLifeExpectancy: undefined,
    // Gender and couple planning configuration
    planningMode: 'couple' as 'individual' | 'couple',
    gender: 'male' as 'male' | 'female',
    spouse: { birthYear: 1986, gender: 'female' as 'male' | 'female' },
    // Birth year helper for end of life calculation
    birthYear: 1984,
    expectedLifespan: 85,
    useAutomaticCalculation: true,
  }
}
