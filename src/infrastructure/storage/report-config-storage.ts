/**
 * Utility functions for persisting report configuration in browser's localStorage
 */

import { DEFAULT_REPORT_CONFIG, type ReportConfiguration } from '~/types/automated-report'
import { getStorageItem, setStorageItem, removeStorageItem } from './storage-helpers'
import { logError } from '~/utils/logger'

const REPORT_CONFIG_STORAGE_KEY = 'zinszins-report-config'

/**
 * Saves report configuration to localStorage
 * @param config - Report configuration to save
 * @returns true if successful, false otherwise
 */
export function saveReportConfig(config: ReportConfiguration): boolean {
  try {
    const serialized = JSON.stringify(config)
    setStorageItem(REPORT_CONFIG_STORAGE_KEY, serialized)
    return true
  } catch (error) {
    logError('Failed to save report configuration:', 'report-config-storage', error instanceof Error ? error : undefined)
    return false
  }
}

/**
 * Loads report configuration from localStorage
 * @returns Saved configuration or default if none exists
 */
export function loadReportConfig(): ReportConfiguration {
  try {
    const serialized = getStorageItem(REPORT_CONFIG_STORAGE_KEY)
    if (!serialized) {
      return DEFAULT_REPORT_CONFIG
    }
    const parsed = JSON.parse(serialized) as ReportConfiguration
    // Merge with defaults to ensure all fields exist
    return {
      ...DEFAULT_REPORT_CONFIG,
      ...parsed,
      content: {
        ...DEFAULT_REPORT_CONFIG.content,
        ...(parsed.content || {}),
      },
    }
  } catch (error) {
    logError('Failed to load report configuration:', 'report-config-storage', error instanceof Error ? error : undefined)
    return DEFAULT_REPORT_CONFIG
  }
}

/**
 * Clears report configuration from localStorage
 * @returns true if successful, false otherwise
 */
export function clearReportConfig(): boolean {
  try {
    removeStorageItem(REPORT_CONFIG_STORAGE_KEY)
    return true
  } catch (error) {
    logError('Failed to clear report configuration:', 'report-config-storage', error instanceof Error ? error : undefined)
    return false
  }
}

const FREQUENCY_INTERVAL_DAYS: Partial<Record<ReportConfiguration['frequency'], number>> = {
  monthly: 30,
  quarterly: 90,
  yearly: 365,
}

/**
 * Checks if it's time to generate a new report based on frequency
 * @param config - Report configuration
 * @returns true if report should be generated
 */
export function shouldGenerateReport(config: ReportConfiguration): boolean {
  if (!config.enabled || config.frequency === 'never') {
    return false
  }

  if (!config.lastGenerated) {
    return true
  }

  try {
    const lastGenerated = new Date(config.lastGenerated)
    const now = new Date()
    const daysSinceLastReport = Math.floor((now.getTime() - lastGenerated.getTime()) / (1000 * 60 * 60 * 24))
    const requiredDays = FREQUENCY_INTERVAL_DAYS[config.frequency]
    return requiredDays !== undefined && daysSinceLastReport >= requiredDays
  } catch (error) {
    logError(
      'Failed to check report generation schedule:',
      'report-config-storage',
      error instanceof Error ? error : undefined,
    )
    return false
  }
}

/**
 * Updates the last generated timestamp for a report configuration
 * @param config - Report configuration to update
 * @returns Updated configuration
 */
export function updateLastGenerated(config: ReportConfiguration): ReportConfiguration {
  return {
    ...config,
    lastGenerated: new Date().toISOString(),
  }
}
