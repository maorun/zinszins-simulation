/**
 * Deutsche Bundesbank API Service
 * Provides access to official German interest rates and economic data
 */

import type { BasiszinsData, BasiszinsConfiguration } from '../domain/types/basiszins'
import { OFFICIAL_BASISZINSEN, LATEST_OFFICIAL_BASISZINS_YEAR } from '../domain/basiszins-table'
import { logError, logWarning } from '../utils/logger'
export type { BasiszinsData, BasiszinsConfiguration } from '../domain/types/basiszins'

/**
 * Try to fetch data from a given API source with error handling
 */
async function tryFetchFromAPI(
  fetcher: () => Promise<BasiszinsData[]>,
  source: string,
): Promise<BasiszinsData[] | null> {
  try {
    const data = await fetcher()
    if (data.length > 0) {
      return data
    }
    return null
  } catch (error) {
    logWarning(`${source} not available: ${error instanceof Error ? error.message : String(error)}`, 'bundesbank-api')
    return null
  }
}

function getFallbackRates(fromYear: number, toYear: number): BasiszinsData[] {
  const fallbackRates: BasiszinsData[] = []

  for (let year = fromYear; year <= toYear; year++) {
    const rate = getHistoricalBasiszinsFallback(year)
    if (rate !== null) {
      fallbackRates.push({
        year,
        rate,
        source: 'fallback',
        lastUpdated: new Date().toISOString(),
      })
    }
  }

  return fallbackRates
}

export async function fetchBasiszinsFromBundesbank(startYear?: number, endYear?: number): Promise<BasiszinsData[]> {
  try {
    const currentYear = new Date().getFullYear()
    const fromYear = startYear || 2018
    const toYear = endYear || currentYear

    // Try to fetch from Deutsche Bundesbank SDMX API first
    const apiData = await tryFetchFromAPI(() => fetchFromBundesbankSDMX(fromYear, toYear), 'Deutsche Bundesbank API')
    if (apiData) return apiData

    // Fallback to local official BMF table
    return getFallbackRates(fromYear, toYear)
  } catch (error) {
    logError(
      'Failed to fetch Basiszins data from any source:',
      'bundesbank-api',
      error instanceof Error ? error : undefined,
    )
    throw new Error('Basiszins data could not be retrieved from any available source')
  }
}

/**
 * Fetches Basiszins data from Deutsche Bundesbank SDMX API
 * Uses the official Time Series Database (TSDB) web service
 */
async function fetchFromBundesbankSDMX(fromYear: number, toYear: number): Promise<BasiszinsData[]> {
  // Bundesbank SDMX API base URL
  const baseUrl = 'https://api.bundesbank.de/bbk/sdmx/v1/data'

  // BBK01.SU0500: Bundesbank money market rate as proxy; falls back to official BMF table if unavailable
  const seriesKey = 'BBK01.SU0500'

  // Build the SDMX query with annual data
  const startPeriod = fromYear.toString()
  const endPeriod = toYear.toString()

  const url = `${baseUrl}/${seriesKey}?startPeriod=${startPeriod}&endPeriod=${endPeriod}&format=csvdata`

  const response = await fetch(url, {
    headers: {
      Accept: 'text/csv',
      'User-Agent': 'Zinszins-Simulation/1.0 (contacts: GitHub @maorun)',
    },
    // Add timeout to prevent hanging (only if AbortSignal.timeout is available)
    ...(typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? { signal: AbortSignal.timeout(10000) } : {}),
  })

  if (!response.ok) {
    throw new Error(`Bundesbank API returned ${response.status}: ${response.statusText}`)
  }

  const csvData = await response.text()

  if (!csvData || csvData.length < 50) {
    throw new Error('Bundesbank API returned empty or invalid data')
  }

  return parseSDMXCSVData(csvData, 'api')
}

/**
 * Parses CSV data from SDMX APIs (Bundesbank, ECB)
 */
