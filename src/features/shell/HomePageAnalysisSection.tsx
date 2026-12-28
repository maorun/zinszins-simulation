import { lazy, Suspense } from 'react'
import { useAnalysisConfig } from '../../hooks/useAnalysisConfig'
import { useOptionalDashboardPreferences } from '../../contexts/DashboardPreferencesContext'
import { Card, CardContent } from '../../components/ui/card'

// Lazy load large components for better initial load performance
const DataExport = lazy(() => import('~/features/export/DataExport'))
const SimulationModeSelector = lazy(() => import('../planning/SimulationModeSelector'))
const SensitivityAnalysisDisplay = lazy(() => import('~/features/visualization/SensitivityAnalysisDisplay'))
const PortfolioPerformanceDashboard = lazy(() => import('../return-config/PortfolioPerformanceDashboard').then(m => ({ default: m.PortfolioPerformanceDashboard })))

/**
 * Loading fallback component
 */
function LoadingCard() {
  return (
    <Card className="mb-4">
      <CardContent className="py-8 text-center text-gray-500">Lädt...</CardContent>
    </Card>
  )
}

/**
 * Analysis and export section of the HomePage
 * Includes simulation mode selector, data export, and sensitivity analysis
 */
function AnalysisResultPanels({
  hasSimulationResults,
  showRiskAnalysis,
}: {
  hasSimulationResults: boolean
  showRiskAnalysis: boolean
}) {
  const { returnConfig, sensitivityConfig } = useAnalysisConfig()
  if (!hasSimulationResults) {
    return null
  }

  return (
    <>
      <Suspense fallback={<LoadingCard />}>
        <PortfolioPerformanceDashboard />
      </Suspense>

      {showRiskAnalysis && (
        <Suspense fallback={<LoadingCard />}>
          <SensitivityAnalysisDisplay config={sensitivityConfig} returnConfig={returnConfig} />
        </Suspense>
      )}
    </>
  )
}

export function HomePageAnalysisSection() {
  const { simulationData, sparplanElemente } = useAnalysisConfig()
  const prefs = useOptionalDashboardPreferences()
  const showDataExport = prefs ? prefs.isSectionVisible('data-export') : true
  const showRiskAnalysis = prefs ? prefs.isSectionVisible('risk-analysis') : true
  const hasSimulationResults = Boolean(simulationData && sparplanElemente?.length)

  return (
    <>
      <Suspense fallback={<LoadingCard />}>
        <SimulationModeSelector />
      </Suspense>

      <AnalysisResultPanels hasSimulationResults={hasSimulationResults} showRiskAnalysis={showRiskAnalysis} />

      {showDataExport && (
        <Suspense fallback={<LoadingCard />}>
          <DataExport />
        </Suspense>
      )}
    </>
  )
}
