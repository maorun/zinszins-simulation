import { usePerformSimulation, useSimulationSetters, useTaxConfig } from '~/state'
import { NestingProvider } from '~/lib/nesting-context'
import BasiszinsConfiguration from './BasiszinsConfiguration'
import { useEffect, useMemo, useState } from 'react'
import { getGrundfreibetragForPlanningMode, isStandardGrundfreibetragValue } from '@domain/steuer'
import { TooltipProvider } from '~/components/ui/tooltip'
import { GrundfreibetragConfiguration } from './tax-config/GrundfreibetragConfiguration'
import { TaxConfigurationCard } from './tax-config/TaxConfigurationCard'
import { TaxLossHarvestingCard } from './TaxLossHarvestingCard'
import { QuarterlyTaxPrepaymentCard } from './QuarterlyTaxPrepaymentCard'
import { PfaendungsfreibetragCard } from '~/features/sonstiges/PfaendungsfreibetragCard'
import { SequenceRiskAnalysisCard, TailRiskHedgingCard } from '~/features/risk'
import { SolidaritaetszuschlagCard } from './SolidaritaetszuschlagCard'
import { SeveranceCalculatorCard } from '~/features/sonstiges/SeveranceCalculatorCard'
import { ReverseCalculatorCard } from '~/features/planning/ReverseCalculatorCard'
import { useWithdrawalConfig } from '~/features/withdrawal/hooks/useWithdrawalConfig'
import { ProgressionsvorbehaltConfiguration } from '~/features/sonstiges/ProgressionsvorbehaltConfiguration'
import { DEFAULT_PROGRESSIONSVORBEHALT_CONFIG, type ProgressionsvorbehaltConfig } from '@domain/progressionsvorbehalt'
import { TaxProgressionVisualization } from './TaxProgressionVisualization'
import { InsuranceCostOverview } from '~/features/insurance/InsuranceCostOverview'
import { PensionComparisonTool, PensionTopUpCard, RuerupVsEtfComparisonCard } from '~/features/pension'
import { QuellensteuerconfigCard } from './QuellensteuerconfigCard'
import { FreistellungsauftragOptimizer } from './FreistellungsauftragOptimizer'
import { TaxSuggestionsCard } from './TaxSuggestionsCard'
import { PortfolioTeilfreistellungCard } from './tax-config/PortfolioTeilfreistellungCard'
import { SozialversicherungsOptimierungCard } from '~/features/sonstiges/SozialversicherungsOptimierungCard'
import { KirchensteuerOptimizationCard } from './KirchensteuerOptimizationCard'
import { AccountTypeComparisonCard, RebalancingComparisonCard } from '~/features/comparison'
import { TaxDeferralCalculatorCard } from './TaxDeferralCalculatorCard'
import { MultiYearLossTrackingDashboard } from './MultiYearLossTrackingDashboard'
import { LossCarryforwardSimulator } from './tax-config/LossCarryforwardSimulator'
import { ImmobilienSteueroptimierungCard } from '~/features/sonstiges/ImmobilienSteueroptimierungCard'
import { SellingStrategyCard } from '~/features/return-config'
import { MultiYearFreibetragOptimizationCard } from './MultiYearFreibetragOptimizationCard'
import { FinancialEducationQuiz } from '~/features/education'
import { TaxStatementSimulatorCard } from './TaxStatementSimulatorCard'

interface TaxConfigurationProps {
  planningMode?: 'individual' | 'couple'
}

type TaxSimulation = ReturnType<typeof useTaxConfig> &
  ReturnType<typeof useSimulationSetters> & {
    performSimulation: ReturnType<typeof usePerformSimulation>
  }

function useAutoUpdateGrundfreibetrag(
  planningMode: 'individual' | 'couple',
  recommendedGrundfreibetrag: number,
  simulation: TaxSimulation,
) {
  useEffect(() => {
    const { grundfreibetragAktiv, grundfreibetragBetrag, setGrundfreibetragBetrag, performSimulation } = simulation
    if (
      grundfreibetragAktiv &&
      isStandardGrundfreibetragValue(grundfreibetragBetrag) &&
      grundfreibetragBetrag !== recommendedGrundfreibetrag
    ) {
      setGrundfreibetragBetrag(recommendedGrundfreibetrag)
      performSimulation()
    }
  }, [planningMode, recommendedGrundfreibetrag, simulation])
}

