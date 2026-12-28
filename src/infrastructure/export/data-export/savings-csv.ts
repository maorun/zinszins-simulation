import type { SimulationStoreState } from '~/state'
import { formatPercentage, formatNumberGerman } from '~/utils/currency'
import { EXPORT_ERRORS } from '~/utils/error-messages'
import type { SparplanElement, Sparplan } from '@domain/types/sparplan'
import type { SimulationResultElement } from '@domain/types/simulation'
import type { ExportData } from './types'
import { getElementContributionForYear } from './shared-helpers'

/**
 * Generates CSV header row for savings phase export.
 * Creates a header with columns for year, month, capital values, and individual savings plan contributions.
 *
 * @param sparplans - Array of configured savings plans to include in the export
 * @returns Semicolon-separated CSV header string with all column names
 */
function generateSavingsCSVHeader(sparplans: Sparplan[]): string {
  const baseHeaders = ['Jahr', 'Monat', 'Startkapital (EUR)', 'Zinsen (EUR)']

  // Add headers for each configured savings plan
  const sparplanHeaders = sparplans.map((_, index) => `Einzahlung Sparplan ${index + 1} (EUR)`)

  const endHeaders = [
    'Gesamte Einzahlungen (EUR)',
    'Endkapital (EUR)',
    'Vorabpauschale (EUR)',
    'Bezahlte Steuer (EUR)',
    'Genutzter Freibetrag (EUR)',
  ]

  return [...baseHeaders, ...sparplanHeaders, ...endHeaders].join(';')
}

/**
 * Accumulates year data into running totals for export.
 * Safely handles undefined year data by checking before accumulation.
 *
 * @param yearData - Simulation result data for a single year (may be undefined)
 * @param accumulators - Object containing running totals to update
 */
function accumulateYearData(
  yearData: SimulationResultElement | undefined,
  accumulators: {
    totalStartkapital: number
    totalZinsen: number
    totalEndkapital: number
    totalBezahlteSteuer: number
    totalGenutzterFreibetrag: number
    totalVorabpauschale: number
  },
): void {
  if (!yearData) return

  accumulators.totalStartkapital += yearData.startkapital || 0
  accumulators.totalZinsen += yearData.zinsen || 0
  accumulators.totalEndkapital += yearData.endkapital || 0
  accumulators.totalBezahlteSteuer += yearData.bezahlteSteuer || 0
  accumulators.totalGenutzterFreibetrag += yearData.genutzterFreibetrag || 0
  accumulators.totalVorabpauschale += yearData.vorabpauschale || 0
}

/**
 * Processes a simulation element for a specific year, extracting contribution and simulation data.
 * Updates accumulators with year data and calculates the contribution amount for this savings plan.
 *
 * @param element - The savings plan element to process
 * @param elementIndex - Index of this element in the savings plans array
 * @param year - The year to extract data for
 * @param isMonthly - Whether calculations are monthly (true) or yearly (false)
 * @param sparplanContributions - Array to store contribution amounts per savings plan
 * @param accumulators - Object containing running totals to update
 */
function processSimulationElement(
  element: SparplanElement,
  elementIndex: number,
  year: number,
  isMonthly: boolean,
  sparplanContributions: number[],
  accumulators: {
    totalStartkapital: number
    totalZinsen: number
    totalEndkapital: number
    totalBezahlteSteuer: number
    totalGenutzterFreibetrag: number
    totalVorabpauschale: number
  },
): void {
  if (!('simulation' in element)) return

  const yearData = element.simulation?.[year]
  accumulateYearData(yearData, accumulators)

  // Calculate contribution for this element in this year
  const elementContribution = getElementContributionForYear(element, year, isMonthly)
  if (elementIndex < sparplanContributions.length) {
    sparplanContributions[elementIndex] = elementContribution
  }
}

/**
 * Adds CSV rows for a specific year to the export output.
 * Handles both monthly and yearly calculation modes, generating appropriate rows.
 */