function findColumnIndices(headerLine: string): { timeIndex: number; valueIndex: number } {
  const timeHeaders = ['time_period', 'ref_date', 'date', 'period']
  const valueHeaders = ['obs_value', 'value', 'rate', 'obs_val']

  const headers = headerLine.split(',').map(h => h.trim().replace(/['"]/g, ''))
  let timeIndex = -1
  let valueIndex = -1

  for (let i = 0; i < headers.length; i++) {
    const header = headers[i].toLowerCase()
    if (timeHeaders.some(th => header.includes(th))) timeIndex = i
    if (valueHeaders.some(vh => header.includes(vh))) valueIndex = i
  }

  // Try default positions if not found
  if (timeIndex === -1 || valueIndex === -1) {
    logWarning(`Could not identify time and value columns in CSV: ${headerLine}`, 'bundesbank-api')
    return { timeIndex: 0, valueIndex: 1 }
  }

  return { timeIndex, valueIndex }
}

function extractYearFromDateString(datePart: string): number | null {
  if (datePart.includes('-')) {
    return parseInt(datePart.split('-')[0])
  }
  if (datePart.length === 4 && !isNaN(parseInt(datePart))) {
    return parseInt(datePart)
  }
  return null
}

function isValidDataPoint(year: number, rate: number): boolean {
  return !isNaN(year) && !isNaN(rate) && year >= 1900 && year <= 2100
}

/**
 * Validate and parse a CSV row
 */
interface ParsedRowData {
  year: number
  rate: number
  isValid: boolean
}

function parseCSVRow(line: string, timeIndex: number, valueIndex: number): ParsedRowData | null {
  const trimmedLine = line.trim()
  if (!trimmedLine) return null

  const columns = trimmedLine.split(',').map(col => col.trim().replace(/['"]/g, ''))
  if (columns.length <= Math.max(timeIndex, valueIndex)) return null

  const datePart = columns[timeIndex]
  const valuePart = columns[valueIndex]

  if (!datePart || !valuePart) return null

  // Extract year from various date formats
  const year = extractYearFromDateString(datePart)
  if (year === null) return null

  const rate = parseFloat(valuePart) / 100 // Convert percentage to decimal

  if (!isValidDataPoint(year, rate)) return null

  return {
    year,
    rate: Math.max(0, Math.min(0.15, rate)), // Clamp to reasonable bounds
    isValid: true,
  }
}

/**
 * Check if year already exists in results
 */
function yearExists(results: BasiszinsData[], year: number): boolean {
  return results.some(r => r.year === year)
}

function parseSDMXCSVData(csvData: string, source: 'api' | 'manual' | 'fallback'): BasiszinsData[] {
  const lines = csvData.split('\n')
  const results: BasiszinsData[] = []

  if (lines.length < 2) {
    throw new Error('CSV data appears to be empty or invalid')
  }

  // Find header to understand column structure
  const { timeIndex, valueIndex } = findColumnIndices(lines[0].toLowerCase())

  // Parse data rows
  for (let i = 1; i < lines.length; i++) {
    const parsed = parseCSVRow(lines[i], timeIndex, valueIndex)
    if (!parsed) continue

    // Only include if we don't already have this year
    if (!yearExists(results, parsed.year)) {
      results.push({
        year: parsed.year,
        rate: parsed.rate,
        source,
        lastUpdated: new Date().toISOString(),
      })
    }
  }

  if (results.length === 0) {
    throw new Error('No valid data points found in API response')
  }

  return results.sort((a, b) => a.year - b.year)
}

/**
 * Official Basiszins rates as fallback when the API is not available.
 * The values come from the single table in `basiszins-table.ts`.
 */
function getHistoricalBasiszinsFallback(year: number): number | null {
  return OFFICIAL_BASISZINSEN[year] ?? null
}

/**
 * Adds a user-friendly interface for manual API refresh
 * This function is called when user clicks "Von Bundesbank aktualisieren"
 */
export async function refreshBasiszinsFromAPI(config: BasiszinsConfiguration): Promise<BasiszinsConfiguration> {
  const currentYear = new Date().getFullYear()

  try {
    // Get the range of years we have data for
    const existingYears = Object.keys(config).map(Number)

    // Always include historical data from 2018, but extend based on existing config
    const fromYear = 2018 // Always start from 2018 to get historical data
    const toYear = Math.max(currentYear + 5, existingYears.length > 0 ? Math.max(...existingYears) : currentYear)

    // Fetch fresh data from APIs
    const freshData = await fetchBasiszinsFromBundesbank(fromYear, toYear)

    // Merge with existing configuration, preserving manual entries for future years
    const updatedConfig: BasiszinsConfiguration = { ...config }

    freshData.forEach((item: BasiszinsData) => {
      // Only update if:
      // 1. It's historical data (reliable)
      // 2. It's from an API source
      // 3. We don't have manual data for this year, or it's historical
      const existingEntry = updatedConfig[item.year]
      // Fallback data must never replace a value that the user entered by hand
      if (existingEntry?.source === 'manual' && item.source === 'fallback') {
        return
      }
      const shouldUpdate =
        item.year <= currentYear || // Historical or current year
        !existingEntry || // No existing data
        existingEntry.source !== 'manual' || // Not manually entered
        item.source === 'api' // High-quality API data

      if (shouldUpdate) {
        updatedConfig[item.year] = item
      }
    })

    return updatedConfig
  } catch (error) {
    logError('Failed to refresh Basiszins data:', 'bundesbank-api', error instanceof Error ? error : undefined)
    throw new Error('Aktualisierung der Basiszins-Daten fehlgeschlagen. Bitte versuchen Sie es später erneut.')
  }
}

/**
 * Validates that a manual Basiszins entry is reasonable
 */
export function validateBasiszinsRate(rate: number): boolean {
  // Reasonable bounds: between -2% and 10%
  return rate >= -0.02 && rate <= 0.1
}

/**
 * Formats Basiszins rate for display
 */
export function formatBasiszinsRate(rate: number): string {
  return `${(rate * 100).toFixed(2)}%`
}

/**
 * Estimates future Basiszins based on recent trends
 * This is used as a default for manual entry suggestions
 */
export function estimateFutureBasiszins(historicalRates: BasiszinsConfiguration): number {
  const years = Object.keys(historicalRates)
    .map(Number)
    .sort((a, b) => b - a)

  if (years.length === 0) {
    return OFFICIAL_BASISZINSEN[LATEST_OFFICIAL_BASISZINS_YEAR] // Default to latest official rate
  }

  // Use the most recent rate as estimate
  const mostRecentYear = years[0]
  return historicalRates[mostRecentYear].rate
}