const TaxConfiguration = ({ planningMode = 'individual' }: TaxConfigurationProps) => {
  const taxConfig = useTaxConfig()
  const setters = useSimulationSetters()
  const performSimulation = usePerformSimulation()
  const simulation = useMemo<TaxSimulation>(
    () => ({ ...taxConfig, ...setters, performSimulation }),
    [taxConfig, setters, performSimulation],
  )
  const { currentConfig, updateFormValue } = useWithdrawalConfig()
  const recommendedGrundfreibetrag = getGrundfreibetragForPlanningMode(planningMode)
  const [progressionsvorbehaltConfig, setProgressionsvorbehaltConfig] =
    useState<ProgressionsvorbehaltConfig>(DEFAULT_PROGRESSIONSVORBEHALT_CONFIG)

  useAutoUpdateGrundfreibetrag(planningMode, recommendedGrundfreibetrag, simulation)

  const handleGrundfreibetragAktivChange = (c: boolean) => {
    simulation.setGrundfreibetragAktiv(c)
    if (c) simulation.setGrundfreibetragBetrag(recommendedGrundfreibetrag)
    simulation.performSimulation()
  }

  const handleGrundfreibetragBetragChange = (v: number) => {
    simulation.setGrundfreibetragBetrag(v)
    simulation.performSimulation()
  }

  const handleEinkommensteuersatzChange = (v: number) => {
    updateFormValue({ einkommensteuersatz: v })
    simulation.performSimulation()
  }

  return (
    <TooltipProvider>
      <NestingProvider level={1}>
        <TaxConfigurationCards
          simulation={simulation}
          currentConfig={currentConfig}
          planningMode={planningMode}
          recommendedGrundfreibetrag={recommendedGrundfreibetrag}
          progressionsvorbehaltConfig={progressionsvorbehaltConfig}
          setProgressionsvorbehaltConfig={setProgressionsvorbehaltConfig}
          handleGrundfreibetragAktivChange={handleGrundfreibetragAktivChange}
          handleGrundfreibetragBetragChange={handleGrundfreibetragBetragChange}
          handleEinkommensteuersatzChange={handleEinkommensteuersatzChange}
        />
      </NestingProvider>
    </TooltipProvider>
  )
}

interface TaxConfigurationCardsProps {
  simulation: TaxSimulation
  currentConfig: ReturnType<typeof useWithdrawalConfig>['currentConfig']
  planningMode: 'individual' | 'couple'
  recommendedGrundfreibetrag: number
  progressionsvorbehaltConfig: ProgressionsvorbehaltConfig
  setProgressionsvorbehaltConfig: (config: ProgressionsvorbehaltConfig) => void
  handleGrundfreibetragAktivChange: (c: boolean) => void
  handleGrundfreibetragBetragChange: (v: number) => void
  handleEinkommensteuersatzChange: (v: number) => void
}

const NO_ACCOUNTS: Array<import('@domain/freistellungsauftrag-optimization').BankAccount> = []

function getTotalFreibetrag(planningMode: 'individual' | 'couple'): number {
  return planningMode === 'couple' ? 2000 : 1000
}

function FreistellungsauftragSection({
  planningMode,
  simulation,
}: {
  planningMode: 'individual' | 'couple'
  simulation: TaxSimulation
}) {
  const totalFreibetrag = getTotalFreibetrag(planningMode)

  const handleAccountsChange = (accounts: Array<import('@domain/freistellungsauftrag-optimization').BankAccount>) => {
    if (simulation.setFreistellungsauftragAccounts) {
      simulation.setFreistellungsauftragAccounts(accounts)
    }
  }

  return (
    <FreistellungsauftragOptimizer
      totalFreibetrag={totalFreibetrag}
      accounts={simulation.freistellungsauftragAccounts || []}
      onAccountsChange={handleAccountsChange}
      steuerlast={simulation.steuerlast}
      teilfreistellungsquote={simulation.teilfreistellungsquote}
    />
  )
}

function TaxSuggestionsSection({
  simulation,
  planningMode,
}: {
  simulation: TaxSimulation
  planningMode: 'individual' | 'couple'
}) {
  return (
    <TaxSuggestionsCard
      totalFreibetrag={getTotalFreibetrag(planningMode)}
      accounts={simulation.freistellungsauftragAccounts || NO_ACCOUNTS}
      steuerlast={simulation.steuerlast}
      teilfreistellungsquote={simulation.teilfreistellungsquote}
    />
  )
}

