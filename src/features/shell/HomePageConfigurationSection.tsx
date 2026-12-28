import { lazy, Suspense } from 'react'
import SimulationParameters from '../planning/SimulationParameters'
import { TaxExtendedTools } from './TaxToolsSection'
import { useWithdrawalConfig } from '~/features/withdrawal'
import { ScenarioLibrary, ScenarioManagement } from '~/features/scenarios'
import { useCurrentConfiguration } from '../../hooks/useCurrentConfiguration'
import { useLoadSavedScenario } from '../../hooks/useLoadSavedScenario'
import { useOptionalDashboardPreferences } from '../../contexts/DashboardPreferencesContext'
import type { FinancialScenario } from '../../data/scenarios'
import { Card, CardContent } from '../../components/ui/card'

// Lazy load large configuration components
const GlobalPlanningConfiguration = lazy(() =>
  import('../planning/GlobalPlanningConfiguration').then(m => ({ default: m.GlobalPlanningConfiguration })),
)
const FinancialGoalsConfiguration = lazy(() => import('../goals/FinancialGoalsConfiguration'))
const EmergencyFundConfiguration = lazy(() => import('../planning/EmergencyFundConfiguration'))
const AlimonyConfiguration = lazy(() => import('../sonstiges/AlimonyConfiguration'))
const GiftTaxPlanningConfiguration = lazy(() => import('../sonstiges/GiftTaxPlanningConfiguration'))
const EigenheimVsMieteComparison = lazy(() =>
  import('../real-estate/EigenheimVsMieteComparison').then(m => ({ default: m.EigenheimVsMieteComparison })),
)
const ProfileManagement = lazy(() => import('../scenarios/ProfileManagement'))
const ScenarioSelector = lazy(() => import('../scenarios/ScenarioSelector'))

/**
 * Loading fallback component
 */
function LoadingCard() {
  return (
    <Card className="mb-3 sm:mb-4">
      <CardContent className="py-4 text-center text-gray-500 text-sm">Lädt Konfiguration...</CardContent>
    </Card>
  )
}

interface HomePageConfigurationSectionProps {
  handleApplyScenario: (scenario: FinancialScenario) => void
  startOfIndependence: number
}

function HomePageLazyConfigurationSections({
  handleApplyScenario,
  startOfIndependence,
  showGlobalPlanning,
  showSpecialEvents,
}: HomePageConfigurationSectionProps & { showGlobalPlanning: boolean; showSpecialEvents: boolean }) {
  return (
    <>
      {/* Global Planning Configuration - Available for all calculations including Vorabpauschale */}
      {showGlobalPlanning && (
        <Suspense fallback={<LoadingCard />}>
          <GlobalPlanningConfiguration startOfIndependence={startOfIndependence} />
        </Suspense>
      )}

      {/* Financial Goals Configuration */}
      <Suspense fallback={<LoadingCard />}>
        <FinancialGoalsConfiguration />
      </Suspense>

      {/* Emergency Fund / Liquidity Reserve Configuration */}
      <Suspense fallback={<LoadingCard />}>
        <EmergencyFundConfiguration />
      </Suspense>

      {/* Alimony / Child Support Configuration */}
      {showSpecialEvents && (
        <>
          <Suspense fallback={<LoadingCard />}>
            <AlimonyConfiguration />
          </Suspense>

          {/* Gift Tax Planning Configuration */}
          <Suspense fallback={<LoadingCard />}>
            <GiftTaxPlanningConfiguration />
          </Suspense>
        </>
      )}

      {/* Eigenheim vs. Miete Comparison */}
      <Suspense fallback={<LoadingCard />}>
        <EigenheimVsMieteComparison />
      </Suspense>

      <Suspense fallback={<LoadingCard />}>
        <ProfileManagement />
      </Suspense>

      <Suspense fallback={<LoadingCard />}>
        <ScenarioSelector onApplyScenario={handleApplyScenario} />
      </Suspense>
    </>
  )
}

/**
 * Configuration section of the HomePage
 * Includes simulation parameters and configuration sections
 */
export function HomePageConfigurationSection({
  handleApplyScenario,
  startOfIndependence,
}: HomePageConfigurationSectionProps) {
  const getCurrentConfiguration = useCurrentConfiguration()
  const { handleLoadScenario } = useLoadSavedScenario()
  const { currentConfig: withdrawalConfig, updateFormValue } = useWithdrawalConfig()
  const prefs = useOptionalDashboardPreferences()
  const currentConfig = getCurrentConfiguration()

  const showGlobalPlanning = prefs ? prefs.isSectionVisible('global-planning') : true
  const showSpecialEvents = prefs ? prefs.isSectionVisible('special-events') : true
  const showTaxConfiguration = prefs ? prefs.isSectionVisible('tax-configuration') : true

  return (
    <>
      <SimulationParameters
        einkommensteuersatz={withdrawalConfig.formValue.einkommensteuersatz}
        onEinkommensteuersatzChange={v => updateFormValue({ einkommensteuersatz: v })}
        taxTools={showTaxConfiguration ? <TaxExtendedTools /> : undefined}
      />

      {/* Scenario Management - Save and Load Configurations */}
      <ScenarioManagement currentConfiguration={currentConfig} onLoadScenario={handleLoadScenario} />

      {/* Scenario Library - Predefined Life Scenarios */}
      <ScenarioLibrary onImportScenario={handleLoadScenario} />

      <HomePageLazyConfigurationSections
        handleApplyScenario={handleApplyScenario}
        startOfIndependence={startOfIndependence}
        showGlobalPlanning={showGlobalPlanning}
        showSpecialEvents={showSpecialEvents}
      />
    </>
  )
}
