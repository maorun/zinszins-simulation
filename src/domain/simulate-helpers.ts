import { getBasiszinsForYear, calculateVorabpauschaleDetailed } from '@domain/steuer'
import { calculateDynamicSavingsRate } from '@domain/dynamic-savings-rate'
import type { SimulationResultElement, SimulationAnnualType } from '@domain/types/simulation'
import type { SparplanElement } from '@domain/types/sparplan'
import type { SimulateOptions } from './simulate'
import {
  type YearlyCalculation,
  FINANCIAL_DEFAULTS,
  getInflationRateForYear,
  shouldProcessElement,
  calculateGuenstigerPruefung,
  applyTaxes,
  shouldApplyInflationReduction,
  shouldAddInflationAdjustedValues,
  addInflationAdjustedValues,
} from './simulate-tax-helpers'

function calculateTERCosts(
  element: SparplanElement,
  startkapital: number,
  endkapitalVorKosten: number,
  anteilImJahr: number,
): number {
  if (!element.ter || element.ter <= 0) {
    return 0
  }
  const averageCapital = (startkapital + endkapitalVorKosten) / 2
  return averageCapital * (element.ter / 100) * (anteilImJahr / 12)
}

/**
 * Calculates one-time transaction costs for the first year of investment.
 * Supports both percentage-based and absolute transaction costs.
 * Transaction costs are only applied in the year when the investment starts.
 *
 * @param element - The savings plan element with transaction cost configuration
 * @param isFirstYear - Whether this is the first year of the investment
 * @returns Transaction costs for the first year, or 0 for subsequent years
 */
function calculateTransactionCosts(element: SparplanElement, isFirstYear: boolean): number {
  if (!isFirstYear) {
    return 0
  }

  const investmentAmount = element.einzahlung
  let costs = 0

  // Percentage-based transaction costs
  if (element.transactionCostPercent && element.transactionCostPercent > 0) {
    costs += investmentAmount * (element.transactionCostPercent / 100)
  }

  // Absolute transaction costs
  if (element.transactionCostAbsolute && element.transactionCostAbsolute > 0) {
    costs += element.transactionCostAbsolute
  }

  return costs
}

/**
 * Calculates all costs (TER and transaction costs) for a savings plan element in a year.
 * Determines if this is the first year and applies costs accordingly.
 *
 * @param element - The savings plan element with cost configuration
 * @param startkapital - Capital at the beginning of the year
 * @param endkapitalVorKosten - Capital at year end before costs are deducted
 * @param year - The current year being simulated
 * @param anteilImJahr - Fraction of year the investment was held (12 for full year)
 * @returns Object containing terCosts, transactionCosts, and totalCosts
 */
function calculateCosts(
  element: SparplanElement,
  startkapital: number,
  endkapitalVorKosten: number,
  year: number,
  anteilImJahr: number,
): { terCosts: number; transactionCosts: number; totalCosts: number } {
  const isFirstYear = !element.simulation?.[year - 1]?.endkapital

  const terCosts = calculateTERCosts(element, startkapital, endkapitalVorKosten, anteilImJahr)
  const transactionCosts = calculateTransactionCosts(element, isFirstYear)
  const totalCosts = terCosts + transactionCosts

  return { terCosts, transactionCosts, totalCosts }
}

/**
 * Calculates inflation-adjusted contribution amount for a given year.
 * Compounds the original amount with inflation from base year to current year.
 *
 * @param originalAmount - The base contribution amount without inflation adjustment
 * @param baseYear - The base year to start inflation adjustment from
 * @param currentYear - The current year to calculate adjusted amount for
 * @param inflationRate - Annual inflation rate as decimal (e.g., 0.02 for 2%)
 * @returns The inflation-adjusted contribution amount, or original if no inflation
 */
function getInflationAdjustedContribution(
  originalAmount: number,
  baseYear: number,
  currentYear: number,
  inflationRate: number,
): number {
  if (inflationRate <= 0) return originalAmount
  const yearsPassed = currentYear - baseYear
  if (yearsPassed <= 0) return originalAmount
  return originalAmount * Math.pow(1 + inflationRate, yearsPassed)
}

/**
 * Retrieves the base contribution amount for a year, applying dynamic savings rate if configured.
 * Dynamic savings rates allow contributions to change over time based on age or time-based adjustments.
 *
 * @param element - The savings plan element with contribution settings
 * @param year - The current year to get contribution for
 * @param options - Simulation options containing start year and other settings
 * @returns The base contribution amount (before inflation adjustment)
 */
function getBaseSavingsAmount(element: SparplanElement, year: number, options: SimulateOptions): number {
  // Apply dynamic savings rate adjustment if configured
  if (element.dynamicSavingsConfig?.enabled && element.type === 'sparplan') {
    return calculateDynamicSavingsRate(year, options.startYear, element.dynamicSavingsConfig)
  }
  
  return element.einzahlung
}

