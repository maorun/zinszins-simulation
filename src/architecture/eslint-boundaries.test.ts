// @vitest-environment node
import { describe, expect, test } from 'vitest'
import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'

const REPOSITORY_ROOT = fileURLToPath(new URL('../..', import.meta.url))

const DOMAIN_FILE = 'src/domain/boundary-probe.ts'
const OUTSIDE_FILE = 'src/components/boundary-probe.ts'

// One shared instance loads the config once. The first lint call parses the full config and is slow.
const eslint = new ESLint({ cwd: REPOSITORY_ROOT })
const FIRST_LINT_TIMEOUT_MS = 20000

async function lintErrors(code: string, filePath: string) {
  const [result] = await eslint.lintText(code, { filePath: `${REPOSITORY_ROOT}${filePath}` })
  return result.messages.filter(message => message.severity === 2)
}

async function lintRuleIds(code: string, filePath: string): Promise<string[]> {
  const errors = await lintErrors(code, filePath)
  return errors.map(message => message.ruleId ?? 'parse-error')
}

describe('ESLint boundaries of src/domain', { timeout: FIRST_LINT_TIMEOUT_MS }, () => {
  test.each([
    ['react', `import { useState } from 'react'\nexport const a = useState\n`],
    ['react-dom', `import { render } from 'react-dom'\nexport const a = render\n`],
    ['react subpath', `import { jsx } from 'react/jsx-runtime'\nexport const a = jsx\n`],
    ['jspdf', `import { jsPDF } from 'jspdf'\nexport const a = jsPDF\n`],
    ['@e965/xlsx', `import * as XLSX from '@e965/xlsx'\nexport const a = XLSX\n`],
    ['type import of react', `import type { FC } from 'react'\nexport type A = FC\n`],
    ['re-export of react', `export { useState } from 'react'\n`],
    ['~/components', `import { Foo } from '~/components/Foo'\nexport const a = Foo\n`],
    ['~/components index', `import { Foo } from '~/components'\nexport const a = Foo\n`],
    ['~/hooks', `import { useFoo } from '~/hooks/useFoo'\nexport const a = useFoo\n`],
    ['~/contexts', `import { useSimulation } from '~/contexts/useSimulation'\nexport const a = useSimulation\n`],
    ['~/utils', `import { DEFAULT_TAX_RATES } from '~/utils/business-constants'\nexport const a = DEFAULT_TAX_RATES\n`],
    ['~/types', `import type { ReadonlyRecord } from '~/types'\nexport type A = ReadonlyRecord<string, string>\n`],
  ])('forbids the import of %s', async (_name, code) => {
    const errors = await lintErrors(code, DOMAIN_FILE)
    const restricted = errors.filter(error => error.ruleId === 'no-restricted-imports')
    expect(restricted).toHaveLength(1)
    expect(restricted[0].message).toContain('src/domain/ must not import')
    expect(restricted[0].line).toBe(1)
  })

  test.each([
    ['localStorage', `export const a = localStorage.getItem('x')\n`],
    ['window', `export const a = window.innerWidth\n`],
    ['document', `export const a = document.title\n`],
  ])('forbids the global %s', async (name, code) => {
    const errors = await lintErrors(code, DOMAIN_FILE)
    const restricted = errors.filter(error => error.ruleId === 'no-restricted-globals')
    expect(restricted).toHaveLength(1)
    expect(restricted[0].message).toContain(name)
  })

  test('forbids the imports in a test file of src/domain', async () => {
    const code = `import { useState } from 'react'\nexport const a = useState\n`
    expect(await lintRuleIds(code, 'src/domain/boundary-probe.test.ts')).toContain('no-restricted-imports')
  })

  test('allows pure code in src/domain', async () => {
    const code = `import { z } from 'zod'\nexport const a = (x: number) => z.number().parse(x)\n`
    expect(await lintRuleIds(code, DOMAIN_FILE)).toEqual([])
  })

  test('does not restrict files outside src/domain', async () => {
    const code = `import { useState } from 'react'\nexport const a = useState(window.innerWidth)\n`
    const ruleIds = await lintRuleIds(code, OUTSIDE_FILE)
    expect(ruleIds).not.toContain('no-restricted-imports')
    expect(ruleIds).not.toContain('no-restricted-globals')
  })
})

