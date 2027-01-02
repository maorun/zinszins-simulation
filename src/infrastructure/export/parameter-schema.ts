import type { SavedConfiguration } from '~/infrastructure/storage/config-storage'

export const SUPPORTED_PARAMETER_EXPORT_VERSIONS = [1] as const
export type SupportedParameterExportVersion = (typeof SUPPORTED_PARAMETER_EXPORT_VERSIONS)[number]

export interface ParameterValidationError {
  field: string
  message: string
}

export type ParameterValidationResult =
  | { valid: true; version: SupportedParameterExportVersion; configuration: SavedConfiguration }
  | { valid: false; errors: ParameterValidationError[] }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function validateVersion(data: Record<string, unknown>): ParameterValidationError | null {
  if (!('version' in data)) return null
  const version = data.version
  if (!isFiniteNumber(version)) {
    return { field: 'version', message: 'Feld "version" muss eine gültige Zahl sein.' }
  }
  if (!SUPPORTED_PARAMETER_EXPORT_VERSIONS.includes(version as SupportedParameterExportVersion)) {
    const supported = SUPPORTED_PARAMETER_EXPORT_VERSIONS.join(', ')
    return {
      field: 'version',
      message: `Unbekannte Export-Version ${version}. Unterstützte Versionen: ${supported}.`,
    }
  }
  return null
}

function validateFiniteField(
  config: Record<string, unknown>,
  field: string,
  label: string,
): ParameterValidationError | null {
  if (isFiniteNumber(config[field])) return null
  return { field, message: `Feld "${label}" (${field}) muss eine gültige Zahl sein.` }
}

function validateStringField(
  config: Record<string, unknown>,
  field: string,
  label: string,
): ParameterValidationError | null {
  if (typeof config[field] === 'string' && config[field].trim().length > 0) return null
  return { field, message: `Feld "${label}" (${field}) muss eine nicht-leere Zeichenkette sein.` }
}

function validateStartEnd(config: Record<string, unknown>): ParameterValidationError | null {
  const startEnd = config.startEnd
  if (!Array.isArray(startEnd) || startEnd.length !== 2 || !startEnd.every(isFiniteNumber)) {
    return {
      field: 'startEnd',
      message: 'Feld "Zeitraum" (startEnd) muss ein Array aus zwei Jahreszahlen sein.',
    }
  }
  if (startEnd[1] < startEnd[0]) {
    return {
      field: 'startEnd',
      message: 'Feld "Zeitraum" (startEnd): Endjahr darf nicht vor dem Startjahr liegen.',
    }
  }
  return null
}

function validateSparplan(config: Record<string, unknown>): ParameterValidationError | null {
  if (Array.isArray(config.sparplan)) return null
  return { field: 'sparplan', message: 'Feld "Sparpläne" (sparplan) muss eine Liste sein.' }
}

function collectConfigurationErrors(config: Record<string, unknown>): ParameterValidationError[] {
  const checks: Array<ParameterValidationError | null> = [
    validateFiniteField(config, 'rendite', 'Rendite'),
    validateFiniteField(config, 'steuerlast', 'Kapitalertragsteuer'),
    validateFiniteField(config, 'teilfreistellungsquote', 'Teilfreistellungsquote'),
    validateStartEnd(config),
    validateSparplan(config),
    validateStringField(config, 'simulationAnnual', 'Simulationsmodus'),
    validateStringField(config, 'returnMode', 'Rendite-Modus'),
  ]
  return checks.filter((err): err is ParameterValidationError => err !== null)
}

export function validateParameterExport(data: unknown): ParameterValidationResult {
  if (!isRecord(data)) {
    return {
      valid: false,
      errors: [{ field: 'root', message: 'Die Datei muss ein JSON-Objekt enthalten.' }],
    }
  }

  const errors: ParameterValidationError[] = []
  const versionError = validateVersion(data)
  if (versionError) errors.push(versionError)

  const candidate = 'configuration' in data ? data.configuration : data
  if (!isRecord(candidate)) {
    errors.push({
      field: 'configuration',
      message: 'Feld "configuration" fehlt oder ist kein gültiges Objekt.',
    })
    return { valid: false, errors }
  }

  errors.push(...collectConfigurationErrors(candidate))
  if (errors.length > 0) {
    return { valid: false, errors }
  }

  const version =
    'version' in data && isFiniteNumber(data.version)
      ? (data.version as SupportedParameterExportVersion)
      : 1

  return {
    valid: true,
    version,
    configuration: candidate as unknown as SavedConfiguration,
  }
}

export function formatValidationErrors(errors: ParameterValidationError[]): string {
  const details = errors.map((err) => `${err.field}: ${err.message}`).join(' ')
  return `Die Datei enthält keine gültige Simulation-Konfiguration. Fehler: ${details}`
}
