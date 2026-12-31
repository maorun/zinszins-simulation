import {
  usePerformSimulation,
  useSimulationSetters,
  useSimulationUpdate,
  useTaxConfig,
  useWithdrawalConfig,
} from '~/state'
import { NestingProvider } from '~/lib/nesting-context'
import BasiszinsConfiguration from './BasiszinsConfiguration'
import { useEffect, useMemo, type ReactNode } from 'react'
import { getGrundfreibetragForPlanningMode, isStandardGrundfreibetragValue } from '@domain/steuer'
import { TooltipProvider } from '~/components/ui/tooltip'
import { HideableSection } from '~/components/ui/hideable-section'
import { GrundfreibetragConfiguration } from './tax-config/GrundfreibetragConfiguration'
import { TaxConfigurationCard } from './tax-config/TaxConfigurationCard'
import { TaxLossHarvestingCard } from './TaxLossHarvestingCard'
import { QuarterlyTaxPrepaymentCard } from './QuarterlyTaxPrepaymentCard'
import { SolidaritaetszuschlagCard } from './SolidaritaetszuschlagCard'
import { TaxProgressionVisualization } from './TaxProgressionVisualization'
import { QuellensteuerconfigCard } from './QuellensteuerconfigCard'
import { FreistellungsauftragOptimizer } from './FreistellungsauftragOptimizer'
import { TaxSuggestionsCard } from './TaxSuggestionsCard'
import { PortfolioTeilfreistellungCard } from './tax-config/PortfolioTeilfreistellungCard'
import { KirchensteuerOptimizationCard } from './KirchensteuerOptimizationCard'
import { TaxDeferralCalculatorCard } from './TaxDeferralCalculatorCard'
import { MultiYearLossTrackingDashboard } from './MultiYearLossTrackingDashboard'
import { LossCarryforwardSimulator } from './tax-config/LossCarryforwardSimulator'
import { MultiYearFreibetragOptimizationCard } from './MultiYearFreibetragOptimizationCard'
import { TaxStatementSimulatorCard } from './TaxStatementSimulatorCard'

interface TaxConfigurationProps {
  planningMode?: 'individual' | 'couple'
  einkommensteuersatz?: number
  onEinkommensteuersatzChange?: (value: number) => void
  children?: ReactNode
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
    const { grundfreibetragAktiv, grundfreibetragManuell, grundfreibetragBetrag, setGrundfreibetragBetrag, performSimulation } =
      simulation
    if (
      grundfreibetragAktiv &&
      grundfreibetragManuell &&
      isStandardGrundfreibetragValue(grundfreibetragBetrag) &&
      grundfreibetragBetrag !== recommendedGrundfreibetrag
    ) {
      setGrundfreibetragBetrag(recommendedGrundfreibetrag)
      performSimulation()
    }
  }, [planningMode, recommendedGrundfreibetrag, simulation])
}

const DEFAULT_EINKOMMENSTEUERSATZ = 18

function useTaxConfigurationHandlers(
  planningMode: 'individual' | 'couple',
  recommendedGrundfreibetrag: number,
  simulation: TaxSimulation,
  einkommensteuersatz?: number,
  onEinkommensteuersatzChange?: (value: number) => void,
) {
  const updateSimulation = useSimulationUpdate()
  const { withdrawalConfig } = useWithdrawalConfig()
  const resolvedEinkommensteuersatz =
    einkommensteuersatz ?? withdrawalConfig?.formValue.einkommensteuersatz ?? DEFAULT_EINKOMMENSTEUERSATZ

  useAutoUpdateGrundfreibetrag(planningMode, recommendedGrundfreibetrag, simulation)

  const handleGrundfreibetragAktivChange = (c: boolean) => {
    simulation.setGrundfreibetragAktiv(c)
    // Keep an amount that the user entered. Replace only a standard value.
    if (c && isStandardGrundfreibetragValue(simulation.grundfreibetragBetrag)) {
      simulation.setGrundfreibetragBetrag(recommendedGrundfreibetrag)
    }
    simulation.performSimulation()
  }

  const handleGrundfreibetragBetragChange = (v: number) => {
    simulation.setGrundfreibetragBetrag(v)
    simulation.performSimulation()
  }

  const handleGrundfreibetragManuellChange = (manuell: boolean) => {
    simulation.setGrundfreibetragManuell(manuell)
    // Keep an amount that the user entered. Replace only a standard value that the planning mode can change.
    if (manuell && isStandardGrundfreibetragValue(simulation.grundfreibetragBetrag)) {
      simulation.setGrundfreibetragBetrag(recommendedGrundfreibetrag)
    }
    simulation.performSimulation()
  }

  const handleEinkommensteuersatzChange = (v: number) => {
    if (onEinkommensteuersatzChange) {
      onEinkommensteuersatzChange(v)
    } else if (withdrawalConfig) {
      updateSimulation({
        withdrawalConfig: { ...withdrawalConfig, formValue: { ...withdrawalConfig.formValue, einkommensteuersatz: v } },
      })
    }
    simulation.performSimulation()
  }

  return {
    resolvedEinkommensteuersatz,
    handleGrundfreibetragAktivChange,
    handleGrundfreibetragBetragChange,
    handleGrundfreibetragManuellChange,
    handleEinkommensteuersatzChange,
  }
}

