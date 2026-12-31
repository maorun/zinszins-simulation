import { generateRandomReturns } from '@domain/random-returns'
import type { BasiszinsConfiguration } from '@domain/types/basiszins'
import { getHistoricalReturns } from '@domain/historical-data'
import { generateMultiAssetReturns } from '@domain/multi-asset-calculations'
import type { LossAccountState, RealizedLossesConfig } from '@domain/loss-offset-accounts'
import type { SimulationAnnualType } from '@domain/types/simulation'
import type { SparplanElement } from '@domain/types/sparplan'
import type { ReturnConfiguration } from '@domain/types/returns'
import { FINANCIAL_DEFAULTS } from './simulate-tax-helpers'
import { calculateYearlySimulation } from './simulate-helpers'


export interface SimulateOptions {
  startYear: number
  endYear: number
  elements: SparplanElement[]
  returnConfig: ReturnConfiguration
  steuerlast: number
  simulationAnnual: SimulationAnnualType
  teilfreistellungsquote?: number
  freibetragPerYear?: { [year: number]: number }
  steuerReduzierenEndkapital?: boolean
  basiszinsConfiguration?: BasiszinsConfiguration
  // Inflation settings for savings phase
  inflationAktivSparphase?: boolean
  inflationsrateSparphase?: number
  inflationAnwendungSparphase?: 'sparplan' | 'gesamtmenge'
  // Variable inflation rates per year (for inflation scenarios)
  variableInflationRates?: Record<number, number>
  // Günstigerprüfung settings
  guenstigerPruefungAktiv?: boolean
  personalTaxRate?: number
  kirchensteuerAktiv?: boolean // Church tax in the Günstigerprüfung (default: off)
  kirchensteuersatz?: number // Church tax rate in percent (8 or 9, default 9)
  // Loss offset account settings (Verlustverrechnungstöpfe)
  lossOffsetEnabled?: boolean
  initialLossAccountState?: LossAccountState // Losses carried forward from before simulation start
  realizedLossesByYear?: Record<number, RealizedLossesConfig> // Realized losses per year
  stockGainsRatio?: number // Ratio of capital gains from stocks (0-1, default 0.7 for typical equity funds)
}

function applyFixedRate(years: number[], fixedRate: number): Record<number, number> {
  const rates: Record<number, number> = {}
  for (const year of years) {
    rates[year] = fixedRate
  }
  return rates
}

/**
 * Applies variable return rates to years, using configured yearly returns.
 * Falls back to 5% default rate for years without a configured return.
 *
 * @param years - Array of years to apply returns to
 * @param yearlyReturns - Record of yearly returns (year -> rate as decimal)
 * @returns A record mapping each year to its configured return rate, or DEFAULT_RETURN_RATE as default
 */
function applyVariableReturns(years: number[], yearlyReturns: Record<number, number>): Record<number, number> {
  const rates: Record<number, number> = {}
  for (const year of years) {
    rates[year] = yearlyReturns[year] ?? FINANCIAL_DEFAULTS.DEFAULT_RETURN_RATE
  }
  return rates
}

type ReturnGenerator = (years: number[]) => Record<number, number>

/**
 * Retrieves a return generator function based on the return configuration mode.
 * Supports fixed, random, variable, historical, and multi-asset return strategies.
 * Falls back to fixed 5% return if mode is not recognized.
 *
 * @param returnConfig - The return configuration specifying mode and parameters
 * @returns Function that generates yearly return rates given an array of years
 */
function getReturnGenerator(returnConfig: ReturnConfiguration): ReturnGenerator {
  const generators: Record<string, ReturnGenerator | undefined> = {
    fixed: years => applyFixedRate(years, returnConfig.fixedRate ?? FINANCIAL_DEFAULTS.DEFAULT_RETURN_RATE),
    random: years => (returnConfig.randomConfig ? generateRandomReturns(years, returnConfig.randomConfig) : {}),
    variable: years =>
      returnConfig.variableConfig ? applyVariableReturns(years, returnConfig.variableConfig.yearlyReturns) : {},
    historical: years => {
      if (!returnConfig.historicalConfig) return applyFixedRate(years, FINANCIAL_DEFAULTS.DEFAULT_RETURN_RATE)
      const historicalReturns = getHistoricalReturns(
        returnConfig.historicalConfig.indexId,
        years[0],
        years[years.length - 1],
      )
      return historicalReturns || applyFixedRate(years, FINANCIAL_DEFAULTS.DEFAULT_RETURN_RATE)
    },
    multiasset: years =>
      returnConfig.multiAssetConfig
        ? generateMultiAssetReturns(years, returnConfig.multiAssetConfig)
        : applyFixedRate(years, FINANCIAL_DEFAULTS.DEFAULT_RETURN_RATE),
  }

  return generators[returnConfig.mode] || (years => applyFixedRate(years, FINANCIAL_DEFAULTS.DEFAULT_RETURN_RATE))
}

/**
 * Generates yearly growth rates for the entire simulation period.
 * Applies the configured return strategy (fixed, random, variable, etc.) to all years.
 *
 * @param startYear - First year of the simulation
 * @param endYear - Last year of the simulation (inclusive)
 * @param returnConfig - Configuration specifying the return strategy
 * @returns Record mapping each year to its growth rate as decimal (e.g., 0.05 for 5%)
 */
function generateYearlyGrowthRates(
  startYear: number,
  endYear: number,
  returnConfig: ReturnConfiguration,
): Record<number, number> {
  const years = Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i)
  const generator = getReturnGenerator(returnConfig)
  return generator(years)
}

// Implementation
export function simulate(options: SimulateOptions): SparplanElement[] {
  const { elements, startYear, endYear, returnConfig } = options

  const yearlyGrowthRates = generateYearlyGrowthRates(startYear, endYear, returnConfig)

  // Clear previous simulations
  for (const element of elements) {
    element.simulation = {}
  }

  // Main simulation loop
  for (let year = startYear; year <= endYear; year++) {
    calculateYearlySimulation(year, elements, yearlyGrowthRates[year], options)
  }

  return elements
}
