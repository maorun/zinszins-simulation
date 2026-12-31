import { performGuenstigerPruefung } from '@domain/steuer'
import { calculateRealValue } from '@domain/inflation-adjustment'
import {
  type LossAccountState,
  type LossOffsetResult,
  calculateLossOffset,
  createInitialLossAccountState,
  createDefaultRealizedLosses,
} from '@domain/loss-offset-accounts'
import type { VorabpauschaleDetails, SimulationResultElement } from '@domain/types/simulation'
import { DEFAULT_TAX_RATES, FREIBETRAG_CONSTANTS } from '@domain/tax-constants'
import type { SparplanElement } from '@domain/types/sparplan'
import type { SimulateOptions } from './simulate'

/**
 * Default financial constants used throughout the simulation.
 * These values represent typical German investment fund characteristics.
 */
export const FINANCIAL_DEFAULTS = {
  /**
   * Default annual return rate (5%)
   * Used as fallback when no specific return configuration is provided
   */
  DEFAULT_RETURN_RATE: 0.05,

  /**
   * Default partial tax exemption rate for equity funds (30%)
   * German: Teilfreistellungsquote für Aktienfonds
   */
  DEFAULT_TEILFREISTELLUNG: 0.3,

  /**
   * Default capital gains tax rate including solidarity surcharge (26.375%)
   * German: Abgeltungssteuer mit Solidaritätszuschlag
   * Calculation: 25% * 1.055 = 26.375%
   */
  DEFAULT_KAPITALERTRAGSTEUER: DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER,

  /**
   * Default ratio of capital gains from stock investments (70%)
   * Typical for equity funds - used for tax calculations
   * German: Anteil der Kursgewinne aus Aktien
   */
  DEFAULT_STOCK_GAINS_RATIO: 0.7,
} as const

export type YearlyCalculation = {
  element: SparplanElement
  startkapital: number
  endkapitalVorSteuer: number
  jahresgewinn: number
  vorabpauschaleBetrag: number
  potentialTax: number
  vorabpauschaleDetails: VorabpauschaleDetails
  costs: { terCosts: number; transactionCosts: number; totalCosts: number }
}

export const freibetrag: {
  [year: number]: number
} = {
  2023: FREIBETRAG_CONSTANTS.INDIVIDUAL,
}

export function getInflationRateForYear(year: number, options: SimulateOptions): number {
  // Use variable inflation rates if provided
  if (options.variableInflationRates && options.variableInflationRates[year] !== undefined) {
    return options.variableInflationRates[year]
  }

  // Fall back to fixed inflation rate
  if (options.inflationAktivSparphase && options.inflationsrateSparphase) {
    return options.inflationsrateSparphase / 100
  }

  return 0
}

/**
 * Applies a fixed return rate to all years in the simulation period.
 *
 * @param years - Array of years to apply the fixed rate to
 * @param fixedRate - The fixed return rate to apply (as decimal, e.g., 0.05 for 5%)
 * @returns A record mapping each year to the fixed rate

 */
export function shouldProcessElement(element: SparplanElement, year: number): boolean {
  return new Date(element.start).getFullYear() <= year
}

/**
 * Calculate and enhance Günstigerprüfung details if enabled
 */
