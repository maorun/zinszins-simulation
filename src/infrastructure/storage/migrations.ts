/**
 * Storage migrations
 *
 * Each function in `CONFIGURATION_MIGRATIONS` upgrades stored data by one version.
 * The function at index `n` converts data of version `n` to version `n + 1`.
 * Add one function at the end of the list for each new storage version.
 */

import { inferGrundfreibetragManuell } from '@domain/steuer'

export type Migration = (data: unknown) => unknown

function migrateGrundfreibetragMode(data: unknown): unknown {
  if (typeof data !== 'object' || data === null) {
    return data
  }
  const config = (data as { config?: unknown }).config
  if (typeof config !== 'object' || config === null) {
    return data
  }
  const { grundfreibetragBetrag, grundfreibetragManuell } = config as {
    grundfreibetragBetrag?: unknown
    grundfreibetragManuell?: unknown
  }
  // Keep an explicit mode. Decide the mode only for a stored number.
  if (typeof grundfreibetragManuell === 'boolean' || typeof grundfreibetragBetrag !== 'number') {
    return data
  }
  return { ...data, config: { ...config, grundfreibetragManuell: inferGrundfreibetragManuell(grundfreibetragBetrag) } }
}

/**
 * Migrations of the saved configuration envelope `{ version, timestamp, config }`.
 */
export const CONFIGURATION_MIGRATIONS: Migration[] = [
  // Version 0 -> 1: Version 0 data can miss fields. This step changes no structure.
  // The loader fills the missing fields with defaults after the migration.
  // The step exists so that version 0 data reaches the current version.
  // No earlier release wrote version 0. The step is the template for later versions.
  (data) => data,
  // Version 1 -> 2: Grundfreibetrag mode. Before this version the withdrawal phase used one stored
  // value for each year. The stored values 11,604 € and 23,208 € were only the 2024 defaults.
  // They move to the official mode (value of each tax year). Other values stay as manual value.
  migrateGrundfreibetragMode,
]

/** Current version of the saved configuration envelope. */
export const CONFIGURATION_VERSION = CONFIGURATION_MIGRATIONS.length

function readVersion(data: unknown): number | null {
  if (typeof data !== 'object' || data === null) {
    return null
  }
  const version = (data as { version?: unknown }).version
  return typeof version === 'number' && Number.isInteger(version) && version >= 0 ? version : null
}

/**
 * Apply all migration steps from the stored version to the current version.
 *
 * @returns The migrated data with the current version, or null when the version is
 * missing, not a number, or newer than the current version, or when a step returns no object.
 */
export function migrateData(data: unknown, migrations: Migration[] = CONFIGURATION_MIGRATIONS): unknown {
  const fromVersion = readVersion(data)
  if (fromVersion === null || fromVersion > migrations.length) {
    return null
  }

  let current: unknown = data
  for (let version = fromVersion; version < migrations.length; version++) {
    current = migrations[version](current)
    if (typeof current !== 'object' || current === null) {
      return null
    }
  }

  return { ...(current as object), version: migrations.length }
}
