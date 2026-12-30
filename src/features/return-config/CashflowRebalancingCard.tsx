import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Switch } from '~/components/ui/switch'
import {
  simulateCashflowRebalancing,
  type CashflowRebalancingResult,
  type StrategySimulationSummary,
} from '@domain/cashflow-rebalancing'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  cashflowEnabled: boolean
  monthlyContribution: number
  years: number
  annualFreibetrag: number
  equityInitialValue: number
  bondInitialValue: number
  equityTargetPercent: number
}

const DEFAULT_FORM_STATE: FormState = {
  cashflowEnabled: true,
  monthlyContribution: 500,
  years: 10,
  annualFreibetrag: 1000,
  equityInitialValue: 25000,
  bondInitialValue: 5000,
  equityTargetPercent: 70,
}

type NumericFieldKey = Exclude<keyof FormState, 'cashflowEnabled'>

interface FieldDefinition {
  key: NumericFieldKey
  label: string
  step: string
  max?: number
}

const INPUT_FIELDS: FieldDefinition[] = [
  { key: 'monthlyContribution', label: 'Monatliche Sparrate (€)', step: '50' },
  { key: 'years', label: 'Anlagehorizont (Jahre)', step: '1', max: 50 },
  { key: 'annualFreibetrag', label: 'Sparer-Pauschbetrag (€/Jahr)', step: '100' },
  { key: 'equityInitialValue', label: 'Aktien-ETF Bestand (€)', step: '500' },
  { key: 'bondInitialValue', label: 'Anleihen-ETF Bestand (€)', step: '500' },
  { key: 'equityTargetPercent', label: 'Zielgewicht Aktien (%)', step: '5', max: 100 },
]

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function CashflowInfoBanner() {
  return (
    <div className="text-sm text-muted-foreground bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
      <p className="font-medium text-blue-900 dark:text-blue-200 mb-1">
        🔄 Cash-Flow-Rebalancing für monatliche Sparpläne
      </p>
      <p className="text-xs text-blue-800 dark:text-blue-300">
        Statt übergewichtete Positionen steuerpflichtig zu verkaufen, werden monatliche Sparraten gezielt in
        untergewichtete Anlageklassen gelenkt. So sinkt die Abweichung ohne Abgeltungsteuer-Abfluss.
      </p>
    </div>
  )
}

function RebalancingModeToggle({
  checked,
  onCheckedChange,
}: {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  const switchId = useFormId('cashflow-rebalancing', 'mode-switch')

  return (
    <div className="flex items-center justify-between gap-4 p-3 rounded-lg border bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700">
      <div className="space-y-0.5">
        <Label htmlFor={switchId} className="text-sm font-medium cursor-pointer">
          Cash-Flow-Rebalancing aktivieren
        </Label>
        <p className="text-xs text-muted-foreground">
          {checked
            ? 'Aktiver Modus: Sparraten-Steuerung ohne steuerschädliche Verkäufe'
            : 'Aktiver Modus: Klassisches jährliches Sell-&-Buy-Rebalancing'}
        </p>
      </div>
      <Switch id={switchId} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  )
}

function NumericField({
  id,
  label,
  value,
  step,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  step: string
  max?: string
  onChange: (value: number) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min="0"
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(parseNonNegative(e.target.value))}
      />
    </div>
  )
}

function ParametersGrid({
  form,
  onPatch,
}: {
  form: FormState
  onPatch: (patch: Partial<FormState>) => void
}) {
  const baseId = useFormId('cashflow-rebalancing', 'field')

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {INPUT_FIELDS.map(field => (
        <NumericField
          key={field.key}
          id={`${baseId}-${field.key}`}
          label={field.label}
          value={form[field.key]}
          step={field.step}
          max={field.max !== undefined ? String(field.max) : undefined}
          onChange={(val) => {
            const clamped = field.max !== undefined ? Math.min(field.max, val) : val
            onPatch({ [field.key]: clamped })
          }}
        />
      ))}
    </div>
  )
}

function StrategyColumn({
  title,
  summary,
  highlight,
}: {
  title: string
  summary: StrategySimulationSummary
  highlight: boolean
}) {
  const containerClass = highlight
    ? 'p-4 rounded-lg border bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800'
    : 'p-4 rounded-lg border bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700'

  return (
    <div className={containerClass}>
      <h4 className="font-medium text-sm mb-3">{title}</h4>
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between">
          <span>Endvermögen:</span>
          <span className="font-bold">{formatCurrency(summary.finalPortfolioValue)}</span>
        </div>
        <div className="flex justify-between">
          <span>Gezahlte Steuern:</span>
          <span className="font-medium">{formatCurrency(summary.totalTaxesPaid)}</span>
        </div>
        <div className="flex justify-between">
          <span>Verkaufsereignisse:</span>
          <span className="font-medium">{summary.sellEventsCount}</span>
        </div>
        <div className="flex justify-between text-xs text-muted-foreground pt-1 border-t border-black/10 dark:border-white/10">
          <span>Max. Zielgewicht-Abweichung:</span>
          <span>{summary.finalDriftPercent.toFixed(2)} %</span>
        </div>
      </div>
    </div>
  )
}

