import { describe, expect, it } from 'vitest'
import {
  formatValidationErrors,
  SUPPORTED_PARAMETER_EXPORT_VERSIONS,
  validateParameterExport,
} from './parameter-schema'

function createValidExportPayload() {
  return {
    version: 1,
    exportedAt: '2027-01-02T12:00:00.000Z',
    configuration: {
      rendite: 5,
      steuerlast: 26.375,
      teilfreistellungsquote: 30,
      startEnd: [2025, 2045],
      sparplan: [],
      simulationAnnual: 'yearly',
      returnMode: 'fixed',
    },
  }
}

describe('validateParameterExport', () => {
  it('accepts a valid versioned export payload', () => {
    const result = validateParameterExport(createValidExportPayload())

    expect(result.valid).toBe(true)
    if (result.valid) {
      expect(result.version).toBe(SUPPORTED_PARAMETER_EXPORT_VERSIONS[0])
      expect(result.configuration.rendite).toBe(5)
    }
  })

  it('accepts a legacy raw configuration object without version wrapper', () => {
    const result = validateParameterExport(createValidExportPayload().configuration)

    expect(result.valid).toBe(true)
    if (result.valid) {
      expect(result.version).toBe(1)
    }
  })

  it('rejects unknown export versions with a clear German message', () => {
    const payload = { ...createValidExportPayload(), version: 99 }
    const result = validateParameterExport(payload)

    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.errors[0]?.field).toBe('version')
      expect(result.errors[0]?.message).toContain('Unbekannte Export-Version 99')
    }
  })

  it('returns field-level German errors for malformed configuration fields', () => {
    const payload = {
      version: 1,
      configuration: {
        rendite: 'not-a-number',
        steuerlast: null,
        teilfreistellungsquote: 30,
        startEnd: [2045, 2025],
        sparplan: 'invalid',
        simulationAnnual: '',
        returnMode: 42,
      },
    }

    const result = validateParameterExport(payload)
    expect(result.valid).toBe(false)
    if (!result.valid) {
      const fields = result.errors.map((e) => e.field)
      expect(fields).toEqual(
        expect.arrayContaining([
          'rendite',
          'steuerlast',
          'startEnd',
          'sparplan',
          'simulationAnnual',
          'returnMode',
        ]),
      )
      const formatted = formatValidationErrors(result.errors)
      expect(formatted).toContain('keine gültige Simulation-Konfiguration')
      expect(formatted).toContain('Endjahr darf nicht vor dem Startjahr liegen')
    }
  })

  it('rejects non-object root payloads', () => {
    const result = validateParameterExport(['invalid'])
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.errors[0]?.field).toBe('root')
    }
  })
})
