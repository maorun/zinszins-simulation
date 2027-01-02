import { useState } from 'react'
import { HideableSection } from '../../components/ui/hideable-section'
import { DEFAULT_PROGRESSIONSVORBEHALT_CONFIG, type ProgressionsvorbehaltConfig } from '@domain/progressionsvorbehalt'
import { useLifePlanning, useTaxConfig } from '~/state'
import { ChildcareTaxReliefCard, ForeignWithholdingDragCard, FreibetragStepUpCard, GoldEtcTaxCard, KinderfreibetragCard, KirchensteuerKappungCard, NvBescheinigungCard, PreciousMetalsCostCard, SplittingComparisonCard, StiftungDeductionCard, TaxConfiguration, TaxRateBreakdownCard, VorabpauschaleLiquidityCard } from '~/features/tax'
import { BridgePhaseCard, RollingRetirementWindowsCard, useWithdrawalConfig } from '~/features/withdrawal'
import { CareGradeGapCard, FamilyCoInsuranceCard, InsuranceCostOverview, PkvEntlastungCard } from '~/features/insurance'
import { FlexirenteCard, PensionComparisonTool, PensionDeductionOffsetCard, PensionThreeWayComparisonCard, PensionTopUpCard, RiesterClawbackCard, RuerupVsEtfComparisonCard } from '~/features/pension'
import { FinancialEducationQuiz } from '~/features/education'
import { AccountTypeComparisonCard, BafoegRepaymentCard, BavBreakevenCard, EtfDistributionComparisonCard, FeeComparisonCard, LumpSumVsDcaCard, RebalancingBandComparisonCard, RebalancingComparisonCard, RiesterExitComparisonCard } from '~/features/comparison'
import { CashflowRebalancingCard, EtfTrackingDifferenceCard, SellingStrategyCard } from '~/features/return-config'
import { SequenceRiskAnalysisCard, TailRiskHedgingCard } from '~/features/risk'
import { ReverseCalculatorCard } from '~/features/planning/ReverseCalculatorCard'
import { CompanyCarEtfCard, ParentalLeaveCatchupCard } from '~/features/savings-plan'
import { BulletVsAnnuityLoanCard } from '~/features/real-estate'
import { ProgressionsvorbehaltConfiguration } from '~/features/sonstiges/ProgressionsvorbehaltConfiguration'
import { ImmobilienSteueroptimierungCard } from '~/features/sonstiges/ImmobilienSteueroptimierungCard'
import { SozialversicherungsOptimierungCard } from '~/features/sonstiges/SozialversicherungsOptimierungCard'
import { PfaendungsfreibetragCard } from '~/features/sonstiges/PfaendungsfreibetragCard'
import { SeveranceCalculatorCard } from '~/features/sonstiges/SeveranceCalculatorCard'

interface TaxToolsProps {
  planningMode?: 'individual' | 'couple'
}

function TaxAdditionalComparisonTools() {
  return (
    <>
      <HideableSection id="tax-gold-etc" title="Gold- & ETC-Haltefrist">
        <GoldEtcTaxCard />
      </HideableSection>
      <HideableSection id="tax-kinderfreibetrag" title="Kindergeld vs. Kinderfreibetrag">
        <KinderfreibetragCard />
      </HideableSection>
      <HideableSection id="tax-vorabpauschale-liquidity" title="Vorabpauschale Januar-Liquidität">
        <VorabpauschaleLiquidityCard />
      </HideableSection>
      <HideableSection id="tax-rate-breakdown" title="Abgeltungsteuer, SolZ & Kirchensteuer">
        <TaxRateBreakdownCard />
      </HideableSection>
      <HideableSection id="return-cashflow-rebalancing" title="Cashflow-Rebalancing">
        <CashflowRebalancingCard />
      </HideableSection>
      <HideableSection id="comparison-lump-sum-vs-dca" title="Einmalanlage vs. Sparplan-Staffelung">
        <LumpSumVsDcaCard />
      </HideableSection>
      <HideableSection id="comparison-broker-fees" title="Depot- & Ordergebühren-Vergleich">
        <FeeComparisonCard />
      </HideableSection>
      <HideableSection id="withdrawal-bridge-phase" title="Vorruhestand-Überbrückungsphase">
        <BridgePhaseCard />
      </HideableSection>
      <HideableSection id="pension-three-way-comparison" title="Riester vs. Rürup vs. bAV vs. ETF">
        <PensionThreeWayComparisonCard />
      </HideableSection>
      <HideableSection id="insurance-family-coinsurance" title="GKV-Familienversicherung-Prüfer">
        <FamilyCoInsuranceCard />
      </HideableSection>
      <TaxRetirementAndInsuranceTools />
    </>
  )
}

