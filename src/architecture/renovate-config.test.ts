// @vitest-environment node
import { describe, expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const RENOVATE_CONFIG_PATH = fileURLToPath(new URL('../../renovate.json', import.meta.url))

type RenovateConfig = { vulnerabilityAlerts?: { enabled?: boolean; schedule?: string[] } }

function readRenovateConfig(): RenovateConfig {
  return JSON.parse(readFileSync(RENOVATE_CONFIG_PATH, 'utf8')) as RenovateConfig
}

function hasVulnerabilityAlertsEnabled(config: RenovateConfig): boolean {
  return config.vulnerabilityAlerts?.enabled === true
}

describe('renovate.json', () => {
  test('enables vulnerabilityAlerts so that Renovate opens a pull request at once', () => {
    expect(hasVulnerabilityAlertsEnabled(readRenovateConfig())).toBe(true)
  })

  test('lets vulnerability pull requests open at any time, not only in the weekly schedule', () => {
    expect(readRenovateConfig().vulnerabilityAlerts?.schedule).toContain('at any time')
  })

  test('detects a config where vulnerabilityAlerts is disabled or missing', () => {
    expect(hasVulnerabilityAlertsEnabled({ vulnerabilityAlerts: { enabled: false } })).toBe(false)
    expect(hasVulnerabilityAlertsEnabled({})).toBe(false)
  })
})