const TaxConfiguration = ({
  planningMode = 'individual',
  einkommensteuersatz,
  onEinkommensteuersatzChange,
  children,
}: TaxConfigurationProps) => {
  const taxConfig = useTaxConfig()
  const setters = useSimulationSetters()
  const performSimulation = usePerformSimulation()
  const simulation = useMemo<TaxSimulation>(
    () => ({ ...taxConfig, ...setters, performSimulation }),
    [taxConfig, setters, performSimulation],
  )
  const recommendedGrundfreibetrag = getGrundfreibetragForPlanningMode(planningMode)
  const handlers = useTaxConfigurationHandlers(
    planningMode,
    recommendedGrundfreibetrag,
    simulation,
    einkommensteuersatz,
    onEinkommensteuersatzChange,
  )

  return (
    <TooltipProvider>
      <NestingProvider level={1}>
        <TaxConfigurationCards
          simulation={simulation}
          einkommensteuersatz={handlers.resolvedEinkommensteuersatz}
          planningMode={planningMode}
          recommendedGrundfreibetrag={recommendedGrundfreibetrag}
          handleGrundfreibetragAktivChange={handlers.handleGrundfreibetragAktivChange}
          handleGrundfreibetragBetragChange={handlers.handleGrundfreibetragBetragChange}
          handleGrundfreibetragManuellChange={handlers.handleGrundfreibetragManuellChange}
          handleEinkommensteuersatzChange={handlers.handleEinkommensteuersatzChange}
        >
          {children}
        </TaxConfigurationCards>
      </NestingProvider>
    </TooltipProvider>
  )
}

