import { lazy, useMemo } from 'react'
import { HideableSection } from '../../components/ui/hideable-section'
import type { SensitivityAnalysisConfig } from '@domain/sensitivity-analysis'
import type { FinancialScenario } from '../../data/scenarios'
import { TutorialManager } from '~/features/education'
import { HomePageSpecialEvents } from '../shell/HomePageSpecialEvents'
import { BehavioralFinanceInsights, MarketPsychologyIndicators, ThreeDVisualizationCard } from '~/features/visualization'
import { ConfigurationSection } from './sonstiges-sections/ConfigurationSection'
import { GrundeinstellungenSection } from './sonstiges-sections/GrundeinstellungenSection'
import { SteuerKonfigurationSection } from './sonstiges-sections/SteuerKonfigurationSection'
import { PlanningConfigurations } from './sonstiges-sections/PlanningConfigurations'
import { RealEstateConfigurations } from '~/features/real-estate'
import { AnalysenWerkzeugeSection } from './sonstiges-sections/AnalysenWerkzeugeSection'
import { useLifePlanning, useSavingsPlan } from '~/state'
import { convertSparplanElementsToSimulationResult } from '../../utils/chart-data-converter'
import type { ReturnConfiguration } from '@domain/types/returns'

// Lazy load scenario selector
const ScenarioSelector = lazy(() => import('../scenarios/ScenarioSelector'))

interface SonstigesViewProps {
  sensitivityConfig: SensitivityAnalysisConfig
  returnConfig: ReturnConfiguration
  hasSimulationData: boolean
  handleApplyScenario: (scenario: FinancialScenario) => void
  startOfIndependence: number
}

function SonstigesAnalyticsSections({
  sensitivityConfig,
  returnConfig,
  hasSimulationData,
  simulationResult,
}: {
  sensitivityConfig: SensitivityAnalysisConfig
  returnConfig: ReturnConfiguration
  hasSimulationData: boolean
  simulationResult: ReturnType<typeof convertSparplanElementsToSimulationResult>
}) {
  return (
    <>
      <HideableSection id="behavioral-finance-section" title="Behavioral Finance" sectionId="behavioral-finance">
        <BehavioralFinanceInsights />
      </HideableSection>
      <HideableSection id="market-psychology" title="Marktpsychologie-Indikatoren">
        <MarketPsychologyIndicators />
      </HideableSection>
      <HideableSection id="three-d-visualization" title="3D-Visualisierung">
        <ThreeDVisualizationCard simulationResult={simulationResult} />
      </HideableSection>
      <HideableSection id="real-estate-analyses" title="Immobilien-Analysen">
        <RealEstateConfigurations />
      </HideableSection>
      <HideableSection id="analysen-werkzeuge" title="Analysen & Werkzeuge">
        <AnalysenWerkzeugeSection
          sensitivityConfig={sensitivityConfig}
          returnConfig={returnConfig}
          hasSimulationData={hasSimulationData}
        />
      </HideableSection>
    </>
  )
}

export function SonstigesView({
  sensitivityConfig,
  returnConfig,
  hasSimulationData,
  handleApplyScenario,
  startOfIndependence,
}: SonstigesViewProps) {
  const { planningMode } = useLifePlanning()
  const { sparplanElemente } = useSavingsPlan()

  const simulationResult = useMemo(
    () => convertSparplanElementsToSimulationResult(sparplanElemente),
    [sparplanElemente],
  )

  return (
    <div className="space-y-4">
      <HideableSection id="tutorials" title="Interaktive Tutorials">
        <TutorialManager />
      </HideableSection>
      <HideableSection id="special-events-section" title="Besondere Ereignisse" sectionId="special-events">
        <HomePageSpecialEvents />
      </HideableSection>
      <HideableSection id="scenario-selector" title="Was-wäre-wenn Szenario">
        <ConfigurationSection Component={ScenarioSelector} componentProps={{ onApplyScenario: handleApplyScenario }} />
      </HideableSection>
      <HideableSection id="grundeinstellungen" title="Grundeinstellungen">
        <GrundeinstellungenSection />
      </HideableSection>
      <HideableSection id="steuer-konfiguration-section" title="Steuer-Konfiguration" sectionId="tax-configuration">
        <SteuerKonfigurationSection planningMode={planningMode} />
      </HideableSection>
      <HideableSection id="planning-configurations" title="Finanzplanung & Lebenssituationen" sectionId="global-planning">
        <PlanningConfigurations startOfIndependence={startOfIndependence} />
      </HideableSection>
      <SonstigesAnalyticsSections
        sensitivityConfig={sensitivityConfig}
        returnConfig={returnConfig}
        hasSimulationData={hasSimulationData}
        simulationResult={simulationResult}
      />
    </div>
  )
}
