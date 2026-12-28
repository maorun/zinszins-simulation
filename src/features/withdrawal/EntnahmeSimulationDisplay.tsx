import type { WithdrawalResult } from '@domain/withdrawal'
import type { WithdrawalFormValue, ComparisonStrategy, SegmentedComparisonStrategy } from '~/infrastructure/storage/config-storage'
import { WithdrawalComparisonDisplay } from './WithdrawalComparisonDisplay'
import { SegmentedWithdrawalComparisonDisplay } from './SegmentedWithdrawalComparisonDisplay'
import { lazy, Suspense, useMemo } from 'react'
import { HideableSection } from '../../components/ui/hideable-section'
import {
  convertWithdrawalResultToSimulationResult,
  hasWithdrawalInflationAdjustedValues,
} from '../../utils/chart-data-converter'
import { CashFlowStatement } from '~/features/visualization'
import { buildWithdrawalCashFlow } from '../../utils/cash-flow'
import { WithdrawalYearCard } from './WithdrawalYearCard'
import { WithdrawalStrategySummary } from './WithdrawalStrategySummary'
import { formatDuration } from '../../utils/duration-formatter'
import { PensionGapAnalysis } from '~/features/pension'
import { calculatePensionGapFromWithdrawal } from '../../utils/pension-gap-converter'
import { createDefaultRetirementLifestyleConfig } from '@domain/pension-gap-analysis'

// Lazy load the InteractiveChart to prevent Recharts from initializing during collapsible mount
const InteractiveChart = lazy(() => import('~/features/visualization/InteractiveChart'))

// Type for segmented comparison results
type SegmentedComparisonResult = {
  strategy: SegmentedComparisonStrategy
  finalCapital: number
  totalWithdrawal: number
  averageAnnualWithdrawal: number
  duration: number | string
  result: WithdrawalResult // Full withdrawal result for detailed analysis
}

// Type for comparison results
type ComparisonResult = {
  strategy: ComparisonStrategy
  finalCapital: number
  totalWithdrawal: number
  averageAnnualWithdrawal: number
  duration: number | string
}

// Type for withdrawal row data in the array
// This is a looser type to accommodate various withdrawal configurations
type WithdrawalRowData = Record<string, unknown> & {
  year: number
  startkapital: number
  endkapital: number
  entnahme: number
  zinsen: number
  bezahlteSteuer: number
  genutzterFreibetrag: number
}

interface EntnahmeSimulationDisplayProps {
  withdrawalData: {
    startingCapital: number
    withdrawalArray: WithdrawalRowData[]
    withdrawalResult: WithdrawalResult
    duration: number | null
  } | null
  formValue: WithdrawalFormValue
  useComparisonMode: boolean
  comparisonResults: ComparisonResult[]
  useSegmentedComparisonMode?: boolean
  segmentedComparisonResults?: SegmentedComparisonResult[]
  onCalculationInfoClick: (explanationType: string, rowData: unknown) => void
}

function NoDataMessage() {
  return (
    <div>
      <p>
        Keine Daten verfügbar. Bitte stelle sicher, dass Sparpläne definiert sind und eine Simulation durchgeführt
        wurde.
      </p>
    </div>
  )
}

function SimulationHeader({
  withdrawalData,
  formValue,
}: {
  withdrawalData: EntnahmeSimulationDisplayProps['withdrawalData']
  formValue: WithdrawalFormValue
}) {
  if (!withdrawalData) return null

  return (
    <HideableSection id="withdrawal-summary" title="Entnahme-Zusammenfassung">
      <div className="mb-5">
        <h4>Entnahme-Simulation</h4>
        <WithdrawalStrategySummary startingCapital={withdrawalData.startingCapital} formValue={formValue} />
        <p>
          <strong>Vermögen reicht für:</strong> {formatDuration(withdrawalData.duration)}
        </p>
      </div>
    </HideableSection>
  )
}