export function calculateGuenstigerPruefung(
  vorabpauschaleDetails: VorabpauschaleDetails,
  vorabpauschaleBetrag: number,
  options: SimulateOptions,
  steuerlast: number,
  teilfreistellungsquote: number,
  year: number,
): { potentialTax: number; enhancedDetails: VorabpauschaleDetails } {
  let potentialTax = vorabpauschaleDetails.steuerVorFreibetrag
  let guenstigerPruefungResult = null

  if (options.guenstigerPruefungAktiv) {
    // When Günstigerprüfung is active, always use progressive tax
    const USE_PROGRESSIVE_TAX = true

    guenstigerPruefungResult = performGuenstigerPruefung(
      vorabpauschaleBetrag,
      steuerlast,
      undefined, // personalTaxRate not needed when using progressive tax
      teilfreistellungsquote,
      {
        grundfreibetrag: 0,
        alreadyUsedGrundfreibetrag: 0,
        kirchensteuerAktiv: options.kirchensteuerAktiv ?? false,
        kirchensteuersatz: options.kirchensteuersatz ?? 9,
        useProgressiveTax: USE_PROGRESSIVE_TAX,
        year,
      },
    )

    // Use the more favorable tax amount
    if (guenstigerPruefungResult.isFavorable === 'personal') {
      potentialTax = guenstigerPruefungResult.personalTaxAmount
    } else {
      potentialTax = guenstigerPruefungResult.abgeltungssteuerAmount
    }
  }

  const enhancedDetails = {
    ...vorabpauschaleDetails,
    guenstigerPruefungResult: guenstigerPruefungResult
      ? {
          abgeltungssteuerAmount: guenstigerPruefungResult.abgeltungssteuerAmount,
          personalTaxAmount: guenstigerPruefungResult.personalTaxAmount,
          usedTaxRate: guenstigerPruefungResult.usedTaxRate,
          isFavorable: guenstigerPruefungResult.isFavorable,
          explanation: guenstigerPruefungResult.explanation,
        }
      : undefined,
  }

  return { potentialTax, enhancedDetails }
}

/**
 * Calculate proportional tax distribution for an element
 */
function calculateProportionalTax(
  elementPotentialTax: number,
  totalPotentialTax: number,
  totalTaxPaid: number,
): number {
  if (totalPotentialTax === 0) return 0
  return (elementPotentialTax / totalPotentialTax) * totalTaxPaid
}

/**
 * Calculate proportional Freibetrag usage for an element
 */
function calculateProportionalFreibetrag(
  elementPotentialTax: number,
  totalPotentialTax: number,
  totalFreibetragUsed: number,
): number {
  if (totalPotentialTax === 0) return 0
  return (elementPotentialTax / totalPotentialTax) * totalFreibetragUsed
}

/**
 * Check if inflation should be applied in "gesamtmenge" mode
 */
export function shouldApplyInflationReduction(yearInflationRate: number, options?: SimulateOptions): boolean {
  if (!options) return false
  return (
    !!(options.inflationAktivSparphase || options.variableInflationRates) &&
    yearInflationRate > 0 &&
    options.inflationAnwendungSparphase === 'gesamtmenge'
  )
}

/**
 * Check if inflation-adjusted values should be added to result
 */
export function shouldAddInflationAdjustedValues(yearInflationRate: number, options?: SimulateOptions): boolean {
  if (!options) return false
  return !!(options.inflationAktivSparphase || options.variableInflationRates) && yearInflationRate > 0
}

/**
 * Calculates the real purchasing power of capital values by adjusting for inflation.
 */
export function addInflationAdjustedValues(
  result: SimulationResultElement,
  year: number,
  baseYear: number,
  inflationRate: number,
): SimulationResultElement {
  if (inflationRate <= 0) {
    return result
  }

  const yearsFromBase = year - baseYear
  return {
    ...result,
    startkapitalReal: calculateRealValue(result.startkapital, inflationRate / 100, yearsFromBase),
    zinsenReal: calculateRealValue(result.zinsen, inflationRate / 100, yearsFromBase),
    endkapitalReal: calculateRealValue(result.endkapital, inflationRate / 100, yearsFromBase),
  }
}

/**
 * Apply inflation reduction to capital in "gesamtmenge" mode
 */
function applyInflationReduction(endkapital: number, year: number, options?: SimulateOptions): number {
  if (!options) return endkapital

  const yearInflationRate = getInflationRateForYear(year, options)
  if (shouldApplyInflationReduction(yearInflationRate, options)) {
    return endkapital * (1 - yearInflationRate)
  }
  return endkapital
}

/**
 * Create simulation result element with all calculated values
 */
