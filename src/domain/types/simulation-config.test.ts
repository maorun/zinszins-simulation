import { describe, it, expect } from 'vitest'
import { SimulationConfigSchema, parseSimulationConfig, type SimulationConfig } from './simulation-config'

const defaults: SimulationConfig = {
  rendite: 5,
  steuerlast: 26.375,
  teilfreistellungsquote: 30,
  freibetragPerYear: { 2023: 2000 },
  returnMode: 'random',
  averageReturn: 7,
  standardDeviation: 15,
  variableReturns: {},
  startEnd: [2040, 2080],
  sparplan: [],
  simulationAnnual: 'monthly',
  endOfLife: 2080,
}

describe('SimulationConfigSchema', () => {
  it('rejects a wrong type for a required field', () => {
    expect(SimulationConfigSchema.safeParse({ ...defaults, rendite: 'viel' }).success).toBe(false)
  })
})

describe('parseSimulationConfig', () => {
  it('replaces one invalid required field with the default value', () => {
    const loaded = parseSimulationConfig({ ...defaults, rendite: 'viel' }, defaults)
    expect(loaded?.rendite).toBe(defaults.rendite)
    expect(loaded?.steuerlast).toBe(defaults.steuerlast)
  })

  it('replaces a missing required field with the default value', () => {
    const { averageReturn: _removed, ...incomplete } = defaults
    expect(parseSimulationConfig(incomplete, defaults)?.averageReturn).toBe(defaults.averageReturn)
  })

  it('replaces an invalid enum value with the default value', () => {
    const loaded = parseSimulationConfig({ ...defaults, returnMode: 'unknown' }, defaults)
    expect(loaded?.returnMode).toBe(defaults.returnMode)
  })

  it('removes an invalid optional field without default value', () => {
    const loaded = parseSimulationConfig({ ...defaults, customLifeExpectancy: 'x' }, defaults)
    expect(loaded).not.toBeNull()
    expect(loaded && 'customLifeExpectancy' in loaded).toBe(false)
  })

  it('keeps valid data unchanged', () => {
    const json = JSON.parse(JSON.stringify(defaults))
    expect(parseSimulationConfig(json, defaults)).toEqual(json)
  })

  it('returns null for data that is not an object', () => {
    expect(parseSimulationConfig('text', defaults)).toBeNull()
    expect(parseSimulationConfig(null, defaults)).toBeNull()
    expect(parseSimulationConfig([], defaults)).toBeNull()
  })

  it('replaces an invalid startEnd tuple with the default value', () => {
    const loaded = parseSimulationConfig({ ...defaults, startEnd: [2040] }, defaults)
    expect(loaded?.startEnd).toEqual(defaults.startEnd)
  })

  it('replaces a spouse with an invalid nested field by the default spouse', () => {
    const withSpouse = { ...defaults, spouse: { birthYear: 1986, gender: 'female' as const } }
    const loaded = parseSimulationConfig({ ...withSpouse, spouse: { gender: 'x' } }, withSpouse)
    expect(loaded?.spouse).toEqual(withSpouse.spouse)
  })

  it('returns null when the default value is invalid too', () => {
    const badDefaults = { ...defaults, rendite: 'x' } as unknown as SimulationConfig
    expect(parseSimulationConfig({ ...defaults, rendite: 'viel' }, badDefaults)).toBeNull()
  })

  it('rejects year keys that are not integers', () => {
    expect(SimulationConfigSchema.safeParse({ ...defaults, variableReturns: { '': 1 } }).success).toBe(false)
    expect(SimulationConfigSchema.safeParse({ ...defaults, variableReturns: { '0x10': 1 } }).success).toBe(false)
    expect(SimulationConfigSchema.safeParse({ ...defaults, variableReturns: { 2024: 1 } }).success).toBe(true)
  })

  it('reports the replaced field names', () => {
    const calls: string[][] = []
    parseSimulationConfig({ ...defaults, rendite: 'viel' }, defaults, (fields) => calls.push(fields))
    expect(calls).toEqual([['rendite']])
  })

  it('does not read inherited properties of the defaults', () => {
    const loaded = parseSimulationConfig({ ...defaults, constructor: 1, rendite: 'viel' }, defaults)
    expect(loaded?.rendite).toBe(defaults.rendite)
  })
})
