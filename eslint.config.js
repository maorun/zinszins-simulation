import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from '@typescript-eslint/eslint-plugin'
import tsParser from '@typescript-eslint/parser'
import stylistic from '@stylistic/eslint-plugin'
import prettierConfig from 'eslint-config-prettier'

export default [
  {
    ignores: ['dist/**', 'build/**', 'public/build/**', 'node_modules/**'],
  },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parser: tsParser,
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    plugins: {
      '@typescript-eslint': tseslint,
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      '@stylistic': stylistic,
    },
    rules: {
      ...stylistic.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      'no-unused-vars': 'off', // Turn off base rule for TypeScript files
      'no-redeclare': 'off', // Turn off for function overloads
      // Stylistic rules with custom configuration
      '@stylistic/max-len': [
        'error',
        {
          code: 120, // User requested max-len of 120
          ignoreUrls: true,
          ignoreComments: false,
          ignoreRegExpLiterals: true,
          ignoreStrings: true,
          ignoreTemplateLiterals: true,
        },
      ],
      '@stylistic/semi': ['error', 'never'],
      '@stylistic/multiline-ternary': 'off', // Disable to avoid excessive refactoring

      // Code Quality Rules (Codacy best practices)
      complexity: ['warn', 8], // Cyclomatic complexity - Phase 4.3: 8 (final target)
      'max-depth': ['warn', 5], // Maximum nesting depth
      'max-lines-per-function': ['warn', { max: 50, skipBlankLines: true, skipComments: true }], // Phase 4.3: 50 (final target)

      // Security Rules (Codacy security patterns)
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',

      // Best Practices (Codacy recommendations)
      'no-console': 'error',
      'no-debugger': 'error',
      'no-alert': 'warn',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-var': 'error',
      'prefer-const': 'error',
      'no-throw-literal': 'error',
      'no-duplicate-imports': 'error',
      'no-self-compare': 'error',
      'no-template-curly-in-string': 'warn',

      // TypeScript-specific rules (Codacy TypeScript patterns) - only rules that don't require type info
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/array-type': ['warn', { default: 'array-simple' }],
      '@typescript-eslint/consistent-type-assertions': 'warn',
      '@typescript-eslint/no-array-constructor': 'error',
      '@typescript-eslint/no-inferrable-types': 'warn',
    },
  },
  {
    files: ['**/*.test.{ts,tsx}'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
        describe: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
        vi: 'readonly',
      },
    },
    rules: {
      'react-refresh/only-export-components': 'off',
      // Relax code quality rules for test files
      'max-lines-per-function': 'off',
      'max-nested-callbacks': 'off',
      complexity: 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      'no-console': 'off', // Allow console in tests for debugging
    },
  },
  {
    files: ['demos/**/*.ts'],
    rules: {
      'no-console': 'off', // Demo scripts output directly to stdout
    },
  },
  // Architecture boundary: only src/infrastructure/storage/ uses localStorage (see docs/ARCHITECTURE.md)
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/infrastructure/storage/**', 'src/**/*.test.{ts,tsx}', 'src/test/**'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'localStorage', message: 'Only src/infrastructure/storage/ may use localStorage.' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'window', property: 'localStorage', message: 'Only src/infrastructure/storage/ may use localStorage.' },
        { object: 'globalThis', property: 'localStorage', message: 'Only src/infrastructure/storage/ may use localStorage.' },
        { object: 'self', property: 'localStorage', message: 'Only src/infrastructure/storage/ may use localStorage.' },
      ],
    },
  },
  // Architecture boundary: jspdf and @e965/xlsx load only with a dynamic import() in src/infrastructure/export/ (see docs/ARCHITECTURE.md)
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/**/*.test.{ts,tsx}', 'src/test/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'jspdf',
              allowTypeImports: true,
              message: 'Load jspdf with await import("jspdf") in src/infrastructure/export/. A static import adds it to the main bundle.',
            },
            {
              name: '@e965/xlsx',
              allowTypeImports: true,
              message: 'Load @e965/xlsx with await import("@e965/xlsx") in src/infrastructure/export/. A static import adds it to the main bundle.',
            },
          ],
        },
      ],
    },
  },
  // Architecture boundary: src/domain/ stays pure (see docs/ARCHITECTURE.md)
  {
    files: ['src/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'src/domain/ must not import React.' },
            { name: 'react-dom', message: 'src/domain/ must not import React DOM.' },
            { name: 'jspdf', message: 'src/domain/ must not import jspdf. Only src/infrastructure/export/ may import it.' },
            { name: '@e965/xlsx', message: 'src/domain/ must not import @e965/xlsx. Only src/infrastructure/export/ may import it.' },
          ],
          patterns: [
            { group: ['react/*', 'react-dom/*'], message: 'src/domain/ must not import React.' },
            {
              group: ['~/*'],
              message: 'src/domain/ must not import from outside src/domain/.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'localStorage', message: 'Only src/infrastructure/storage/ may use localStorage.' },
        { name: 'window', message: 'src/domain/ must not use browser APIs.' },
        { name: 'document', message: 'src/domain/ must not use browser APIs.' },
      ],
    },
  },
  // Architecture boundary: src/infrastructure/ must not import React or UI layers (see docs/ARCHITECTURE.md)
  {
    files: ['src/infrastructure/**/*.{ts,tsx}'],
    ignores: ['src/infrastructure/**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'src/infrastructure/ must not import React.' },
            { name: 'react-dom', message: 'src/infrastructure/ must not import React DOM.' },
            {
              name: 'jspdf',
              allowTypeImports: true,
              message: 'Load jspdf with await import("jspdf") in src/infrastructure/export/. A static import adds it to the main bundle.',
            },
            {
              name: '@e965/xlsx',
              allowTypeImports: true,
              message: 'Load @e965/xlsx with await import("@e965/xlsx") in src/infrastructure/export/. A static import adds it to the main bundle.',
            },
          ],
          patterns: [
            { group: ['react/*', 'react-dom/*'], message: 'src/infrastructure/ must not import React.' },
            {
              group: ['~/features', '~/features/*', '~/pages', '~/pages/*', '~/components', '~/components/*'],
              message: 'src/infrastructure/ must not import from features, pages, or components.',
            },
          ],
        },
      ],
    },
  },
  // Architecture boundary: src/state/ must not import UI layers (see docs/ARCHITECTURE.md)
  {
    files: ['src/state/**/*.{ts,tsx}'],
    ignores: ['src/state/**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'jspdf',
              allowTypeImports: true,
              message: 'Load jspdf with await import("jspdf") in src/infrastructure/export/. A static import adds it to the main bundle.',
            },
            {
              name: '@e965/xlsx',
              allowTypeImports: true,
              message: 'Load @e965/xlsx with await import("@e965/xlsx") in src/infrastructure/export/. A static import adds it to the main bundle.',
            },
          ],
          patterns: [
            {
              group: ['~/features', '~/features/*', '~/pages', '~/pages/*', '~/components', '~/components/*'],
              message: 'src/state/ must not import from features, pages, or components.',
            },
          ],
        },
      ],
    },
  },
  // Prettier config should be last to disable all conflicting formatting rules
  prettierConfig,
]
