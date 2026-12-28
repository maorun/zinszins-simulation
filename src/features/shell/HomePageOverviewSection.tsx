import { RefObject } from 'react'
import { EnhancedOverview } from '../planning/EnhancedOverview'
import { RetirementReadinessScore } from '../planning/RetirementReadinessScore'
import { CollapsibleCard, CollapsibleCardHeader, CollapsibleCardContent } from '../../components/ui/collapsible-card'
import { HideableSection } from '../../components/ui/hideable-section'
import {
  useLifePlanning,
  useReturnConfig,
  useSavingsPlan,
  useSimulationResults,
  useTaxConfig,
  useWithdrawalConfig,
} from '~/state'
import { useOverviewYearRanges } from '../../hooks/useOverviewYearRanges'

interface HomePageOverviewSectionProps {
  overviewRef: RefObject<HTMLDivElement | null>
}

export function HomePageOverviewSection({ overviewRef }: HomePageOverviewSectionProps) {
  const { simulationData, withdrawalResults } = useSimulationResults()
  const { startEnd } = useSavingsPlan()
  const { rendite } = useReturnConfig()
  const { steuerlast, teilfreistellungsquote } = useTaxConfig()
  const { withdrawalConfig } = useWithdrawalConfig()
  const { endOfLife } = useLifePlanning()

  const { enhancedSummary, withdrawalEndYear } = useOverviewYearRanges(
    simulationData,
    startEnd,
    withdrawalResults,
    rendite,
    steuerlast,
    teilfreistellungsquote,
    withdrawalConfig,
    endOfLife,
  )

  if (!simulationData) return null

  const planningYears = withdrawalEndYear - (startEnd[0] + 1)

  return (
    <div ref={overviewRef} data-section="overview" className="my-3 sm:my-4 space-y-4">
      <HideableSection id="overview-summary" title="Übersicht" sectionId="simulation-results">
        <EnhancedOverview />
      </HideableSection>

      {/* Retirement-Readiness Score - shown when withdrawal phase is active */}
      {enhancedSummary && withdrawalResults && planningYears > 0 && (
        <CollapsibleCard hideId="retirement-readiness-score" hideTitle="Retirement-Readiness Score" defaultOpen={false}>
          <CollapsibleCardHeader>🎯 Retirement-Readiness Score</CollapsibleCardHeader>
          <CollapsibleCardContent>
            <RetirementReadinessScore
              enhancedSummary={enhancedSummary}
              withdrawalResult={withdrawalResults}
              planningYears={planningYears}
              lifeExpectancy={25}
              nestingLevel={1}
            />
          </CollapsibleCardContent>
        </CollapsibleCard>
      )}
    </div>
  )
}
