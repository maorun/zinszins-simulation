import { useState } from 'react'
import { type BenchmarkConfig, getDefaultBenchmarkConfig } from '@domain/benchmark'

/**
 * Hook for managing benchmark comparison state
 */
export function useBenchmarkState() {
  const [benchmarkConfig, setBenchmarkConfig] = useState<BenchmarkConfig>(getDefaultBenchmarkConfig())

  return {
    benchmarkConfig,
    setBenchmarkConfig,
  }
}