describe('ESLint boundary of the export libraries', { timeout: FIRST_LINT_TIMEOUT_MS }, () => {
  const EXPORT_FILE = 'src/infrastructure/export/boundary-probe.ts'

  test.each([
    ['jspdf', `import { jsPDF } from 'jspdf'\nexport const a = jsPDF\n`],
    ['@e965/xlsx', `import * as XLSX from '@e965/xlsx'\nexport const a = XLSX\n`],
  ])('forbids a static import of %s outside tests', async (_name, code) => {
    for (const filePath of [EXPORT_FILE, 'src/hooks/boundary-probe.ts']) {
      const rules = await lintRuleIds(code, filePath)
      expect(rules).toContain('no-restricted-imports')
    }
  })

  test.each([
    ['jspdf', `import type { jsPDF } from 'jspdf'\nexport type A = jsPDF\n`],
    ['@e965/xlsx', `import type { WorkBook } from '@e965/xlsx'\nexport type A = WorkBook\n`],
  ])('allows a type import of %s', async (_name, code) => {
    expect(await lintRuleIds(code, EXPORT_FILE)).not.toContain('no-restricted-imports')
  })

  test('allows a dynamic import of jspdf', async () => {
    const code = `export async function load() {\n  return await import('jspdf')\n}\n`
    expect(await lintRuleIds(code, EXPORT_FILE)).not.toContain('no-restricted-imports')
  })
})

describe('ESLint no-console rule', { timeout: FIRST_LINT_TIMEOUT_MS }, () => {
  test('forbids console calls in non-test files of src/', async () => {
    const code = `export function logSomething() {\n  console.log('hello')\n}\n`
    expect(await lintRuleIds(code, OUTSIDE_FILE)).toContain('no-console')
  })

  test('allows console calls in test files of src/', async () => {
    const code = `export function logSomething() {\n  console.log('hello')\n}\n`
    expect(await lintRuleIds(code, 'src/components/boundary-probe.test.ts')).not.toContain('no-console')
  })
})

describe('ESLint boundaries of src/infrastructure', { timeout: FIRST_LINT_TIMEOUT_MS }, () => {
  const INFRA_FILE = 'src/infrastructure/boundary-probe.ts'

  test.each([
    ['react', `import { useState } from 'react'\nexport const a = useState\n`],
    ['react-dom', `import { render } from 'react-dom'\nexport const a = render\n`],
    ['react subpath', `import { jsx } from 'react/jsx-runtime'\nexport const a = jsx\n`],
    ['~/features', `import { TaxConfiguration } from '~/features/tax'\nexport const a = TaxConfiguration\n`],
    ['~/pages', `import { HomePage } from '~/pages/HomePage'\nexport const a = HomePage\n`],
    ['~/components', `import { Button } from '~/components/ui/button'\nexport const a = Button\n`],
  ])('forbids the import of %s', async (_name, code) => {
    const errors = await lintErrors(code, INFRA_FILE)
    const restricted = errors.filter(error => error.ruleId === 'no-restricted-imports')
    expect(restricted).toHaveLength(1)
    expect(restricted[0].message).toContain('src/infrastructure/ must not import')
    expect(restricted[0].line).toBe(1)
  })

  test('allows domain imports in src/infrastructure', async () => {
    const code = `import { runPlan } from '@domain/engine/run-plan'\nexport const a = runPlan\n`
    expect(await lintRuleIds(code, INFRA_FILE)).not.toContain('no-restricted-imports')
  })

  test('allows UI imports in test files of src/infrastructure', async () => {
    const code = `import { TaxConfiguration } from '~/features/tax'\nexport const a = TaxConfiguration\n`
    expect(await lintRuleIds(code, 'src/infrastructure/boundary-probe.test.ts')).not.toContain(
      'no-restricted-imports',
    )
  })
})

describe('ESLint boundaries of src/state', { timeout: FIRST_LINT_TIMEOUT_MS }, () => {
  const STATE_FILE = 'src/state/boundary-probe.ts'

  test.each([
    ['~/features', `import { TaxConfiguration } from '~/features/tax'\nexport const a = TaxConfiguration\n`],
    ['~/pages', `import { HomePage } from '~/pages/HomePage'\nexport const a = HomePage\n`],
    ['~/components', `import { Button } from '~/components/ui/button'\nexport const a = Button\n`],
  ])('forbids the import of %s', async (_name, code) => {
    const errors = await lintErrors(code, STATE_FILE)
    const restricted = errors.filter(error => error.ruleId === 'no-restricted-imports')
    expect(restricted).toHaveLength(1)
    expect(restricted[0].message).toContain('src/state/ must not import')
    expect(restricted[0].line).toBe(1)
  })

  test('allows react and storage imports in src/state', async () => {
    const code = `import { createContext } from 'react'\nimport { loadConfiguration } from '~/infrastructure/storage/storage-helpers'\nexport const a = { createContext, loadConfiguration }\n`
    expect(await lintRuleIds(code, STATE_FILE)).not.toContain('no-restricted-imports')
  })

  test('allows UI imports in test files of src/state', async () => {
    const code = `import { TaxConfiguration } from '~/features/tax'\nexport const a = TaxConfiguration\n`
    expect(await lintRuleIds(code, 'src/state/boundary-probe.test.ts')).not.toContain('no-restricted-imports')
  })
})

