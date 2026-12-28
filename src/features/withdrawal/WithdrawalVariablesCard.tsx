import type {
  WithdrawalFormValue,
  ComparisonStrategy,
  SegmentedComparisonStrategy,
  WithdrawalReturnMode,
} from '~/infrastructure/storage/config-storage'
import type { MultiAssetPortfolioConfig } from '@domain/multi-asset-portfolio'
import type { OtherIncomeConfiguration } from '@domain/other-income'
import type { CoupleStatutoryPensionConfig } from '@domain/statutory-pension'
import {
  type PartTimeRetirementWorkConfig,
  createDefaultPartTimeRetirementWorkConfig,
} from '@domain/part-time-retirement-work'
import { OtherIncomeConfigurationComponent } from '../sonstiges/OtherIncomeConfiguration'
import { WithdrawalModeSelector } from './WithdrawalModeSelector'
import { WithdrawalModeContent } from './WithdrawalModeContent'
import { HealthCareInsuranceContent } from '../insurance/HealthCareInsuranceContent'
import type { HealthCareInsuranceChangeHandlers } from '../insurance/HealthCareInsuranceConfiguration'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '../../components/ui/collapsible-card'
import { HideableSection } from '../../components/ui/hideable-section'
import { CoupleStatutoryPensionConfiguration } from '~/features/pension'
import { PartTimeRetirementWorkConfiguration } from '../sonstiges/PartTimeRetirementWorkConfiguration'
import { useWithdrawalModeChange } from './useWithdrawalModeChange'
import { AusgabenTrackerCard } from '../sonstiges/AusgabenTrackerCard'
import type { WithdrawalSegment } from '@domain/types/withdrawal'

interface WithdrawalVariablesCardProps {
  // Other income config
  otherIncomeConfig: OtherIncomeConfiguration | undefined
  onOtherIncomeConfigChange: (config: OtherIncomeConfiguration) => void

  // Withdrawal mode
  useSegmentedWithdrawal: boolean
  useComparisonMode: boolean
  useSegmentedComparisonMode: boolean

  // Segmented withdrawal
  withdrawalSegments: WithdrawalSegment[]
  onWithdrawalSegmentsChange: (segments: WithdrawalSegment[]) => void

  // Comparison mode
  formValue: WithdrawalFormValue
  comparisonStrategies: ComparisonStrategy[]
  onFormValueUpdate: (updates: Partial<WithdrawalFormValue>) => void
  onComparisonStrategyUpdate: (id: string, updates: Partial<ComparisonStrategy>) => void
  onComparisonStrategyAdd: () => void
  onComparisonStrategyRemove: (id: string) => void

  // Segmented comparison mode
  segmentedComparisonStrategies: SegmentedComparisonStrategy[]
  onSegmentedComparisonStrategyAdd: (strategy: SegmentedComparisonStrategy) => void
  onSegmentedComparisonStrategyUpdate: (id: string, updates: Partial<SegmentedComparisonStrategy>) => void
  onSegmentedComparisonStrategyRemove: (id: string) => void

  // Single strategy mode
  withdrawalReturnMode: WithdrawalReturnMode
  withdrawalAverageReturn: number
  withdrawalStandardDeviation: number
  withdrawalRandomSeed: number | undefined
  withdrawalVariableReturns: Record<number, number>
  withdrawalMultiAssetConfig: MultiAssetPortfolioConfig | undefined
  onWithdrawalMultiAssetConfigChange: (config: MultiAssetPortfolioConfig | undefined) => void
  onConfigUpdate: (updates: Record<string, unknown>) => void
  dispatchEnd: (val: [number, number]) => void

  // Years and global settings
  startOfIndependence: number
  globalEndOfLife: number

  // Health care insurance
  planningMode: 'individual' | 'couple'
  birthYear: number | undefined
  spouseBirthYear: number | undefined
  currentWithdrawalAmount: number | undefined
  onHealthCareInsuranceChange: HealthCareInsuranceChangeHandlers

  // Statutory pension
  coupleStatutoryPensionConfig: CoupleStatutoryPensionConfig | null
  onCoupleStatutoryPensionConfigChange: (config: CoupleStatutoryPensionConfig | null) => void

  // Part-time retirement work
  partTimeRetirementWorkConfig: PartTimeRetirementWorkConfig | undefined
  onPartTimeRetirementWorkConfigChange: (config: PartTimeRetirementWorkConfig) => void
}

/**
 * Income configuration sections (other income, pension, part-time work)
 */
interface IncomeConfigurationSectionsProps {
  otherIncomeConfig: OtherIncomeConfiguration | undefined
  onOtherIncomeConfigChange: (config: OtherIncomeConfiguration) => void
  coupleStatutoryPensionConfig: CoupleStatutoryPensionConfig | null
  onCoupleStatutoryPensionConfigChange: (config: CoupleStatutoryPensionConfig | null) => void
  partTimeRetirementWorkConfig: PartTimeRetirementWorkConfig | undefined
  onPartTimeRetirementWorkConfigChange: (config: PartTimeRetirementWorkConfig) => void
  planningMode: 'individual' | 'couple'
  birthYear: number | undefined
  spouseBirthYear: number | undefined
  startOfIndependence: number
  globalEndOfLife: number
}