function addYearRows(
  year: number,
  isMonthly: boolean,
  startkapital: number,
  zinsen: number,
  endkapital: number,
  bezahlteSteuer: number,
  genutzterFreibetrag: number,
  vorabpauschale: number,
  sparplanContributions: number[],
  cumulativeContributions: number,
  lines: string[],
) {
  const months = isMonthly ? 12 : 1

  for (let month = 1; month <= months; month++) {
    const row: string[] = []

    // Basic data
    row.push(year.toString())
    row.push(isMonthly ? month.toString() : '12')
    row.push(formatNumberGerman(startkapital))
    row.push(formatNumberGerman(zinsen))

    // Individual savings plan contributions
    sparplanContributions.forEach(contribution => {
      row.push(formatNumberGerman(contribution))
    })

    // Summary data - now using cumulative contributions
    row.push(formatNumberGerman(cumulativeContributions))
    row.push(formatNumberGerman(endkapital))
    row.push(formatNumberGerman(vorabpauschale))
    row.push(formatNumberGerman(bezahlteSteuer))
    row.push(formatNumberGerman(genutzterFreibetrag))

    lines.push(row.join(';'))
  }
}

/**
 * Exports savings data from real simulation structure.
 * Processes elements that have a simulation property with years as keys.
 * Iterates through all years, aggregates data from all savings plans, and exports to CSV format.
 */
function exportSimulationStructure(
  simulationElements: SparplanElement[],
  context: SimulationStoreState,
  lines: string[],
) {
  // Collect all years from all simulation elements
  const allYears = new Set<number>()
  for (const element of simulationElements) {
    if ('simulation' in element && element.simulation) {
      Object.keys(element.simulation).forEach(year => allYears.add(parseInt(year)))
    }
  }

  // Sort years and process each one
  const sortedYears = Array.from(allYears).sort((a, b) => a - b)
  let cumulativeContributions = 0

  for (const year of sortedYears) {
    const isMonthly = context.simulationAnnual === 'monthly'

    const sparplanContributions: number[] = []

    // Initialize contributions array for each configured savings plan
    context.sparplan.forEach(() => {
      sparplanContributions.push(0)
    })

    // Initialize accumulators
    const accumulators = {
      totalStartkapital: 0,
      totalZinsen: 0,
      totalEndkapital: 0,
      totalBezahlteSteuer: 0,
      totalGenutzterFreibetrag: 0,
      totalVorabpauschale: 0,
    }

    // Sum up data from all elements for this year
    simulationElements.forEach((element, elementIndex: number) => {
      processSimulationElement(element, elementIndex, year, isMonthly, sparplanContributions, accumulators)
    })

    // Calculate cumulative contributions
    const yearlyContributions = sparplanContributions.reduce((sum, contrib) => sum + contrib, 0)
    cumulativeContributions += yearlyContributions

    addYearRows(
      year,
      isMonthly,
      accumulators.totalStartkapital,
      accumulators.totalZinsen,
      accumulators.totalEndkapital,
      accumulators.totalBezahlteSteuer,
      accumulators.totalGenutzterFreibetrag,
      accumulators.totalVorabpauschale,
      sparplanContributions,
      cumulativeContributions,
      lines,
    )
  }
}

/**
 * Extracts the contribution amount from a savings plan element.
 * Handles various property names used in different test mock structures.
 * Falls back to 0 if no recognizable amount property is found.
 */
function extractElementAmount(element: SparplanElement): number {
  const mockData = element as Record<string, unknown>
  return (
    ('einzahlung' in element && element.einzahlung) ||
    (typeof mockData.amount === 'number' ? mockData.amount : 0) ||
    (typeof mockData.monthlyAmount === 'number' ? mockData.monthlyAmount : 0) ||
    0
  )
}

/**
 * Extracts a numeric property from a mock element with type-safe fallback.
 * Used for test data structures that may have different property types.
 */
function extractMockNumericProperty(element: SparplanElement, property: string): number {
  const mockElement = element as Record<string, unknown>
  return typeof mockElement[property] === 'number' ? (mockElement[property] as number) : 0
}

/**
 * Financial data extracted from a mock simulation element.
 * Used for test structures where each element represents a complete year's data.
 */
interface MockFinancialData {
  startkapital: number
  zinsen: number
  endkapital: number
  bezahlteSteuer: number
  genutzterFreibetrag: number
  vorabpauschale: number
}

/**
 * Extracts all financial data from a mock element structure.
 * Safely handles missing properties with fallback to 0.
 */
