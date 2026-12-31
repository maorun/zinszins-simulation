import { useMemo } from 'react'
import { HideableSection } from '../../components/ui/hideable-section'
import SavingsPlan from './SavingsPlan'
import { EmergencyFundSection } from '../planning/emergency-fund/EmergencyFundSection'
import { ScenarioManagement } from '../scenarios/ScenarioManagement'
import { MilestoneTrackerCard, CustomGoalTrackerCard } from '~/features/goals'
import { WohnungsbaupraemieCard } from './WohnungsbaupraemieCard'
import { useCurrentConfiguration } from '../../hooks/useCurrentConfiguration'
import { useLoadSavedScenario } from '../../hooks/useLoadSavedScenario'
import { useSimulationResults } from '~/state'

/**
 * Sparen View - Core savings functionality
 * Includes emergency fund planning and savings plans with return configuration
 */
export function SparenView() {
  const getCurrentConfiguration = useCurrentConfiguration()
  const { handleLoadScenario } = useLoadSavedScenario()
  const { simulationData } = useSimulationResults()

  // Memoize current configuration to avoid unnecessary recalculations on every render
  const currentConfig = useMemo(() => getCurrentConfiguration(), [getCurrentConfiguration])

  return (
    <div className="space-y-4">
      <HideableSection id="scenario-management" title="Szenario-Verwaltung">
        <ScenarioManagement currentConfiguration={currentConfig} onLoadScenario={handleLoadScenario} />
      </HideableSection>

      <HideableSection id="milestone-tracker" title="Finanzielle Meilensteine">
        <MilestoneTrackerCard simulationData={simulationData} />
      </HideableSection>

      <HideableSection id="custom-goal-tracker" title="Individuelle Sparziele">
        <CustomGoalTrackerCard simulationData={simulationData} />
      </HideableSection>

      <HideableSection id="emergency-fund" title="Notgroschen & Liquiditätsreserve">
        <EmergencyFundSection />
      </HideableSection>

      <HideableSection id="wohnungsbaupraemie" title="Wohnungsbauprämie (§ 2 WoPG)">
        <WohnungsbaupraemieCard />
      </HideableSection>

      <SavingsPlan />
    </div>
  )
}
