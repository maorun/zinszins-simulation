import { HideableSection } from '../../components/ui/hideable-section'
import { SavingsPhaseSection } from './overview/SavingsPhaseSection'
import { WithdrawalPhaseSection } from './overview/WithdrawalPhaseSection'
import {
  useSimulationResults,
  useSavingsPlan,
  useReturnConfig,
  useTaxConfig,
  useWithdrawalConfig,
  useLifePlanning,
} from '~/state'
import { useOverviewYearRanges } from '../../hooks/useOverviewYearRanges'

export function EnhancedOverview() {
  const { simulationData, withdrawalResults } = useSimulationResults()
  const { startEnd } = useSavingsPlan()
  const { rendite } = useReturnConfig()
  const { steuerlast, teilfreistellungsquote } = useTaxConfig()
  const { withdrawalConfig } = useWithdrawalConfig()
  const { endOfLife } = useLifePlanning()

  const { enhancedSummary, savingsStartYear, savingsEndYear, withdrawalEndYear } = useOverviewYearRanges(
    simulationData,
    startEnd,
    withdrawalResults,
    rendite,
    steuerlast,
    teilfreistellungsquote,
    withdrawalConfig,
    endOfLife,
  )

  if (!enhancedSummary || !simulationData) return null

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
      <h3 className="bg-gradient-to-r from-slate-700 to-slate-600 text-white m-0 p-4 sm:p-6 text-lg sm:text-xl font-bold text-center tracking-tight">
        🎯 Finanzübersicht - Schnelle Eckpunkte
      </h3>
      <HideableSection id="overview-savings-phase" title="Ansparphase (Übersicht)">
        <SavingsPhaseSection
          savingsStartYear={savingsStartYear}
          savingsEndYear={savingsEndYear}
          enhancedSummary={enhancedSummary}
        />
      </HideableSection>
      <HideableSection id="overview-withdrawal-phase" title="Entnahmephase (Übersicht)">
        <WithdrawalPhaseSection
          withdrawalStartYear={startEnd[0] + 1}
          withdrawalEndYear={withdrawalEndYear}
          enhancedSummary={enhancedSummary}
        />
      </HideableSection>
    </div>
  )
}