function createSimulationResult(
  calc: YearlyCalculation,
  endkapital: number,
  taxForElement: number,
  genutzterFreibetragForElement: number,
  year: number,
  options?: SimulateOptions,
  lossOffsetResult?: LossOffsetResult,
  lossAccountState?: LossAccountState,
): SimulationResultElement {
  const actualZinsen = endkapital - calc.startkapital
  const vorabpauschaleAccumulated =
    (calc.element.simulation[year - 1]?.vorabpauschaleAccumulated || 0) + calc.vorabpauschaleBetrag

  let simulationResult: SimulationResultElement = {
    startkapital: calc.startkapital,
    endkapital,
    zinsen: actualZinsen,
    bezahlteSteuer: taxForElement,
    genutzterFreibetrag: genutzterFreibetragForElement,
    vorabpauschale: calc.vorabpauschaleBetrag,
    vorabpauschaleAccumulated,
    vorabpauschaleDetails: calc.vorabpauschaleDetails,
    terCosts: calc.costs.terCosts,
    transactionCosts: calc.costs.transactionCosts,
    totalCosts: calc.costs.totalCosts,
    lossOffsetDetails: lossOffsetResult,
    lossAccountState,
  }

  // Add inflation-adjusted values if inflation is active
  if (options?.inflationAktivSparphase && options?.inflationsrateSparphase) {
    simulationResult = addInflationAdjustedValues(
      simulationResult,
      year,
      options.startYear,
      options.inflationsrateSparphase,
    )
  }

  return simulationResult
}

/**
 * Get the loss account state from the previous year
 */
function getPreviousLossState(
  year: number,
  yearlyCalculations: YearlyCalculation[],
  options: SimulateOptions,
): LossAccountState {
  const previousYear = year - 1

  if (yearlyCalculations.length > 0 && yearlyCalculations[0].element.simulation[previousYear]?.lossAccountState) {
    return yearlyCalculations[0].element.simulation[previousYear]!.lossAccountState!
  }

  if (previousYear < options.startYear && options.initialLossAccountState) {
    return options.initialLossAccountState
  }

  return createInitialLossAccountState(previousYear)
}

/**
 * Calculate total capital gains and Vorabpauschale from all elements
 */
function calculateTotalGainsAndVorabpauschale(yearlyCalculations: YearlyCalculation[]): {
  totalCapitalGains: number
  totalVorabpauschale: number
} {
  let totalCapitalGains = 0
  let totalVorabpauschale = 0

  for (const calc of yearlyCalculations) {
    totalCapitalGains += calc.jahresgewinn
    totalVorabpauschale += calc.vorabpauschaleBetrag
  }

  return { totalCapitalGains, totalVorabpauschale }
}

/**
 * Calculate loss offset for the entire portfolio for a given year
 * This function applies German loss offset rules at the portfolio level
 */
function calculatePortfolioLossOffset(
  year: number,
  yearlyCalculations: YearlyCalculation[],
  options: SimulateOptions,
): { lossOffsetResult: LossOffsetResult; adjustedTaxableIncome: number } | null {
  // Return null if loss offset is not enabled
  if (!options.lossOffsetEnabled) {
    return null
  }

  // Get previous year's loss account state
  const previousLossState = getPreviousLossState(year, yearlyCalculations, options)

  // Get realized losses for this year
  const realizedLosses = options.realizedLossesByYear?.[year] || createDefaultRealizedLosses(year)

  // Calculate total capital gains and Vorabpauschale
  const { totalCapitalGains, totalVorabpauschale } = calculateTotalGainsAndVorabpauschale(yearlyCalculations)

  // Split capital gains into stock gains and other gains
  // Use stockGainsRatio to determine what portion of gains are from stocks
  const stockGainsRatio = options.stockGainsRatio ?? FINANCIAL_DEFAULTS.DEFAULT_STOCK_GAINS_RATIO // Default: 70% stock gains (typical for equity funds)
  const stockGains = totalCapitalGains * stockGainsRatio
  const otherGains = totalCapitalGains * (1 - stockGainsRatio)

  // Calculate effective tax rate (Kapitalertragsteuer × (1 - Teilfreistellung))
  const teilfreistellungsquote = options.teilfreistellungsquote ?? FINANCIAL_DEFAULTS.DEFAULT_TEILFREISTELLUNG
  const effectiveTaxRate = options.steuerlast * (1 - teilfreistellungsquote)

  // Calculate loss offset
  const lossOffsetResult = calculateLossOffset(
    previousLossState,
    realizedLosses,
    stockGains,
    otherGains,
    totalVorabpauschale,
    effectiveTaxRate,
    year,
  )

  return {
    lossOffsetResult,
    adjustedTaxableIncome: lossOffsetResult.taxableIncomeAfterOffset,
  }
}