function TaxOptimizationCards({ simulation }: { simulation: TaxSimulation }) {
  return (
    <>
      <TaxStatementSimulatorCard />
      <AccountTypeComparisonCard
        kapitalertragsteuer={simulation.steuerlast}
        teilfreistellungsquote={simulation.teilfreistellungsquote}
      />
      <KirchensteuerOptimizationCard
        kirchensteuerAktiv={simulation.kirchensteuerAktiv}
        kirchensteuersatz={simulation.kirchensteuersatz}
        kapitalertragsteuer={simulation.steuerlast}
        teilfreistellungsquote={simulation.teilfreistellungsquote}
      />
      <PortfolioTeilfreistellungCard />
      <RebalancingComparisonCard />
      <TaxDeferralCalculatorCard />
      <RuerupVsEtfComparisonCard />
      <MultiYearFreibetragOptimizationCard />
      <ImmobilienSteueroptimierungCard />
      <SellingStrategyCard />
      <QuellensteuerconfigCard />
      <ReverseCalculatorCard />
      <SequenceRiskAnalysisCard />
      <TaxLossHarvestingCard />
      <SozialversicherungsOptimierungCard />
      {/* Multi-Year Loss Tracking Dashboard */}
      <MultiYearLossTrackingDashboard
        taxRate={simulation.steuerlast}
        startYear={2025}
        endYear={2045}
        initialStockLosses={0}
        initialOtherLosses={0}
      />
      {/* Extended Loss Carryforward Strategy Simulator */}
      <LossCarryforwardSimulator currentYear={new Date().getFullYear()} taxRate={simulation.steuerlast} />
      <QuarterlyTaxPrepaymentCard />
      <PfaendungsfreibetragCard />
      <TailRiskHedgingCard />
      <SeveranceCalculatorCard />
      <SolidaritaetszuschlagCard />
      <NestingProvider>
        <BasiszinsConfiguration />
      </NestingProvider>
    </>
  )
}

function TaxConfigurationCards({
  simulation,
  currentConfig,
  planningMode,
  recommendedGrundfreibetrag,
  progressionsvorbehaltConfig,
  setProgressionsvorbehaltConfig,
  handleGrundfreibetragAktivChange,
  handleGrundfreibetragBetragChange,
  handleEinkommensteuersatzChange,
}: TaxConfigurationCardsProps) {
  return (
    <div className="space-y-4">
      <TaxConfigurationCard simulation={simulation} yearToday={new Date().getFullYear()} />
      <FreistellungsauftragSection planningMode={planningMode} simulation={simulation} />
      <GrundfreibetragConfiguration
        grundfreibetragAktiv={simulation.grundfreibetragAktiv}
        grundfreibetragBetrag={simulation.grundfreibetragBetrag}
        recommendedGrundfreibetrag={recommendedGrundfreibetrag}
        planningModeLabel={planningMode === 'couple' ? 'Paare' : 'Einzelpersonen'}
        guenstigerPruefungAktiv={simulation.guenstigerPruefungAktiv}
        einkommensteuersatz={currentConfig.formValue.einkommensteuersatz}
        onGrundfreibetragAktivChange={handleGrundfreibetragAktivChange}
        onGrundfreibetragBetragChange={handleGrundfreibetragBetragChange}
        onEinkommensteuersatzChange={handleEinkommensteuersatzChange}
      />
      <TaxProgressionVisualization grundfreibetrag={recommendedGrundfreibetrag} />
      <ProgressionsvorbehaltConfiguration
        config={progressionsvorbehaltConfig}
        onChange={setProgressionsvorbehaltConfig}
        planningMode={planningMode}
        kirchensteuerAktiv={simulation.kirchensteuerAktiv}
        kirchensteuersatz={simulation.kirchensteuersatz}
      />
      <InsuranceCostOverview />
      <PensionComparisonTool />
      <PensionTopUpCard />
      <FinancialEducationQuiz />
      <TaxSuggestionsSection simulation={simulation} planningMode={planningMode} />
      <TaxOptimizationCards simulation={simulation} />
    </div>
  )
}

export default TaxConfiguration
