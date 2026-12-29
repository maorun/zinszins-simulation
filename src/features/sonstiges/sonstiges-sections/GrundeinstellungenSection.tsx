import { lazy, useCallback } from 'react'
import type { BenchmarkConfig } from '@domain/benchmark'
import { CollapsibleCategory } from './CollapsibleCategory'
import { ConfigurationSection } from './ConfigurationSection'
import { useGoalsAndInsurance, useSimulationUpdate } from '~/state'

// Lazy load configuration components
const SimulationConfiguration = lazy(() => import('../../planning/SimulationConfiguration'))
const TimeRangeConfiguration = lazy(() => import('../../planning/TimeRangeConfiguration'))
const BenchmarkConfiguration = lazy(() =>
  import('../../return-config/BenchmarkConfiguration').then(m => ({ default: m.BenchmarkConfiguration })),
)

/**
 * Grundeinstellungen Section - Basic configuration settings category
 * Groups together simulation config, time range (Sparphase-Ende), and benchmark comparison
 */
export function GrundeinstellungenSection() {
  const { benchmarkConfig } = useGoalsAndInsurance()
  const update = useSimulationUpdate()
  const setBenchmarkConfig = useCallback(
    (nextConfig: BenchmarkConfig) => update({ benchmarkConfig: nextConfig }),
    [update],
  )

  return (
    <CollapsibleCategory title="Grundeinstellungen" icon="📊" defaultOpen={false} nestingLevel={0} hideable={false}>
      <ConfigurationSection
        Component={SimulationConfiguration}
        hideId="simulation-configuration"
        hideTitle="Simulations-Konfiguration"
      />

      <ConfigurationSection
        Component={TimeRangeConfiguration}
        hideId="time-range-configuration"
        hideTitle="Sparphase-Ende"
      />

      <ConfigurationSection
        Component={BenchmarkConfiguration}
        hideId="benchmark-configuration"
        hideTitle="Benchmark-Vergleich"
        componentProps={{
          benchmarkConfig,
          onBenchmarkConfigChange: setBenchmarkConfig,
          nestingLevel: 1,
        }}
      />
    </CollapsibleCategory>
  )
}