/**
 * Calculate adjusted total tax after applying loss offset
 */
function calculateAdjustedTotalTax(
  totalPotentialTaxThisYear: number,
  lossOffsetData: { lossOffsetResult: LossOffsetResult; adjustedTaxableIncome: number } | null,
  options?: SimulateOptions,
): number {
  if (!lossOffsetData || !lossOffsetData.lossOffsetResult) {
    return totalPotentialTaxThisYear
  }

  // Recalculate tax based on adjusted taxable income after loss offset
  const teilfreistellungsquote = options?.teilfreistellungsquote ?? FINANCIAL_DEFAULTS.DEFAULT_TEILFREISTELLUNG
  const effectiveTaxRate =
    (options?.steuerlast ?? FINANCIAL_DEFAULTS.DEFAULT_KAPITALERTRAGSTEUER) * (1 - teilfreistellungsquote)
  return lossOffsetData.adjustedTaxableIncome * effectiveTaxRate
}

export function applyTaxes(
  year: number,
  yearlyCalculations: YearlyCalculation[],
  totalPotentialTaxThisYear: number,
  freibetragPerYear?: { [year: number]: number },
  steuerReduzierenEndkapital = true,
  _options?: SimulateOptions,
) {
  const getFreibetragForYear = (year: number): number => {
    if (freibetragPerYear && freibetragPerYear[year] !== undefined) {
      return freibetragPerYear[year]
    }
    return freibetrag[2023] || FREIBETRAG_CONSTANTS.INDIVIDUAL
  }

  // Calculate loss offset if enabled
  const lossOffsetData = _options ? calculatePortfolioLossOffset(year, yearlyCalculations, _options) : null

  // Adjust taxable income based on loss offset
  const adjustedTotalTax = calculateAdjustedTotalTax(totalPotentialTaxThisYear, lossOffsetData, _options)

  const freibetragInYear = getFreibetragForYear(year)
  const totalTaxPaid = Math.max(0, adjustedTotalTax - freibetragInYear)
  const genutzterFreibetragTotal = Math.min(adjustedTotalTax, freibetragInYear)

  for (const calc of yearlyCalculations) {
    // Calculate proportional tax and Freibetrag based on adjusted total
    const taxForElement = calculateProportionalTax(calc.potentialTax, totalPotentialTaxThisYear, totalTaxPaid)
    const genutzterFreibetragForElement = calculateProportionalFreibetrag(
      calc.potentialTax,
      totalPotentialTaxThisYear,
      genutzterFreibetragTotal,
    )

    let endkapital = steuerReduzierenEndkapital ? calc.endkapitalVorSteuer - taxForElement : calc.endkapitalVorSteuer

    // Apply inflation reduction to total capital in "gesamtmenge" mode
    endkapital = applyInflationReduction(endkapital, year, _options)

    const simulationResult = createSimulationResult(
      calc,
      endkapital,
      taxForElement,
      genutzterFreibetragForElement,
      year,
      _options,
      lossOffsetData?.lossOffsetResult,
      lossOffsetData?.lossOffsetResult.remainingLosses,
    )

    calc.element.simulation[year] = simulationResult
  }
}

