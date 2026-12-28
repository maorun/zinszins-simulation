import type { WithdrawalResult } from '@domain/withdrawal'
import { HideableSection } from '../../components/ui/hideable-section'
import { useEntnahmeSimulationData } from './hooks/useEntnahmeSimulationData'
import { WithdrawalVariablesCard } from './WithdrawalVariablesCard'
import { EntnahmeSimulationSection } from './EntnahmeSimulationSection'
import { EntnahmeSimulationModals } from './EntnahmeSimulationModals'
import type { SparplanElement } from '@domain/types/sparplan'

export function EntnahmeSimulationsAusgabe({
  startEnd,
  elemente,
  dispatchEnd,
  onWithdrawalResultsChange,
  steuerlast,
  teilfreistellungsquote,
}: {
  startEnd: [number, number]
  elemente: SparplanElement[]
  dispatchEnd: (val: [number, number]) => void
  onWithdrawalResultsChange?: (results: WithdrawalResult | null) => void
  steuerlast: number
  teilfreistellungsquote: number
}) {
  const data = useEntnahmeSimulationData(
    elemente,
    startEnd,
    dispatchEnd,
    onWithdrawalResultsChange,
    steuerlast,
    teilfreistellungsquote,
  )

  return (
    <div className="space-y-4">
      <WithdrawalVariablesCard {...data.withdrawalVariablesProps} />
      <HideableSection id="withdrawal-simulation" title="Entnahme-Simulation" sectionId="withdrawal-planning">
        <EntnahmeSimulationSection
          withdrawalData={data.withdrawalData}
          formValue={data.formValue}
          useComparisonMode={data.useComparisonMode}
          comparisonResults={data.comparisonResults}
          useSegmentedComparisonMode={data.useSegmentedComparisonMode}
          segmentedComparisonResults={data.segmentedComparisonResults}
          onCalculationInfoClick={data.handleCalculationInfoClick}
        />
      </HideableSection>
      <EntnahmeSimulationModals
        showCalculationModal={data.showCalculationModal}
        setShowCalculationModal={data.setShowCalculationModal}
        calculationDetails={data.calculationDetails}
        showVorabpauschaleModal={data.showVorabpauschaleModal}
        setShowVorabpauschaleModal={data.setShowVorabpauschaleModal}
        selectedVorabDetails={data.selectedVorabDetails}
      />
    </div>
  )
}
