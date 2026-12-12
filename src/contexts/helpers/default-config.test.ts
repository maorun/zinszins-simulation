import { describe, it, expect } from 'vitest'
import { SimulationConfigSchema } from '@domain/types/simulation-config'
import { createDefaultConfiguration } from './default-config'

describe('createDefaultConfiguration', () => {
  it('passes SimulationConfigSchema.parse', () => {
    expect(() => SimulationConfigSchema.parse(createDefaultConfiguration())).not.toThrow()
  })
})
