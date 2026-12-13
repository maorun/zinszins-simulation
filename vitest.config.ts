import os from 'node:os'
import { defineConfig } from 'vitest/config'

// Optimize worker count for CI environments
// CI machines often have limited resources - use fewer workers to prevent overload
const cpuCount = os.cpus().length
const isCI = !!process.env.CI

// For CI: use 2-4 workers (avoid overloading shared runners)
// For local: let Vitest use defaults (typically cpuCount - 1)
const maxWorkers = isCI ? Math.max(2, Math.min(4, Math.floor(cpuCount / 2))) : undefined

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    globalSetup: './vitest.global-setup.ts',
    setupFiles: './vitest.setup.ts',
    include: ['**/*.test.{ts,tsx}'],
    testTimeout: 3000, // Maximum 3 seconds per test - much shorter
    hookTimeout: 1000, // Maximum 1 second for hooks - much shorter

    // Performance optimizations for faster test execution
    pool: 'threads', // Use worker threads (faster than forks)
    maxWorkers, // Let Vitest use defaults for local development
    fileParallelism: true, // Run test files in parallel (enabled by default, explicit for clarity)

    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.d.ts', '**/*.test.*', '**/*.config.{ts,js}', '**/node_modules/**', 'coverage/**'],
      reporter: ['text', 'lcov', 'html'],
      // Minimum coverage, rounded down from the measured values (December 2026:
      // statements 83.31, branches 73.13, functions 78.93, lines 83.68).
      // Raise these values when the coverage grows. Do not lower them.
      thresholds: {
        statements: 83,
        branches: 72,
        functions: 78,
        lines: 83,
      },
    },
  },
  resolve: {
    alias: {
      '~': new URL('./src', import.meta.url).pathname,
      '@domain': new URL('./src/domain', import.meta.url).pathname,
    },
  },
})
