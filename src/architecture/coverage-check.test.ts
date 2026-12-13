// @vitest-environment node
import { describe, expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import config from '../../vitest.config'

const REPOSITORY_ROOT = fileURLToPath(new URL('../..', import.meta.url))

function readRepositoryFile(path: string): string {
  return readFileSync(`${REPOSITORY_ROOT}${path}`, 'utf8')
}

// Realistic floors: a threshold below these values would make the check meaningless.
const MINIMUM_THRESHOLD_FLOORS = { statements: 80, branches: 70, functions: 75, lines: 80 } as const

describe('Test coverage check', () => {
  test.each(Object.entries(MINIMUM_THRESHOLD_FLOORS))(
    'vitest.config.ts defines a realistic minimum threshold for %s',
    (metric, floor) => {
      const thresholds = config.test?.coverage?.thresholds as Record<string, unknown> | undefined
      expect(thresholds).toBeDefined()
      const value = thresholds?.[metric]
      expect(typeof value).toBe('number')
      expect(value as number).toBeGreaterThanOrEqual(floor)
      expect(value as number).toBeLessThanOrEqual(100)
    },
  )

  test('package.json defines the script test:coverage with coverage enabled', () => {
    const packageJson = JSON.parse(readRepositoryFile('package.json')) as { scripts: Record<string, string> }
    expect(packageJson.scripts['test:coverage']).toContain('--coverage')
  })

  test('CI workflow runs npm run test:coverage', () => {
    const workflow = readRepositoryFile('.github/workflows/ci.yml')
    expect(workflow).toMatch(/^\s*run:\s*npm run test:coverage\b/m)
    expect(workflow).not.toContain('continue-on-error')
  })
})
