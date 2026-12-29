import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '../../components/ui/collapsible-card'
import { HideableSection } from '../../components/ui/hideable-section'
import { useRiskAssessmentData } from './hooks/useRiskAssessmentData'
import { RiskMetricsContainer } from './RiskMetricsContainer'
import { RiskEventConfiguration } from './RiskEventConfiguration'
import { RiskAnalysisPanels } from './RiskAnalysisPanels'
import type { RandomReturnConfig } from '@domain/types/returns'

interface RiskAssessmentProps {
  phase: 'savings' | 'withdrawal'
  config?: RandomReturnConfig
}

interface RiskAssessmentSectionsProps {
  phase: 'savings' | 'withdrawal'
  phaseTitle: string
  returnMode: string
  riskConfig: ReturnType<typeof useRiskAssessmentData>['riskConfig']
  portfolioData: ReturnType<typeof useRiskAssessmentData>['portfolioData']
  riskMetrics: ReturnType<typeof useRiskAssessmentData>['riskMetrics']
  hasRiskData: boolean
  simulationStartYear: number
  blackSwanReturns: ReturnType<typeof useRiskAssessmentData>['blackSwanReturns']
  blackSwanEventName: ReturnType<typeof useRiskAssessmentData>['blackSwanEventName']
  handleBlackSwanChange: ReturnType<typeof useRiskAssessmentData>['handleBlackSwanChange']
  handleInflationScenarioChange: ReturnType<typeof useRiskAssessmentData>['handleInflationScenarioChange']
  latestPortfolioValue: number
}

function RiskAssessmentSections({
  phase,
  phaseTitle,
  returnMode,
  riskConfig,
  portfolioData,
  riskMetrics,
  hasRiskData,
  simulationStartYear,
  blackSwanReturns,
  blackSwanEventName,
  handleBlackSwanChange,
  handleInflationScenarioChange,
  latestPortfolioValue,
}: RiskAssessmentSectionsProps) {
  return (
    <div className="space-y-4">
      <HideableSection id={`risk-metrics-${phase}`} title={`Risikokennzahlen (${phaseTitle})`}>
        <RiskMetricsContainer
          riskMetrics={riskMetrics}
          portfolioDataLength={portfolioData.values.length}
          showFixedReturnNotice={returnMode === 'fixed'}
          portfolioValue={latestPortfolioValue}
        />
      </HideableSection>
      <HideableSection id={`risk-events-${phase}`} title={`Risikoszenarien (${phaseTitle})`}>
        <RiskEventConfiguration
          simulationStartYear={simulationStartYear}
          onBlackSwanChange={handleBlackSwanChange}
          onInflationScenarioChange={handleInflationScenarioChange}
        />
      </HideableSection>
      <HideableSection id={`risk-panels-${phase}`} title={`Risikoanalysen (${phaseTitle})`}>
        <RiskAnalysisPanels
          riskConfig={riskConfig}
          phaseTitle={phaseTitle}
          blackSwanReturns={blackSwanReturns}
          blackSwanEventName={blackSwanEventName}
          riskMetrics={riskMetrics}
          portfolioData={portfolioData}
          hasRiskData={hasRiskData}
        />
      </HideableSection>
    </div>
  )
}

function RiskAssessment({ phase, config }: RiskAssessmentProps) {
  const {
    simulationData,
    returnMode,
    riskConfig,
    portfolioData,
    riskMetrics,
    hasRiskData,
    phaseTitle,
    simulationStartYear,
    blackSwanReturns,
    blackSwanEventName,
    handleBlackSwanChange,
    handleInflationScenarioChange,
  } = useRiskAssessmentData({ phase, config })

  if (!simulationData) return null

  const latestPortfolioValue =
    portfolioData.values.length > 0 ? portfolioData.values[portfolioData.values.length - 1] : 0

  return (
    <CollapsibleCard hideable={false}>
      <CollapsibleCardHeader>🎯 Risikobewertung - {phaseTitle}</CollapsibleCardHeader>
      <CollapsibleCardContent>
        <RiskAssessmentSections
          phase={phase}
          phaseTitle={phaseTitle}
          returnMode={returnMode}
          riskConfig={riskConfig}
          portfolioData={portfolioData}
          riskMetrics={riskMetrics}
          hasRiskData={hasRiskData}
          simulationStartYear={simulationStartYear}
          blackSwanReturns={blackSwanReturns}
          blackSwanEventName={blackSwanEventName}
          handleBlackSwanChange={handleBlackSwanChange}
          handleInflationScenarioChange={handleInflationScenarioChange}
          latestPortfolioValue={latestPortfolioValue}
        />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}

export default RiskAssessment