interface TaxConfigurationCardsProps {
  simulation: TaxSimulation
  einkommensteuersatz: number
  planningMode: 'individual' | 'couple'
  recommendedGrundfreibetrag: number
  handleGrundfreibetragAktivChange: (c: boolean) => void
  handleGrundfreibetragBetragChange: (v: number) => void
  handleGrundfreibetragManuellChange: (v: boolean) => void
  handleEinkommensteuersatzChange: (v: number) => void
  children?: ReactNode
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

function TaxLossAndPrepaymentCards({ simulation }: { simulation: TaxSimulation }) {
  return (
    <>
      <HideableSection id="tax-loss-harvesting" title="Tax-Loss Harvesting">
        <TaxLossHarvestingCard />
      </HideableSection>
      <HideableSection id="tax-multi-year-loss-tracking" title="Mehrjährige Verlustverrechnung">
        <MultiYearLossTrackingDashboard
          taxRate={simulation.steuerlast}
          startYear={2025}
          endYear={2045}
          initialStockLosses={0}
          initialOtherLosses={0}
        />
      </HideableSection>
      <HideableSection id="tax-loss-carryforward-simulator" title="Verlustvortrags-Simulator">
        <LossCarryforwardSimulator currentYear={new Date().getFullYear()} taxRate={simulation.steuerlast} />
      </HideableSection>
      <HideableSection id="tax-quarterly-prepayment" title="Steuer-Vorauszahlungen">
        <QuarterlyTaxPrepaymentCard />
      </HideableSection>
      <HideableSection id="tax-solidaritaetszuschlag" title="Solidaritätszuschlag">
        <SolidaritaetszuschlagCard />
      </HideableSection>
      <HideableSection id="tax-basiszins" title="Basiszins-Konfiguration">
        <NestingProvider>
          <BasiszinsConfiguration />
        </NestingProvider>
      </HideableSection>
    </>
  )
}

function TaxOptimizationCards({ simulation }: { simulation: TaxSimulation }) {
  return (
    <>
      <TaxStatementSimulatorCard />
      <HideableSection id="tax-kirchensteuer-optimization" title="Kirchensteuer-Optimierung">
        <KirchensteuerOptimizationCard
          kirchensteuerAktiv={simulation.kirchensteuerAktiv}
          kirchensteuersatz={simulation.kirchensteuersatz}
          kapitalertragsteuer={simulation.steuerlast}
          teilfreistellungsquote={simulation.teilfreistellungsquote}
        />
      </HideableSection>
      <HideableSection id="tax-portfolio-teilfreistellung" title="Portfolio-Teilfreistellung">
        <PortfolioTeilfreistellungCard />
      </HideableSection>
      <HideableSection id="tax-deferral-calculator" title="Steuerstundungs-Rechner">
        <TaxDeferralCalculatorCard />
      </HideableSection>
      <HideableSection id="tax-multi-year-freibetrag" title="Mehrjährige Freibetrag-Optimierung">
        <MultiYearFreibetragOptimizationCard />
      </HideableSection>
      <HideableSection id="tax-quellensteuer" title="Ausländische Quellensteuer">
        <QuellensteuerconfigCard />
      </HideableSection>
      <TaxLossAndPrepaymentCards simulation={simulation} />
    </>
  )
}

function TaxConfigurationCards({
  simulation,
  einkommensteuersatz,
  planningMode,
  recommendedGrundfreibetrag,
  handleGrundfreibetragAktivChange,
  handleGrundfreibetragBetragChange,
  handleGrundfreibetragManuellChange,
  handleEinkommensteuersatzChange,
  children,
}: TaxConfigurationCardsProps) {
  return (
    <div className="space-y-4">
      <HideableSection id="tax-configuration-card" title="Steuer-Konfiguration (Basis)">
        <TaxConfigurationCard simulation={simulation} yearToday={new Date().getFullYear()} />
      </HideableSection>
      <HideableSection id="tax-freistellungsauftrag-optimizer" title="Freistellungsauftrag-Optimierung">
        <FreistellungsauftragSection planningMode={planningMode} simulation={simulation} />
      </HideableSection>
      <HideableSection id="tax-grundfreibetrag" title="Grundfreibetrag-Konfiguration">
        <GrundfreibetragConfiguration
          grundfreibetragAktiv={simulation.grundfreibetragAktiv}
          grundfreibetragBetrag={simulation.grundfreibetragBetrag}
          grundfreibetragManuell={simulation.grundfreibetragManuell}
          recommendedGrundfreibetrag={recommendedGrundfreibetrag}
          planningModeLabel={planningMode === 'couple' ? 'Paare' : 'Einzelpersonen'}
          guenstigerPruefungAktiv={simulation.guenstigerPruefungAktiv}
          einkommensteuersatz={einkommensteuersatz}
          onGrundfreibetragAktivChange={handleGrundfreibetragAktivChange}
          onGrundfreibetragBetragChange={handleGrundfreibetragBetragChange}
          onGrundfreibetragManuellChange={handleGrundfreibetragManuellChange}
          onEinkommensteuersatzChange={handleEinkommensteuersatzChange}
        />
      </HideableSection>
      <HideableSection id="tax-progression-visualization" title="Steuerprogression">
        <TaxProgressionVisualization grundfreibetrag={recommendedGrundfreibetrag} />
      </HideableSection>
      <HideableSection id="tax-suggestions" title="Steuer-Optimierungsvorschläge">
        <TaxSuggestionsSection simulation={simulation} planningMode={planningMode} />
      </HideableSection>
      <TaxOptimizationCards simulation={simulation} />
      {children}
    </div>
  )
}

export default TaxConfiguration
