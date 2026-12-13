import { lazy } from 'react'
import { CollapsibleCategory } from './CollapsibleCategory'
import { ConfigurationSection } from './ConfigurationSection'
import type { SensitivityAnalysisConfig } from '@domain/sensitivity-analysis'
import type { ReturnConfiguration } from '@domain/types/returns'

// Lazy load analysis and tool components
const DataExport = lazy(() => import('~/features/export/DataExport'))
const SensitivityAnalysisDisplay = lazy(() => import('~/features/visualization/SensitivityAnalysisDisplay'))
const ProfileManagement = lazy(() => import('../../scenarios/ProfileManagement'))
const CapitalGrowthScenarioComparison = lazy(() => import('../../comparison/CapitalGrowthScenarioComparison').then(m => ({ default: m.CapitalGrowthScenarioComparison })))

interface AnalysenWerkzeugeSectionProps {
  sensitivityConfig: SensitivityAnalysisConfig
  returnConfig: ReturnConfiguration
  hasSimulationData: boolean
}

/**
 * Analysen & Werkzeuge Section - Analysis and tools category
 * Groups together export functionality, sensitivity analysis, and profile management
 */
export function AnalysenWerkzeugeSection({
  sensitivityConfig,
  returnConfig,
  hasSimulationData,
}: AnalysenWerkzeugeSectionProps) {
  return (
    <CollapsibleCategory title="Analysen & Werkzeuge" icon="📊" defaultOpen={false} nestingLevel={0}>
      {/* 📤 Export */}
      <ConfigurationSection Component={DataExport} />

      {/* 📊 Kapitalwertentwicklungs-Szenario-Vergleich */}
      <ConfigurationSection Component={CapitalGrowthScenarioComparison} />

      {/* 📊 Sensitivitätsanalyse */}
      <ConfigurationSection
        Component={SensitivityAnalysisDisplay}
        componentProps={{ config: sensitivityConfig, returnConfig }}
        condition={hasSimulationData}
      />

      {/* 👤 Profile verwalten */}
      <ConfigurationSection Component={ProfileManagement} />
    </CollapsibleCategory>
  )
}