/**
 * Determines whether inflation adjustment should be applied to savings contributions.
 * 
 * Inflation adjustment is applied when ALL of these conditions are met:
 * 1. Inflation is configured (either fixed or variable rates)
 * 2. Current year has a positive inflation rate
 * 3. Inflation mode is set to "sparplan" (adjust contributions) rather than "endkapital" (adjust final capital)
 *
 * @param options - Simulation options containing inflation configuration
 * @param yearInflationRate - The inflation rate for the current year as decimal
 * @returns true if inflation should be applied to contributions, false otherwise
 */
function shouldApplyInflationAdjustment(options: SimulateOptions, yearInflationRate: number): boolean {
  const hasInflationConfig = Boolean(options.inflationAktivSparphase || options.variableInflationRates)
  const hasPositiveRate = yearInflationRate > 0
  const isSparplanMode = !options.inflationAnwendungSparphase || options.inflationAnwendungSparphase === 'sparplan'
  
  return hasInflationConfig && hasPositiveRate && isSparplanMode
}

/**
 * Calculates the adjusted contribution amount (Einzahlung) for a year.
 * Applies dynamic savings rate adjustments and inflation adjustment as configured.
 *
 * @param element - The savings plan element with contribution settings
 * @param year - The current year to calculate contribution for
 * @param options - Simulation options containing inflation and savings rate settings
 * @returns The final adjusted contribution amount for the year
 */
function getAdjustedEinzahlung(element: SparplanElement, year: number, options: SimulateOptions): number {
  // Start with base amount (may be dynamically adjusted)
  const baseAmount = getBaseSavingsAmount(element, year, options)
  
  // Apply inflation adjustment if enabled
  const yearInflationRate = getInflationRateForYear(year, options)
  if (shouldApplyInflationAdjustment(options, yearInflationRate)) {
    return getInflationAdjustedContribution(baseAmount, options.startYear, year, yearInflationRate)
  }

  return baseAmount
}

/**
 * Calculates the ending capital (before taxes) for a given year, accounting for partial year holdings.
 * For monthly simulations in the first year, calculates pro-rated growth based on the start month.
 *
 * @param startkapital - Starting capital at the beginning of the period
 * @param wachstumsrate - Annual growth rate as decimal (e.g., 0.05 for 5%)
 * @param element - The savings plan element being calculated
 * @param year - The year being simulated
 * @param simulationAnnual - Whether to use yearly or monthly calculation mode
 * @returns Object containing:
 *   - endkapitalVorSteuer: Capital value before taxes/costs at year end
 *   - anteilImJahr: Number of months the investment was active (1-12)
 */
function calculateEndkapital(
  startkapital: number,
  wachstumsrate: number,
  element: SparplanElement,
  year: number,
  simulationAnnual: SimulationAnnualType,
): { endkapitalVorSteuer: number; anteilImJahr: number } {
  const isFirstYear = new Date(element.start).getFullYear() === year

  if (simulationAnnual === 'monthly' && isFirstYear) {
    // Monthly calculation for first year: pro-rate based on start month
    // Convert annual growth rate to monthly: (1 + annual)^(1/12) - 1
    const wachstumsrateMonth = Math.pow(1 + wachstumsrate, 1 / 12) - 1
    const startMonth = new Date(element.start).getMonth()
    // Calculate how many months the investment was active (e.g., start in March = 10 months)
    const anteilImJahr = 12 - startMonth
    const endkapitalVorSteuer = startkapital * Math.pow(1 + wachstumsrateMonth, anteilImJahr)
    return { endkapitalVorSteuer, anteilImJahr }
  }

  // Annual calculation or non-first years: use full year growth
  return {
    endkapitalVorSteuer: startkapital * (1 + wachstumsrate),
    anteilImJahr: 12,
  }
}

/**
 * Calculates growth and associated costs for a savings plan element in a given year.
 * Combines capital growth calculation with TER and transaction cost calculations.
 *
 * @param element - The savings plan element to calculate for
 * @param year - The year being simulated
 * @param wachstumsrate - Annual growth rate as decimal
 * @param simulationAnnual - Calculation mode (yearly or monthly)
 * @param options - Simulation options including inflation settings
 * @returns Object containing startkapital, endkapitalAfterCosts, jahresgewinn, anteilImJahr, and costs breakdown
 */
function calculateGrowthAndCostsForElement(
  element: SparplanElement,
  year: number,
  wachstumsrate: number,
  simulationAnnual: SimulationAnnualType,
  options: SimulateOptions,
) {
  // Apply inflation adjustment to contributions if enabled and in Sparplan mode (default)
  const adjustedEinzahlung = getAdjustedEinzahlung(element, year, options)

  const startkapital =
    element.simulation?.[year - 1]?.endkapital ||
    adjustedEinzahlung + (element.type === 'einmalzahlung' ? element.gewinn : 0)

  const { endkapitalVorSteuer, anteilImJahr } = calculateEndkapital(
    startkapital,
    wachstumsrate,
    element,
    year,
    simulationAnnual,
  )

  const costs = calculateCosts(element, startkapital, endkapitalVorSteuer, year, anteilImJahr)
  const endkapitalAfterCosts = endkapitalVorSteuer - costs.totalCosts
  const jahresgewinn = endkapitalAfterCosts - startkapital

  return {
    startkapital,
    endkapitalAfterCosts,
    jahresgewinn,
    anteilImJahr,
    costs,
  }
}

