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
const PurchasingPowerCard = lazy(() =>
  import('~/features/visualization/PurchasingPowerCard').then(m => ({ default: m.PurchasingPowerCard })),
)
const ShareUrlCard = lazy(() =>
  import('../../scenarios/ShareUrlCard').then(m => ({ default: m.ShareUrlCard })),
)
const ScenarioDiffCard = lazy(() =>
  import('../../comparison/ScenarioDiffCard').then(m => ({ default: m.ScenarioDiffCard })),
)
const BatchScenarioExportCard = lazy(() =>
  import('~/features/export/BatchScenarioExportCard').then(m => ({ default: m.BatchScenarioExportCard })),
)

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
    <CollapsibleCategory title="Analysen & Werkzeuge" icon="📊" defaultOpen={false} nestingLevel={0} hideable={false}>
      <ConfigurationSection Component={DataExport} hideId="data-export-card" hideTitle="Datenexport" />

      <ConfigurationSection
        Component={CapitalGrowthScenarioComparison}
        hideId="capital-growth-comparison"
        hideTitle="Szenario-Vergleich"
      />

      <ConfigurationSection
        Component={SensitivityAnalysisDisplay}
        hideId="sensitivity-analysis-card"
        hideTitle="Sensitivitätsanalyse"
        componentProps={{ config: sensitivityConfig, returnConfig }}
        condition={hasSimulationData}
      />

      <ConfigurationSection
        Component={ProfileManagement}
        hideId="profile-management-card"
        hideTitle="Profile verwalten"
      />

      <ConfigurationSection
        Component={PurchasingPowerCard}
        hideId="purchasing-power-card"
        hideTitle="Kaufkraft-Zeitverlauf"
      />

      <ConfigurationSection
        Component={ShareUrlCard}
        hideId="share-url-card"
        hideTitle="Konfiguration als Link teilen"
      />

      <ConfigurationSection
        Component={ScenarioDiffCard}
        hideId="scenario-diff-card"
        hideTitle="Szenario-Diff-Vergleich"
      />

      <ConfigurationSection
        Component={BatchScenarioExportCard}
        hideId="batch-scenario-export-card"
        hideTitle="Batch-Szenario-Export"
      />
    </CollapsibleCategory>
  )
}