function TaxSavingsBanner({ result }: { result: CashflowRebalancingResult }) {
  return (
    <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-sm space-y-1">
      <div className="flex justify-between font-medium text-emerald-900 dark:text-emerald-200">
        <span>Steuerersparnis durch Cash-Flow-Rebalancing:</span>
        <span>{formatCurrency(result.taxSaved)}</span>
      </div>
      <div className="flex justify-between text-xs text-emerald-800 dark:text-emerald-300">
        <span>Endvermögensvorteil gegenüber Sell-&amp;-Buy:</span>
        <span>{formatCurrency(result.finalValueAdvantage)}</span>
      </div>
    </div>
  )
}

function MonthlyAllocationBreakdown({
  result,
  cashflowEnabled,
  monthlyContribution,
}: {
  result: CashflowRebalancingResult
  cashflowEnabled: boolean
  monthlyContribution: number
}) {
  return (
    <div className="p-4 rounded-lg border bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 space-y-2">
      <h4 className="font-medium text-sm">Monatliche Sparplan-Aufteilung (nächster Beitrag)</h4>
      <div className="space-y-2">
        {result.nextContributionAllocation.map((item) => {
          const amount = cashflowEnabled
            ? item.recommendedAmount
            : monthlyContribution * (item.targetWeightPercent / 100)
          const share = cashflowEnabled ? item.recommendedSharePercent : item.targetWeightPercent

          return (
            <div key={item.assetId} className="flex items-center justify-between text-sm">
              <div>
                <span className="font-medium">{item.assetName}</span>
                <span className="text-xs text-muted-foreground ml-2">
                  (Ziel: {item.targetWeightPercent.toFixed(0)} %)
                </span>
              </div>
              <div className="text-right">
                <span className="font-semibold">{formatCurrency(amount)}</span>
                <span className="text-xs text-muted-foreground ml-1.5">({share.toFixed(1)} %)</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export interface CashflowRebalancingCardProps {
  defaultOpen?: boolean
}

function buildSimulationInput(form: FormState) {
  return {
    assets: [
      {
        id: 'equity',
        name: 'Aktien-ETF (30 % Teilfreistellung)',
        initialValue: form.equityInitialValue,
        initialCostBasis: form.equityInitialValue * 0.75,
        targetWeight: form.equityTargetPercent / 100,
        annualReturn: 0.075,
        teilfreistellung: 0.3,
      },
      {
        id: 'bond',
        name: 'Anleihen-ETF (0 % Teilfreistellung)',
        initialValue: form.bondInitialValue,
        initialCostBasis: form.bondInitialValue,
        targetWeight: (100 - form.equityTargetPercent) / 100,
        annualReturn: 0.03,
        teilfreistellung: 0,
      },
    ],
    monthlyContribution: form.monthlyContribution,
    years: form.years,
    annualFreibetrag: form.annualFreibetrag,
  }
}

/**
 * Interactive calculator comparing cash-flow rebalancing for monthly savings plans
 * against annual sell-and-buy rebalancing under German capital gains tax rules.
 */
export function CashflowRebalancingCard({ defaultOpen = false }: CashflowRebalancingCardProps) {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM_STATE)
  const result = useMemo(() => simulateCashflowRebalancing(buildSimulationInput(form)), [form])

  const handlePatch = (patch: Partial<FormState>) => {
    setForm(prev => ({ ...prev, ...patch }))
  }

  return (
    <CollapsibleCard defaultOpen={defaultOpen}>
      <CollapsibleCardHeader titleClassName="text-left" simplifiedPadding>
        🔄 Cash-Flow-Rebalancing (Sparplan)
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <CashflowInfoBanner />
        <RebalancingModeToggle
          checked={form.cashflowEnabled}
          onCheckedChange={checked => handlePatch({ cashflowEnabled: checked })}
        />
        <ParametersGrid form={form} onPatch={handlePatch} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <StrategyColumn
            title="Cash-Flow-Rebalancing"
            summary={result.cashflowRebalancing}
            highlight={form.cashflowEnabled}
          />
          <StrategyColumn
            title="Sell-&-Buy-Rebalancing (jährlich)"
            summary={result.sellAndBuyRebalancing}
            highlight={!form.cashflowEnabled}
          />
        </div>
        <TaxSavingsBanner result={result} />
        <MonthlyAllocationBreakdown
          result={result}
          cashflowEnabled={form.cashflowEnabled}
          monthlyContribution={form.monthlyContribution}
        />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