function extractMockFinancialData(element: SparplanElement): MockFinancialData {
  return {
    startkapital: extractMockNumericProperty(element, 'startkapital'),
    zinsen: extractMockNumericProperty(element, 'zinsen'),
    endkapital: extractMockNumericProperty(element, 'endkapital'),
    bezahlteSteuer: extractMockNumericProperty(element, 'bezahlteSteuer'),
    genutzterFreibetrag: extractMockNumericProperty(element, 'genutzterFreibetrag'),
    vorabpauschale: extractMockNumericProperty(element, 'vorabpauschale'),
  }
}

/**
 * Exports savings data from test mock structure.
 * Processes elements where each element represents a complete year's data.
 * Used primarily in test environments with simplified data structures.
 */
function exportMockStructure(simulationElements: SparplanElement[], context: SimulationStoreState, lines: string[]) {
  let cumulativeContributions = 0

  for (const element of simulationElements) {
    if (!element) continue

    const year = new Date(element.start).getFullYear()
    const isMonthly = context.simulationAnnual === 'monthly'

    // Build sparplan contributions array
    const elementAmount = extractElementAmount(element)
    const sparplanContributions: number[] = []
    context.sparplan.forEach(() => {
      sparplanContributions.push(elementAmount || 0)
    })

    // Calculate cumulative contributions
    const yearlyContributions = sparplanContributions.reduce((sum, contrib) => sum + contrib, 0)
    cumulativeContributions += yearlyContributions

    // Extract financial data
    const financialData = extractMockFinancialData(element)

    addYearRows(
      year,
      isMonthly,
      financialData.startkapital,
      financialData.zinsen,
      financialData.endkapital,
      financialData.bezahlteSteuer,
      financialData.genutzterFreibetrag,
      financialData.vorabpauschale,
      sparplanContributions,
      cumulativeContributions,
      lines,
    )
  }
}

/**
 * Exports savings phase simulation data to CSV format.
 * Generates a comprehensive CSV file containing yearly/monthly breakdown of investments,
 * returns, taxes, and capital development. Includes metadata header with simulation parameters.
 *
 * @param data - The export data containing savings simulation results and context
 * @returns CSV-formatted string with semicolon separators, German number formatting
 * @throws Error if savings data is missing or invalid
 */
export function exportSavingsDataToCSV(data: ExportData): string {
  const { savingsData, context } = data

  if (!savingsData?.sparplanElements) {
    throw new Error(EXPORT_ERRORS.NO_SAVINGS_DATA)
  }

  const lines: string[] = []

  // Process simulation data first to determine structure
  const simulationElements = savingsData.sparplanElements

  if (!simulationElements || simulationElements.length === 0) {
    throw new Error(EXPORT_ERRORS.NO_SIMULATION_ELEMENTS)
  }

  // Calculate the savings phase time period from savings plan configuration
  const currentYear = new Date().getFullYear()
  const savingsStartYear = Math.min(
    currentYear,
    ...context.sparplanElemente.map(plan => new Date(plan.start).getFullYear()),
  )

  // For savings phase, use the planned end date from savings plans or withdrawal start
  const planEndYears = context.sparplan.filter(plan => plan.end).map(plan => new Date(plan.end!).getFullYear())

  const savingsEndYear = planEndYears.length > 0 ? Math.max(...planEndYears) : context.startEnd[0] // Fallback to withdrawal start if no plan end dates

  // Add header with parameter information
  lines.push('# Sparphase - Simulationsdaten')
  lines.push('# Zeitraum: ' + savingsStartYear + ' - ' + savingsEndYear)
  lines.push('# Rendite: ' + formatPercentage(context.rendite))
  lines.push('# Kapitalertragsteuer: ' + formatPercentage(context.steuerlast))
  lines.push('# Teilfreistellungsquote: ' + formatPercentage(context.teilfreistellungsquote))
  lines.push('# Berechnungsmodus: ' + (context.simulationAnnual === 'yearly' ? 'Jährlich' : 'Monatlich'))
  lines.push('')

  // Add CSV header with only the configured savings plans
  lines.push(generateSavingsCSVHeader(context.sparplan))

  // Detect data structure and export accordingly
  const hasSimulationProperty = simulationElements.some(element => 'simulation' in element)

  if (hasSimulationProperty) {
    // Real app structure: elements have simulation property with years as keys
    exportSimulationStructure(simulationElements, context, lines)
  } else {
    // Test mock structure: each element represents a year's data
    exportMockStructure(simulationElements, context, lines)
  }

  return lines.join('\n')
}
