import { HideableSection } from '../../components/ui/hideable-section'
import { useSavingsPlan, useSimulationResults, useTaxConfig, useLifePlanning, useSimulationUpdate } from '~/state'
import { EntnahmeSimulationsAusgabe } from './EntnahmeSimulationsAusgabe'
import { RiskAssessment } from '~/features/risk'

const WithdrawalPlan = () => {
  const { startEnd } = useSavingsPlan()
  const { simulationData } = useSimulationResults()
  const { steuerlast, teilfreistellungsquote } = useTaxConfig()
  const { endOfLife } = useLifePlanning()
  const update = useSimulationUpdate()

  if (!simulationData) return null

  return (
    <div className="space-y-4">
      <HideableSection
        id="withdrawal-simulation-output"
        title="Entnahme-Verlauf"
        sectionId="withdrawal-planning"
      >
        <EntnahmeSimulationsAusgabe
          startEnd={[startEnd[0], endOfLife]}
          elemente={simulationData.sparplanElements}
          dispatchEnd={val => update({ startEnd: [val[0], endOfLife] })}
          onWithdrawalResultsChange={results => update({ withdrawalResults: results })}
          steuerlast={steuerlast / 100}
          teilfreistellungsquote={teilfreistellungsquote / 100}
        />
      </HideableSection>

      <HideableSection id="withdrawal-risk-assessment" title="Risikoanalyse (Entnahme)" sectionId="risk-analysis">
        <RiskAssessment phase="withdrawal" />
      </HideableSection>
    </div>
  )
}

export default WithdrawalPlan
