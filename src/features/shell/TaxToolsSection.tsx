import { useState } from 'react'
import { DEFAULT_PROGRESSIONSVORBEHALT_CONFIG, type ProgressionsvorbehaltConfig } from '@domain/progressionsvorbehalt'
import { useLifePlanning, useTaxConfig } from '~/state'
import { TaxConfiguration } from '~/features/tax'
import { useWithdrawalConfig } from '~/features/withdrawal'
import { InsuranceCostOverview } from '~/features/insurance'
import { PensionComparisonTool, PensionTopUpCard, RuerupVsEtfComparisonCard } from '~/features/pension'
import { FinancialEducationQuiz } from '~/features/education'
import { AccountTypeComparisonCard, RebalancingComparisonCard } from '~/features/comparison'
import { SellingStrategyCard } from '~/features/return-config'
import { SequenceRiskAnalysisCard, TailRiskHedgingCard } from '~/features/risk'
import { ReverseCalculatorCard } from '~/features/planning/ReverseCalculatorCard'
import { ProgressionsvorbehaltConfiguration } from '~/features/sonstiges/ProgressionsvorbehaltConfiguration'
import { ImmobilienSteueroptimierungCard } from '~/features/sonstiges/ImmobilienSteueroptimierungCard'
import { SozialversicherungsOptimierungCard } from '~/features/sonstiges/SozialversicherungsOptimierungCard'
import { PfaendungsfreibetragCard } from '~/features/sonstiges/PfaendungsfreibetragCard'
import { SeveranceCalculatorCard } from '~/features/sonstiges/SeveranceCalculatorCard'

interface TaxToolsProps {
  planningMode?: 'individual' | 'couple'
}

function TaxExtendedComparisonTools() {
  const { steuerlast, teilfreistellungsquote } = useTaxConfig()

  return (
    <>
      <AccountTypeComparisonCard
        kapitalertragsteuer={steuerlast}
        teilfreistellungsquote={teilfreistellungsquote}
      />
      <RebalancingComparisonCard />
      <RuerupVsEtfComparisonCard />
      <ImmobilienSteueroptimierungCard />
      <SellingStrategyCard />
      <ReverseCalculatorCard />
      <SequenceRiskAnalysisCard />
      <SozialversicherungsOptimierungCard />
      <PfaendungsfreibetragCard />
      <TailRiskHedgingCard />
      <SeveranceCalculatorCard />
    </>
  )
}

export function TaxExtendedTools({ planningMode }: TaxToolsProps) {
  const { planningMode: storePlanningMode } = useLifePlanning()
  const { kirchensteuerAktiv, kirchensteuersatz } = useTaxConfig()
  const [progressionsvorbehaltConfig, setProgressionsvorbehaltConfig] =
    useState<ProgressionsvorbehaltConfig>(DEFAULT_PROGRESSIONSVORBEHALT_CONFIG)
  const resolvedPlanningMode = planningMode ?? storePlanningMode

  return (
    <>
      <ProgressionsvorbehaltConfiguration
        config={progressionsvorbehaltConfig}
        onChange={setProgressionsvorbehaltConfig}
        planningMode={resolvedPlanningMode}
        kirchensteuerAktiv={kirchensteuerAktiv}
        kirchensteuersatz={kirchensteuersatz}
      />
      <InsuranceCostOverview />
      <PensionComparisonTool />
      <PensionTopUpCard />
      <FinancialEducationQuiz />
      <TaxExtendedComparisonTools />
    </>
  )
}

export function TaxToolsSection({ planningMode = 'individual' }: TaxToolsProps) {
  const { currentConfig, updateFormValue } = useWithdrawalConfig()

  return (
    <TaxConfiguration
      planningMode={planningMode}
      einkommensteuersatz={currentConfig.formValue.einkommensteuersatz}
      onEinkommensteuersatzChange={v => updateFormValue({ einkommensteuersatz: v })}
    >
      <TaxExtendedTools planningMode={planningMode} />
    </TaxConfiguration>
  )
}
