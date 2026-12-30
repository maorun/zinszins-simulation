import { z } from 'zod'

export const URL_CONFIG_PARAM = 'cfg'

export const ShareableConfigSchema = z.object({
  rendite: z.number().finite().min(-50).max(50),
  startEnd: z
    .tuple([z.number().int().min(1900).max(2200), z.number().int().min(1900).max(2200)])
    .refine(([start, end]) => start <= end, { message: 'Start year must be <= end year' }),
  steuerlast: z.number().finite().min(0).max(100),
  teilfreistellungsquote: z.number().finite().min(0).max(100),
  freibetrag: z.number().finite().min(0).max(1_000_000),
  inflationAktivSparphase: z.boolean(),
  inflationsrateSparphase: z.number().finite().min(-20).max(50),
  returnMode: z.enum(['fixed', 'random', 'variable', 'historical', 'multiasset']),
  planningMode: z.enum(['individual', 'couple']),
  monthlySavings: z.number().finite().min(0).max(10_000_000),
})

export type ShareableConfig = z.infer<typeof ShareableConfigSchema>

function normalizeShareableConfig(config: ShareableConfig): ShareableConfig {
  return {
    rendite: config.rendite,
    startEnd: [config.startEnd[0], config.startEnd[1]],
    steuerlast: config.steuerlast,
    teilfreistellungsquote: config.teilfreistellungsquote,
    freibetrag: config.freibetrag,
    inflationAktivSparphase: config.inflationAktivSparphase,
    inflationsrateSparphase: config.inflationsrateSparphase,
    returnMode: config.returnMode,
    planningMode: config.planningMode,
    monthlySavings: config.monthlySavings,
  }
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input)
  const binary = Array.from(bytes, byte => String.fromCharCode(byte)).join('')
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(encoded: string): string | null {
  if (!/^[A-Za-z0-9\-_]+$/.test(encoded)) {
    return null
  }
  try {
    const padded = encoded.padEnd(encoded.length + ((4 - (encoded.length % 4)) % 4), '=')
    const base64 = padded.replace(/-/g, '+').replace(/_/g, '/')
    const binary = atob(base64)
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0))
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return null
  }
}

export function encodeConfigToUrlParam(config: ShareableConfig): string {
  const validated = ShareableConfigSchema.parse(config)
  const normalized = normalizeShareableConfig(validated)
  return toBase64Url(JSON.stringify(normalized))
}

export function decodeConfigFromUrlParam(param: string): ShareableConfig | null {
  if (!param) {
    return null
  }
  const decoded = fromBase64Url(param)
  if (decoded === null) {
    return null
  }
  try {
    const parsed: unknown = JSON.parse(decoded)
    const result = ShareableConfigSchema.safeParse(parsed)
    return result.success ? normalizeShareableConfig(result.data) : null
  } catch {
    return null
  }
}

export function buildShareableUrl(config: ShareableConfig, baseUrl: string): string {
  const url = new URL(baseUrl)
  url.searchParams.set(URL_CONFIG_PARAM, encodeConfigToUrlParam(config))
  return url.toString()
}

export function extractConfigFromSearch(search: string): ShareableConfig | null {
  const params = new URLSearchParams(search)
  const param = params.get(URL_CONFIG_PARAM)
  if (param === null) {
    return null
  }
  return decodeConfigFromUrlParam(param)
}
