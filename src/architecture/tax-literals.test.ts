// @vitest-environment node
import { describe, expect, test } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const DOMAIN_DIR = fileURLToPath(new URL('../domain', import.meta.url))
const SRC_DIR = fileURLToPath(new URL('..', import.meta.url))
const ALLOWED_FILE = 'domain/tax-constants.ts'

/**
 * Remove each comment with the TypeScript compiler, so that regex literals, string literals
 * and nested template expressions stay intact.
 */
function stripComments(source: string): string {
  return ts.transpileModule(source, {
    compilerOptions: {
      removeComments: true,
      target: ts.ScriptTarget.ESNext,
      jsx: ts.JsxEmit.Preserve,
    },
    fileName: 'scan.tsx',
  }).outputText
}

/** Match 0.26375 and equivalent forms such as .26375 or 0.263750 */
const RATE_LITERAL_PATTERN = /(?<![\d.])0?\.263750*(?!\d)/

function isTestFile(name: string): boolean {
  return /\.test\.tsx?$/.test(name)
}

function collectSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return collectSourceFiles(path)
    return /\.tsx?$/.test(entry.name) && !isTestFile(entry.name) ? [path] : []
  })
}

function findFilesWithRateLiteral(): string[] {
  return collectSourceFiles(DOMAIN_DIR)
    .filter((path) => relative(SRC_DIR, path) !== ALLOWED_FILE)
    .map((path) => ({ path, source: readFileSync(path, 'utf8') }))
    // Skip the costly comment stripping for each file without the digits in any form
    .filter(({ source }) => source.includes('26375'))
    .filter(({ source }) => RATE_LITERAL_PATTERN.test(stripComments(source)))
    .map(({ path }) => path)
    .map((path) => relative(SRC_DIR, path))
    .sort()
}

describe('tax rate literals in src/domain/', () => {
  test('keep the capital gains tax rate only in tax-constants.ts', () => {
    expect(findFilesWithRateLiteral()).toEqual([])
  })

  test('define the rate in tax-constants.ts', () => {
    const constants = readFileSync(join(DOMAIN_DIR, 'tax-constants.ts'), 'utf8')
    expect(stripComments(constants)).toMatch(/KAPITALERTRAGSTEUER: 0\.26375,/)
  })

  test('stripComments removes line and block comments', () => {
    const source = `const a = 1 // 0.26375\n/* 0.26375 */ const b = 2\n/**\n * 0.26375\n */`
    expect(stripComments(source)).not.toMatch(RATE_LITERAL_PATTERN)
  })

  test('stripComments keeps code, strings, regex literals and template expressions', () => {
    const source = [
      "const url = 'http://x' // note",
      "const quote = /'/ // 0.26375",
      `const text = \`a \${\`b \${0.26375}\`}\` // end`,
      'const rate = 0.26375',
    ].join('\n')
    const stripped = stripComments(source)
    expect(stripped).toContain("'http://x'")
    expect(stripped).toContain('rate = 0.26375')
    expect(stripped.match(/0\.26375/g)).toHaveLength(2)
  })

  test('the pattern matches equivalent forms of the rate', () => {
    expect(RATE_LITERAL_PATTERN.test('x = .26375')).toBe(true)
    expect(RATE_LITERAL_PATTERN.test('x = 0.263750')).toBe(true)
    expect(RATE_LITERAL_PATTERN.test('x = 0.263751')).toBe(false)
    expect(RATE_LITERAL_PATTERN.test('x = 10.26375')).toBe(false)
  })
})