function SimulationChart({ withdrawalResult }: { withdrawalResult: WithdrawalResult }) {
  const cashFlow = useMemo(() => buildWithdrawalCashFlow(withdrawalResult ?? {}), [withdrawalResult])
  if (!withdrawalResult || Object.keys(withdrawalResult).length === 0) return null

  return (
    <div className="mb-6 space-y-6">
      <HideableSection id="withdrawal-chart" title="Entnahme-Diagramm">
        <Suspense
          fallback={
            <div className="flex items-center justify-center p-8 text-muted-foreground">
              <div className="text-center">
                <div className="mb-2">Lade Chart...</div>
                <div className="text-sm">Bereite Visualisierung vor</div>
              </div>
            </div>
          }
        >
          <InteractiveChart
            simulationData={convertWithdrawalResultToSimulationResult(withdrawalResult)}
            showRealValues={hasWithdrawalInflationAdjustedValues(withdrawalResult)}
            className="mb-4"
          />
        </Suspense>
      </HideableSection>
      <HideableSection id="withdrawal-cashflow" title="Cashflow-Übersicht">
        <CashFlowStatement statement={cashFlow} className="mt-6" />
      </HideableSection>
    </div>
  )
}

function WithdrawalYearCards({
  withdrawalData,
  formValue,
  onCalculationInfoClick,
}: {
  withdrawalData: NonNullable<EntnahmeSimulationDisplayProps['withdrawalData']>
  formValue: WithdrawalFormValue
  onCalculationInfoClick: (explanationType: string, rowData: unknown) => void
}) {
  const allYears = withdrawalData.withdrawalArray.map(row => row.year).filter(year => year != null)

  return (
    <HideableSection id="withdrawal-yearly-cards" title="Jahresdetails">
      <div className="flex flex-col gap-4">
        {withdrawalData.withdrawalArray.map((rowData, index) => (
          <WithdrawalYearCard
            key={index}
            rowData={rowData}
            formValue={formValue}
            allYears={allYears}
            onCalculationInfoClick={onCalculationInfoClick}
          />
        ))}
      </div>
    </HideableSection>
  )
}

/**
 * Main display with pension gap analysis
 */
function MainWithdrawalDisplay({
  withdrawalData,
  formValue,
  onCalculationInfoClick,
  pensionGapAnalysis,
}: {
  withdrawalData: NonNullable<EntnahmeSimulationDisplayProps['withdrawalData']>
  formValue: WithdrawalFormValue
  onCalculationInfoClick: (explanationType: string, rowData: unknown) => void
  pensionGapAnalysis: ReturnType<typeof calculatePensionGapFromWithdrawal>
}) {
  return (
    <div>
      <SimulationHeader withdrawalData={withdrawalData} formValue={formValue} />
      <SimulationChart withdrawalResult={withdrawalData.withdrawalResult} />

      {/* Pension Gap Analysis */}
      {pensionGapAnalysis && (
        <div className="mb-6">
          <HideableSection id="withdrawal-pension-gap" title="Rentenlücken-Analyse">
            <PensionGapAnalysis analysisResult={pensionGapAnalysis} showDetailedBreakdown={true} maxYearsToShow={5} />
          </HideableSection>
        </div>
      )}

      <WithdrawalYearCards
        withdrawalData={withdrawalData}
        formValue={formValue}
        onCalculationInfoClick={onCalculationInfoClick}
      />
    </div>
  )
}

export function EntnahmeSimulationDisplay({
  withdrawalData,
  formValue,
  useComparisonMode,
  comparisonResults,
  useSegmentedComparisonMode = false,
  segmentedComparisonResults = [],
  onCalculationInfoClick,
}: EntnahmeSimulationDisplayProps) {
  // Calculate pension gap analysis
  const pensionGapAnalysis = useMemo(() => {
    if (!withdrawalData?.withdrawalResult) return null

    // Note: Currently uses default retirement lifestyle config
    // Future enhancement: Make retirement lifestyle parameters configurable through UI
    // to allow users to customize retirement phase assumptions
    const retirementConfig = createDefaultRetirementLifestyleConfig()

    return calculatePensionGapFromWithdrawal(withdrawalData.withdrawalResult, retirementConfig)
  }, [withdrawalData])

  if (!withdrawalData) {
    return <NoDataMessage />
  }

  if (useSegmentedComparisonMode) {
    return (
      <SegmentedWithdrawalComparisonDisplay
        withdrawalData={withdrawalData}
        segmentedComparisonResults={segmentedComparisonResults}
      />
    )
  }

  if (useComparisonMode) {
    return (
      <WithdrawalComparisonDisplay
        withdrawalData={withdrawalData}
        formValue={formValue}
        comparisonResults={comparisonResults}
      />
    )
  }

  return (
    <MainWithdrawalDisplay
      withdrawalData={withdrawalData}
      formValue={formValue}
      onCalculationInfoClick={onCalculationInfoClick}
      pensionGapAnalysis={pensionGapAnalysis}
    />
  )
}
