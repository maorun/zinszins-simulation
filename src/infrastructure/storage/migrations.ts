/**
 * Storage migrations
 *
 * Each function in `CONFIGURATION_MIGRATIONS` upgrades stored data by one version.
 * The function at index `n` converts data of version `n` to version `n + 1`.
 * Add one function at the end of the list for each new storage version.
 */

export type Migration = (data: unknown) => unknown

/**
 * Migrations of the saved configuration envelope `{ version, timestamp, config }`.
 */
export const CONFIGURATION_MIGRATIONS: Migration[] = [
  // Version 0 -> 1: Version 0 data can miss fields. This step changes no structure.
  // The loader fills the missing fields with defaults after the migration.
  // The step exists so that version 0 data reaches the current version.
  // No earlier release wrote version 0. The step is the template for later versions.
  (data) => data,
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