function TaxRetirementAndInsuranceTools() {
  return (
    <>
      <HideableSection id="insurance-pkv-entlastung" title="PKV Altersrückstellungen & Beitragsentlastung">
        <PkvEntlastungCard />
      </HideableSection>
      <HideableSection id="etf-tracking-difference" title="ETF-Replikation & Tracking-Difference">
        <EtfTrackingDifferenceCard />
      </HideableSection>
      <HideableSection id="pension-flexirente" title="Flexirente & Rentenaufschub (§ 77 SGB VI)">
        <FlexirenteCard />
      </HideableSection>
      <HideableSection id="pension-riester-clawback" title="Riester-Kündigung & Rückforderung (§ 93 EStG)">
        <RiesterClawbackCard />
      </HideableSection>
      <HideableSection id="bav-breakeven" title="bAV Arbeitgeberzuschuss-Breakeven (§ 1a BetrAVG)">
        <BavBreakevenCard />
      </HideableSection>
      <HideableSection id="tax-splitting-comparison" title="Ehegattensplitting vs. Einzelveranlagung">
        <SplittingComparisonCard />
      </HideableSection>
      <HideableSection id="pension-deduction-offset" title="Rentenabschlags-Ausgleich (§ 187a SGB VI)">
        <PensionDeductionOffsetCard />
      </HideableSection>
      <HideableSection id="tax-childcare-relief" title="Kinderbetreuungskosten & Spar-Boost (§ 10 EStG)">
        <ChildcareTaxReliefCard />
      </HideableSection>
      <HideableSection id="tax-freibetrag-step-up" title="Jahresend-Sparer-Pauschbetrag-Optimierer">
        <FreibetragStepUpCard />
      </HideableSection>
      <HideableSection id="comparison-riester-exit" title="Riester: Fortführen vs. Beitragsfrei vs. Kündigung">
        <RiesterExitComparisonCard />
      </HideableSection>
      <HideableSection id="insurance-care-grade-gap" title="Pflegegrad 1–5 Pflegelücken-Rechner">
        <CareGradeGapCard />
      </HideableSection>
      <HideableSection id="comparison-etf-distribution" title="Thesaurierend vs. Ausschüttend (Vorabpauschale)">
        <EtfDistributionComparisonCard />
      </HideableSection>
      <HideableSection id="withdrawal-rolling-windows" title="Historische Entnahme-Startjahre (Rollierende Fenster)">
        <RollingRetirementWindowsCard />
      </HideableSection>
      <HideableSection id="tax-nv-bescheinigung" title="NV-Bescheinigung (§ 44a Abs. 2 EStG)">
        <NvBescheinigungCard />
      </HideableSection>
      <TaxAdvancedPlanningTools />
    </>
  )
}

function TaxAdvancedPlanningTools() {
  return (
    <>
      <HideableSection id="savings-parental-leave-catchup" title="Elternzeit-Sparpause & Aufholrechner">
        <ParentalLeaveCatchupCard />
      </HideableSection>
      <HideableSection id="comparison-bafoeg-repayment" title="BAföG-Vorzeitige Rückzahlung vs. ETF">
        <BafoegRepaymentCard />
      </HideableSection>
      <HideableSection id="real-estate-bullet-vs-annuity" title="Annuitätendarlehen vs. Endfälliges Darlehen + ETF">
        <BulletVsAnnuityLoanCard />
      </HideableSection>
      <HideableSection id="tax-precious-metals-cost" title="Edelmetall-Kostenrechner">
        <PreciousMetalsCostCard />
      </HideableSection>
      <HideableSection id="comparison-rebalancing-band" title="Toleranzband- vs. Kalender-Rebalancing">
        <RebalancingBandComparisonCard />
      </HideableSection>
      <TaxEndowmentAndRemainingTools />
    </>
  )
}

