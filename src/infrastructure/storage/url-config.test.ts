import { describe, expect, it } from 'vitest'
import {
  buildShareableUrl,
  decodeConfigFromUrlParam,
  encodeConfigToUrlParam,
  extractConfigFromSearch,
  type ShareableConfig,
  URL_CONFIG_PARAM,
} from './url-config'

const validConfig: ShareableConfig = {
  rendite: 6.5,
  startEnd: [2025, 2050],
  steuerlast: 26.375,
  teilfreistellungsquote: 30,
  freibetrag: 1000,
  inflationAktivSparphase: true,
  inflationsrateSparphase: 2.1,
  returnMode: 'fixed',
  planningMode: 'individual',
  monthlySavings: 750,
}

function encodeRawBase64Url(text: string): string {
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

describe('url-config', () => {
  describe('encodeConfigToUrlParam & decodeConfigFromUrlParam', () => {
    it('round-trips a valid configuration', () => {
      const encoded = encodeConfigToUrlParam(validConfig)
      const decoded = decodeConfigFromUrlParam(encoded)

      expect(decoded).toEqual(validConfig)
    })

    it('produces deterministic base64url output regardless of key order', () => {
      const reordered: ShareableConfig = {
        monthlySavings: validConfig.monthlySavings,
        planningMode: validConfig.planningMode,
        returnMode: validConfig.returnMode,
        inflationsrateSparphase: validConfig.inflationsrateSparphase,
        inflationAktivSparphase: validConfig.inflationAktivSparphase,
        freibetrag: validConfig.freibetrag,
        teilfreistellungsquote: validConfig.teilfreistellungsquote,
        steuerlast: validConfig.steuerlast,
        startEnd: [validConfig.startEnd[0], validConfig.startEnd[1]],
        rendite: validConfig.rendite,
      }

      const encodedA = encodeConfigToUrlParam(validConfig)
      const encodedB = encodeConfigToUrlParam(reordered)

      expect(encodedA).toBe(encodedB)
      expect(encodedA).toMatch(/^[A-Za-z0-9\-_]+$/)
    })

    it('returns null for empty or malformed base64url strings', () => {
      expect(decodeConfigFromUrlParam('')).toBeNull()
      expect(decodeConfigFromUrlParam('not!valid+base64/url=')).toBeNull()
      expect(decodeConfigFromUrlParam('a')).toBeNull()
    })

    it('returns null for valid base64url containing invalid JSON', () => {
      const invalidJsonParam = encodeRawBase64Url('{not-valid-json')
      expect(decodeConfigFromUrlParam(invalidJsonParam)).toBeNull()
    })

    it('returns null when decoded JSON fails zod bounds validation', () => {
      const cases: Array<Record<string, unknown>> = [
        { ...validConfig, rendite: 100 },
        { ...validConfig, rendite: -60 },
        { ...validConfig, startEnd: [2050, 2025] },
        { ...validConfig, startEnd: [1800, 2025] },
        { ...validConfig, steuerlast: -1 },
        { ...validConfig, steuerlast: 101 },
        { ...validConfig, teilfreistellungsquote: 120 },
        { ...validConfig, freibetrag: -50 },
        { ...validConfig, inflationsrateSparphase: 60 },
        { ...validConfig, returnMode: 'unknown' },
        { ...validConfig, planningMode: 'family' },
        { ...validConfig, monthlySavings: -100 },
        { rendite: 5 },
      ]

      for (const invalidPayload of cases) {
        const param = encodeRawBase64Url(JSON.stringify(invalidPayload))
        expect(decodeConfigFromUrlParam(param)).toBeNull()
      }
    })

    it('throws when encoding an invalid configuration', () => {
      expect(() =>
        encodeConfigToUrlParam({
          ...validConfig,
          startEnd: [2060, 2025],
        }),
      ).toThrow()
    })
  })

  describe('buildShareableUrl & extractConfigFromSearch', () => {
    it('builds a shareable URL with the cfg query parameter and extracts it back', () => {
      const url = buildShareableUrl(validConfig, 'https://zinszins.example.com/rechner?tab=sparphase')
      const parsed = new URL(url)

      expect(parsed.origin).toBe('https://zinszins.example.com')
      expect(parsed.pathname).toBe('/rechner')
      expect(parsed.searchParams.get('tab')).toBe('sparphase')
      expect(parsed.searchParams.get(URL_CONFIG_PARAM)).toBeTruthy()

      expect(extractConfigFromSearch(parsed.search)).toEqual(validConfig)
    })

    it('overwrites an existing cfg query parameter', () => {
      const firstUrl = buildShareableUrl(validConfig, 'https://zinszins.example.com/')
      const updatedConfig: ShareableConfig = { ...validConfig, rendite: 8, planningMode: 'couple' }
      const secondUrl = buildShareableUrl(updatedConfig, firstUrl)

      expect(extractConfigFromSearch(new URL(secondUrl).search)).toEqual(updatedConfig)
    })

    it('returns null when search string has no cfg parameter or has invalid cfg', () => {
      expect(extractConfigFromSearch('')).toBeNull()
      expect(extractConfigFromSearch('?other=123')).toBeNull()
      expect(extractConfigFromSearch(`?${URL_CONFIG_PARAM}=invalid!!!`)).toBeNull()
    })
  })
})