function IncomeConfigurationSections({
  otherIncomeConfig,
  onOtherIncomeConfigChange,
  coupleStatutoryPensionConfig,
  onCoupleStatutoryPensionConfigChange,
  partTimeRetirementWorkConfig,
  onPartTimeRetirementWorkConfigChange,
  planningMode,
  birthYear,
  spouseBirthYear,
  startOfIndependence,
  globalEndOfLife,
}: IncomeConfigurationSectionsProps) {
  return (
    <>
      <HideableSection id="withdrawal-other-income" title="Andere Einkünfte">
        <OtherIncomeConfigurationComponent
          config={otherIncomeConfig || { enabled: false, sources: [] }}
          onChange={onOtherIncomeConfigChange}
        />
      </HideableSection>
      <HideableSection id="withdrawal-statutory-pension" title="Gesetzliche Rente">
        <CoupleStatutoryPensionConfiguration
          config={coupleStatutoryPensionConfig}
          onChange={onCoupleStatutoryPensionConfigChange}
          planningMode={planningMode}
          birthYear={birthYear}
          spouseBirthYear={spouseBirthYear}
        />
      </HideableSection>
      <HideableSection id="withdrawal-part-time-work" title="Teilzeitarbeit im Ruhestand">
        <PartTimeRetirementWorkConfiguration
          config={partTimeRetirementWorkConfig || createDefaultPartTimeRetirementWorkConfig()}
          onConfigChange={onPartTimeRetirementWorkConfigChange}
          startYear={startOfIndependence}
          endYear={globalEndOfLife}
        />
      </HideableSection>
    </>
  )
}

function WithdrawalStrategyAndInsuranceSections({
  props,
  onModeChange,
}: {
  props: WithdrawalVariablesCardProps
  onModeChange: ReturnType<typeof useWithdrawalModeChange>
}) {
  return (
    <>
      <HideableSection id="withdrawal-strategy" title="Entnahme-Strategie">
        <div className="space-y-4">
          <WithdrawalModeSelector
            useSegmentedWithdrawal={props.useSegmentedWithdrawal}
            useComparisonMode={props.useComparisonMode}
            useSegmentedComparisonMode={props.useSegmentedComparisonMode}
            onModeChange={onModeChange}
          />
          <WithdrawalModeContent {...props} />
        </div>
      </HideableSection>
      <HideableSection id="withdrawal-health-insurance" title="Kranken- & Pflegeversicherung">
        <HealthCareInsuranceContent {...props} />
      </HideableSection>
      {props.birthYear && (
        <div className="mt-6">
          <HideableSection id="withdrawal-expense-tracker" title="Ausgaben-Tracker">
            <AusgabenTrackerCard
              startjahr={props.startOfIndependence}
              endjahr={props.globalEndOfLife}
              geburtsjahr={props.birthYear}
            />
          </HideableSection>
        </div>
      )}
    </>
  )
}

/**
 * Withdrawal configuration variables card
 * Displays all configurable withdrawal parameters including modes, strategies, health insurance, and statutory pension
 */
export function WithdrawalVariablesCard(props: WithdrawalVariablesCardProps) {
  const handleModeChange = useWithdrawalModeChange({
    withdrawalSegments: props.withdrawalSegments,
    startOfIndependence: props.startOfIndependence,
    globalEndOfLife: props.globalEndOfLife,
    onConfigUpdate: props.onConfigUpdate,
  })

  return (
    <CollapsibleCard hideId="withdrawal-variables" hideTitle="Variablen" sectionId="withdrawal-planning">
      <CollapsibleCardHeader>Variablen</CollapsibleCardHeader>
      <CollapsibleCardContent>
        <IncomeConfigurationSections
          otherIncomeConfig={props.otherIncomeConfig}
          onOtherIncomeConfigChange={props.onOtherIncomeConfigChange}
          coupleStatutoryPensionConfig={props.coupleStatutoryPensionConfig}
          onCoupleStatutoryPensionConfigChange={props.onCoupleStatutoryPensionConfigChange}
          partTimeRetirementWorkConfig={props.partTimeRetirementWorkConfig}
          onPartTimeRetirementWorkConfigChange={props.onPartTimeRetirementWorkConfigChange}
          planningMode={props.planningMode}
          birthYear={props.birthYear}
          spouseBirthYear={props.spouseBirthYear}
          startOfIndependence={props.startOfIndependence}
          globalEndOfLife={props.globalEndOfLife}
        />
        <WithdrawalStrategyAndInsuranceSections props={props} onModeChange={handleModeChange} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