/**
 * Strategy interface for different simulation paths
 */
interface YearlySimulationStrategy {
  calculateForYear(year: number, elements: SparplanElement[], wachstumsrate: number, options: SimulateOptions): void
}

/**
 * Process a single element for yearly tax calculation
 */
function processElementForTaxCalculation(
  element: SparplanElement,
  year: number,
  wachstumsrate: number,
  basiszins: number,
  options: SimulateOptions,
): YearlyCalculation | null {
  if (!shouldProcessElement(element, year)) return null

  const { simulationAnnual, steuerlast, teilfreistellungsquote = FINANCIAL_DEFAULTS.DEFAULT_TEILFREISTELLUNG } =
    options

  const { startkapital, endkapitalAfterCosts, jahresgewinn, anteilImJahr, costs } = calculateGrowthAndCostsForElement(
    element,
    year,
    wachstumsrate,
    simulationAnnual,
    options,
  )

  const vorabpauschaleDetails = calculateVorabpauschaleDetailed(
    startkapital,
    endkapitalAfterCosts,
    basiszins,
    anteilImJahr,
    steuerlast,
    teilfreistellungsquote,
  )

  const vorabpauschaleBetrag = vorabpauschaleDetails.vorabpauschaleAmount
  const { potentialTax, enhancedDetails } = calculateGuenstigerPruefung(
    vorabpauschaleDetails,
    vorabpauschaleBetrag,
    options,
    steuerlast,
    teilfreistellungsquote,
    year,
  )

  return {
    element,
    startkapital,
    endkapitalVorSteuer: endkapitalAfterCosts,
    jahresgewinn,
    vorabpauschaleBetrag,
    potentialTax,
    vorabpauschaleDetails: enhancedDetails,
    costs,
  }
}

/**
 * Strategy for simulations with tax calculations
 */
class TaxSimulationStrategy implements YearlySimulationStrategy {
  calculateForYear(year: number, elements: SparplanElement[], wachstumsrate: number, options: SimulateOptions): void {
    const { freibetragPerYear, steuerReduzierenEndkapital = true, basiszinsConfiguration } = options

    const basiszins = getBasiszinsForYear(year, basiszinsConfiguration)
    const yearlyCalculations: YearlyCalculation[] = []
    let totalPotentialTaxThisYear = 0

    // Pass 1: Calculate growth and potential tax for each element
    for (const element of elements) {
      const calculation = processElementForTaxCalculation(element, year, wachstumsrate, basiszins, options)

      if (calculation) {
        totalPotentialTaxThisYear += calculation.potentialTax
        yearlyCalculations.push(calculation)
      }
    }

    // Pass 2: Apply taxes
    applyTaxes(
      year,
      yearlyCalculations,
      totalPotentialTaxThisYear,
      freibetragPerYear,
      steuerReduzierenEndkapital,
      options,
    )
  }
}

/**
 * Strategy for simulations without tax calculations
 */
class NoTaxSimulationStrategy implements YearlySimulationStrategy {
  calculateForYear(year: number, elements: SparplanElement[], wachstumsrate: number, options: SimulateOptions): void {
    const { simulationAnnual } = options

    for (const element of elements) {
      if (!shouldProcessElement(element, year)) continue

      const { startkapital, endkapitalAfterCosts, costs } = calculateGrowthAndCostsForElement(
        element,
        year,
        wachstumsrate,
        simulationAnnual,
        options,
      )

      const vorabpauschaleAccumulated = element.simulation[year - 1]?.vorabpauschaleAccumulated || 0
      const yearInflationRate = getInflationRateForYear(year, options)

      let endkapital = endkapitalAfterCosts
      if (shouldApplyInflationReduction(yearInflationRate, options)) {
        endkapital = endkapital * (1 - yearInflationRate)
      }

      const actualZinsen = endkapital - startkapital

      let simulationResult: SimulationResultElement = {
        startkapital,
        endkapital,
        zinsen: actualZinsen,
        bezahlteSteuer: 0,
        genutzterFreibetrag: 0,
        vorabpauschale: 0,
        vorabpauschaleAccumulated,
        terCosts: costs.terCosts,
        transactionCosts: costs.transactionCosts,
        totalCosts: costs.totalCosts,
      }

      if (shouldAddInflationAdjustedValues(yearInflationRate, options)) {
        simulationResult = addInflationAdjustedValues(
          simulationResult,
          year,
          options.startYear,
          yearInflationRate * 100,
        )
      }

      element.simulation[year] = simulationResult
    }
  }
}

/**
 * Factory function to get the appropriate simulation strategy
 */
function getSimulationStrategy(steuerlast: number): YearlySimulationStrategy {
  return steuerlast > 0 ? new TaxSimulationStrategy() : new NoTaxSimulationStrategy()
}

export function calculateYearlySimulation(
  year: number,
  elements: SparplanElement[],
  wachstumsrate: number,
  options: SimulateOptions,
) {
  const strategy = getSimulationStrategy(options.steuerlast)
  strategy.calculateForYear(year, elements, wachstumsrate, options)
}