function TaxEndowmentAndRemainingTools() {
  return (
    <>
      <HideableSection id="tax-stiftung-deduction" title="Stiftungs-Vermögensstock-Planer (§ 10b Abs. 1a EStG)">
        <StiftungDeductionCard />
      </HideableSection>
      <HideableSection id="savings-company-car-etf" title="Dienstwagen 1 % vs. 0,25 % E-Auto → ETF">
        <CompanyCarEtfCard />
      </HideableSection>
      <HideableSection id="tax-foreign-withholding-drag" title="Ausländische Quellensteuer & Anrechnungs-Drag">
        <ForeignWithholdingDragCard />
      </HideableSection>
      <HideableSection id="tax-kirchensteuer-kappung" title="Kirchensteuer-Kappung nach Bundesland">
        <KirchensteuerKappungCard />
      </HideableSection>
    </>
  )
}

function TaxExtendedComparisonTools() {
  const { steuerlast, teilfreistellungsquote } = useTaxConfig()

  return (
    <>
      <HideableSection id="tax-account-type-comparison" title="Einzel- vs. Gemeinschaftsdepot">
        <AccountTypeComparisonCard
          kapitalertragsteuer={steuerlast}
          teilfreistellungsquote={teilfreistellungsquote}
        />
      </HideableSection>
      <HideableSection id="tax-rebalancing-comparison" title="Rebalancing-Vergleich">
        <RebalancingComparisonCard />
      </HideableSection>
      <HideableSection id="tax-ruerup-vs-etf" title="Rürup vs. ETF Vergleich">
        <RuerupVsEtfComparisonCard />
      </HideableSection>
      <HideableSection id="tax-immobilien-optimierung" title="Immobilien-Steueroptimierung">
        <ImmobilienSteueroptimierungCard />
      </HideableSection>
      <HideableSection id="tax-selling-strategy" title="Verkaufsstrategie">
        <SellingStrategyCard />
      </HideableSection>
      <HideableSection id="tax-reverse-calculator" title="Rückwärtsrechner">
        <ReverseCalculatorCard />
      </HideableSection>
      <HideableSection id="tax-sequence-risk" title="Sequenzrisiko-Analyse">
        <SequenceRiskAnalysisCard />
      </HideableSection>
      <HideableSection id="tax-sozialversicherung" title="Sozialversicherungs-Optimierung">
        <SozialversicherungsOptimierungCard />
      </HideableSection>
      <HideableSection id="tax-pfaendungsfreibetrag" title="Pfändungsfreibetrag">
        <PfaendungsfreibetragCard />
      </HideableSection>
      <HideableSection id="tax-tail-risk" title="Tail-Risk-Hedging">
        <TailRiskHedgingCard />
      </HideableSection>
      <HideableSection id="tax-severance" title="Abfindungsrechner">
        <SeveranceCalculatorCard />
      </HideableSection>
      <TaxAdditionalComparisonTools />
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
      <HideableSection id="tax-progressionsvorbehalt" title="Progressionsvorbehalt">
        <ProgressionsvorbehaltConfiguration
          config={progressionsvorbehaltConfig}
          onChange={setProgressionsvorbehaltConfig}
          planningMode={resolvedPlanningMode}
          kirchensteuerAktiv={kirchensteuerAktiv}
          kirchensteuersatz={kirchensteuersatz}
        />
      </HideableSection>
      <HideableSection id="tax-insurance-cost-overview" title="Versicherungskosten-Übersicht">
        <InsuranceCostOverview />
      </HideableSection>
      <HideableSection id="tax-pension-comparison" title="Renten-Vergleich">
        <PensionComparisonTool />
      </HideableSection>
      <HideableSection id="tax-pension-topup" title="Renten-Aufstockung">
        <PensionTopUpCard />
      </HideableSection>
      <HideableSection id="tax-financial-education-quiz" title="Finanzbildungs-Quiz">
        <FinancialEducationQuiz />
      </HideableSection>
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
