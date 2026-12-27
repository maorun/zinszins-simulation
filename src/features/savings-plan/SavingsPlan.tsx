import { SparplanEingabe } from './SparplanEingabe'
import { SparplanSimulationsAusgabe } from './SparplanSimulationsAusgabe'
import { RiskAssessment } from '~/features/risk'
import { ReturnConfiguration } from '~/features/return-config'
import { useSavingsPlan, useSimulationResults, useSimulationUpdate } from '~/state'
import { convertSparplanToElements } from '@domain/sparplan-utils'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '../../components/ui/collapsible-card'

const SavingsPlan = () => {
  const { sparplan, startEnd, simulationAnnual } = useSavingsPlan()
  const { simulationData } = useSimulationResults()
  const update = useSimulationUpdate()

  return (
    <div className="space-y-4">
      <ReturnConfiguration />

      <CollapsibleCard navigationId="savings-plans" navigationTitle="Sparpläne erstellen" navigationIcon="💼">
        <CollapsibleCardHeader>💼 Sparpläne erstellen</CollapsibleCardHeader>
        <CollapsibleCardContent>
          <SparplanEingabe
            dispatch={nextSparplan => {
              update({
                sparplan: nextSparplan,
                sparplanElemente: convertSparplanToElements(nextSparplan, startEnd, simulationAnnual),
              })
            }}
            simulationAnnual={simulationAnnual}
            currentSparplans={sparplan}
          />
        </CollapsibleCardContent>
      </CollapsibleCard>

      {simulationData && (
        <CollapsibleCard navigationId="savings-history" navigationTitle="Sparplan-Verlauf" navigationIcon="📊">
          <CollapsibleCardHeader>📊 Sparplan-Verlauf</CollapsibleCardHeader>
          <CollapsibleCardContent>
            <SparplanSimulationsAusgabe elemente={simulationData.sparplanElements} />

            {/* Risk Assessment with Monte Carlo Analysis moved to collapsible panel */}
            <RiskAssessment phase="savings" />
          </CollapsibleCardContent>
        </CollapsibleCard>
      )}
    </div>
  )
}

export default SavingsPlan
