import { useMemo, useState } from 'react'
import { ArrowRight, GitCompare, TrendingDown, TrendingUp } from 'lucide-react'
import {
  CollapsibleCard,
  CollapsibleCardContent,
  CollapsibleCardHeader,
} from '../../components/ui/collapsible-card'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { formatCurrency, formatPercentage } from '../../utils/currency'
import { generateFormId } from '../../utils/unique-id'
import {
  compareScenarioSnapshots,
  estimateScenarioSnapshot,
  getDefaultScenarioPresets,
  type OutcomeDelta,
  type ParameterDiff,
  type ScenarioInputParams,
  type ScenarioSnapshot,
} from '@domain/scenario-diff'

interface ScenarioDiffCardProps {
  defaultOpen?: boolean
}

function formatMetricValue(value: number, unit: 'EUR' | 'EUR/Monat' | 'Jahre' | '%'): string {
  if (unit === 'EUR') {
    return formatCurrency(value)
  }
  if (unit === 'EUR/Monat') {
    return `${formatCurrency(value)}/Monat`
  }
  if (unit === '%') {
    return formatPercentage(value)
  }
  return `${value.toFixed(1)} Jahre`
}

function formatSignedDelta(delta: number, unit: 'EUR' | 'EUR/Monat' | 'Jahre' | '%'): string {
  const prefix = delta > 0 ? '+' : ''
  return `${prefix}${formatMetricValue(delta, unit)}`
}

interface NumberFieldProps {
  id: string
  label: string
  value: number
  step?: string
  min?: string
  onChange: (value: number) => void
}

function ScenarioNumberField({ id, label, value, step = '1', min = '0', onChange }: NumberFieldProps) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-xs font-medium">
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        min={min}
        step={step}
        value={value}
        onChange={e => onChange(parseFloat(e.target.value) || 0)}
      />
    </div>
  )
}

function PresetHeader({
  prefix,
  title,
  presets,
  onSelect,
}: {
  prefix: string
  title: string
  presets: ScenarioSnapshot[]
  onSelect: (presetName: string) => void
}) {
  const presetId = useMemo(() => generateFormId(prefix, 'preset'), [prefix])

  return (
    <div className="flex items-center justify-between gap-2">
      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h4>
      <div className="flex items-center gap-1.5">
        <Label htmlFor={presetId} className="text-xs text-muted-foreground">
          Vorlage:
        </Label>
        <select
          id={presetId}
          aria-label={`${title} Vorlage`}
          value=""
          onChange={e => onSelect(e.target.value)}
          className="h-8 rounded-md border border-input bg-background px-2 text-xs"
        >
          <option value="" disabled>
            Wählen...
          </option>
          {presets.map(preset => (
            <option key={preset.name} value={preset.name}>
              {preset.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

interface NumericFieldConfig {
  key: Exclude<keyof ScenarioInputParams, 'name' | 'monthlyWithdrawal'>
  label: string
  step?: string
  min?: string
  transform?: (val: number) => number
}

const NUMERIC_FIELDS: NumericFieldConfig[] = [
  { key: 'initialCapital', label: 'Anfangskapital (€)', step: '1000', transform: v => Math.max(0, v) },
  { key: 'monthlySavings', label: 'Sparrate (€/Monat)', step: '50', transform: v => Math.max(0, v) },
  { key: 'years', label: 'Ansparzeitraum (Jahre)', min: '1', transform: v => Math.max(1, Math.round(v)) },
  { key: 'annualReturnPercent', label: 'Rendite p.a. (%)', step: '0.1', min: '-20' },
  { key: 'taxRatePercent', label: 'Steuersatz (%)', step: '0.1', transform: v => Math.max(0, v) },
  { key: 'inflationPercent', label: 'Inflation p.a. (%)', step: '0.1', transform: v => Math.max(0, v) },
]

function ScenarioNumericGrid({
  prefix,
  scenario,
  onChange,
}: {
  prefix: string
  scenario: ScenarioInputParams
  onChange: (updated: ScenarioInputParams) => void
}) {
  const fieldIds = useMemo(
    () => NUMERIC_FIELDS.map(f => generateFormId(prefix, f.key)),
    [prefix],
  )

  return (
    <div className="grid grid-cols-2 gap-2.5">
      {NUMERIC_FIELDS.map((field, index) => (
        <ScenarioNumberField
          key={field.key}
          id={fieldIds[index]}
          label={field.label}
          value={scenario[field.key]}
          step={field.step}
          min={field.min}
          onChange={val => onChange({ ...scenario, [field.key]: field.transform ? field.transform(val) : val })}
        />
      ))}
    </div>
  )
}

interface ScenarioColumnEditorProps {
  prefix: string
  title: string
  scenario: ScenarioInputParams
  presets: ScenarioSnapshot[]
  onChange: (updated: ScenarioInputParams) => void
}

function ScenarioColumnEditor({ prefix, title, scenario, presets, onChange }: ScenarioColumnEditorProps) {
  const nameId = useMemo(() => generateFormId(prefix, 'name'), [prefix])
  const withdrawalId = useMemo(() => generateFormId(prefix, 'withdrawal'), [prefix])

  const handlePresetSelect = (presetName: string) => {
    const found = presets.find(p => p.name === presetName)
    if (found) {
      onChange({
        name: found.name,
        initialCapital: found.initialCapital,
        monthlySavings: found.monthlySavings,
        years: found.years,
        annualReturnPercent: found.annualReturnPercent,
        taxRatePercent: found.taxRatePercent,
        inflationPercent: found.inflationPercent,
        monthlyWithdrawal: found.monthlyWithdrawal,
      })
    }
  }

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40 p-4 space-y-3">
      <PresetHeader prefix={prefix} title={title} presets={presets} onSelect={handlePresetSelect} />
      <div className="space-y-1">
        <Label htmlFor={nameId} className="text-xs font-medium">
          Szenarioname
        </Label>
        <Input
          id={nameId}
          type="text"
          value={scenario.name}
          onChange={e => onChange({ ...scenario, name: e.target.value })}
        />
      </div>
      <ScenarioNumericGrid prefix={prefix} scenario={scenario} onChange={onChange} />
      <ScenarioNumberField
        id={withdrawalId}
        label="Monatliche Entnahme (€)"
        value={scenario.monthlyWithdrawal}
        step="100"
        onChange={val => onChange({ ...scenario, monthlyWithdrawal: Math.max(0, val) })}
      />
    </div>
  )
}

function getDeltaToneClass(isPositive: boolean, isNegative: boolean): string {
  if (isPositive) {
    return 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800'
  }
  if (isNegative) {
    return 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800'
  }
  return 'text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-700'
}

function OutcomeDeltaBox({ outcome, inversePositive = false }: { outcome: OutcomeDelta; inversePositive?: boolean }) {
  const isPositive = inversePositive ? outcome.delta < 0 : outcome.delta > 0
  const isNegative = inversePositive ? outcome.delta > 0 : outcome.delta < 0
  const badgeClass = getDeltaToneClass(isPositive, isNegative)
  const percentText =
    outcome.deltaPercent !== null
      ? ` (${outcome.deltaPercent > 0 ? '+' : ''}${outcome.deltaPercent.toFixed(1)}%)`
      : ''

  return (
    <div className={`rounded-lg border p-3 space-y-1 ${badgeClass}`}>
      <div className="flex items-center justify-between text-xs font-medium">
        <span>{outcome.label}</span>
        {outcome.delta > 0 && <TrendingUp className="h-3.5 w-3.5" />}
        {outcome.delta < 0 && <TrendingDown className="h-3.5 w-3.5" />}
      </div>
      <div className="text-base font-bold">
        {formatSignedDelta(outcome.delta, outcome.unit)}
        <span className="text-xs font-normal ml-1">{percentText}</span>
      </div>
      <div className="text-xs opacity-80 flex items-center gap-1 flex-wrap">
        <span>{formatMetricValue(outcome.valueA, outcome.unit)}</span>
        <ArrowRight className="h-3 w-3 inline" />
        <span>{formatMetricValue(outcome.valueB, outcome.unit)}</span>
      </div>
    </div>
  )
}

function ParameterDiffRow({ diff }: { diff: ParameterDiff }) {
  const rowClass = diff.changed
    ? 'bg-amber-50/70 dark:bg-amber-950/25 font-medium'
    : 'text-muted-foreground'

  return (
    <tr className={`border-b border-slate-200 dark:border-slate-800 ${rowClass}`}>
      <td className="py-2 px-3 text-xs">
        <div className="flex items-center gap-2">
          <span>{diff.label}</span>
          {diff.changed && (
            <span className="rounded bg-amber-200/80 dark:bg-amber-800/60 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 dark:text-amber-100">
              Geändert
            </span>
          )}
        </div>
      </td>
      <td className="py-2 px-3 text-xs text-right">{formatMetricValue(diff.valueA, diff.unit)}</td>
      <td className="py-2 px-3 text-xs text-right">{formatMetricValue(diff.valueB, diff.unit)}</td>
      <td className="py-2 px-3 text-xs text-right">
        {diff.changed ? formatSignedDelta(diff.delta, diff.unit) : '—'}
      </td>
    </tr>
  )
}

function ParameterDiffTable({
  scenarioAName,
  scenarioBName,
  parameterDiffs,
  changedCount,
}: {
  scenarioAName: string
  scenarioBName: string
  parameterDiffs: ParameterDiff[]
  changedCount: number
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Parameter-Unterschiede</h4>
        <span className="text-xs text-muted-foreground">
          {changedCount > 0 ? `${changedCount} Parameter geändert` : 'Keine Parameteränderungen'}
        </span>
      </div>
      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 dark:bg-slate-800/70 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <th className="py-2 px-3">Parameter</th>
              <th className="py-2 px-3 text-right">{scenarioAName}</th>
              <th className="py-2 px-3 text-right">{scenarioBName}</th>
              <th className="py-2 px-3 text-right">Delta</th>
            </tr>
          </thead>
          <tbody>
            {parameterDiffs.map(diff => (
              <ParameterDiffRow key={diff.key} diff={diff} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function OutcomeDeltasSection({
  scenarioAName,
  scenarioBName,
  outcomeDeltas,
}: {
  scenarioAName: string
  scenarioBName: string
  outcomeDeltas: ReturnType<typeof compareScenarioSnapshots>['outcomeDeltas']
}) {
  return (
    <div className="space-y-2">
      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
        Ergebnis-Deltas ({scenarioBName} vs. {scenarioAName})
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <OutcomeDeltaBox outcome={outcomeDeltas.terminalWealth} />
        <OutcomeDeltaBox outcome={outcomeDeltas.totalTaxes} inversePositive />
        <OutcomeDeltaBox outcome={outcomeDeltas.netMonthlyWithdrawal} />
        <OutcomeDeltaBox outcome={outcomeDeltas.durationYears} />
      </div>
    </div>
  )
}

export function ScenarioDiffCard({ defaultOpen = true }: ScenarioDiffCardProps) {
  const presets = useMemo(() => getDefaultScenarioPresets(), [])
  const [inputA, setInputA] = useState<ScenarioInputParams>(() => presets[0])
  const [inputB, setInputB] = useState<ScenarioInputParams>(() => presets[1])

  const diffResult = useMemo(() => {
    return compareScenarioSnapshots(estimateScenarioSnapshot(inputA), estimateScenarioSnapshot(inputB))
  }, [inputA, inputB])

  return (
    <CollapsibleCard
      defaultOpen={defaultOpen}
      navigationId="scenario-diff"
      navigationTitle="Szenario-Diff-Vergleich (Seite an Seite)"
    >
      <CollapsibleCardHeader>
        <div className="flex items-center gap-2">
          <GitCompare className="h-4 w-4 text-primary" />
          <span>Szenario-Diff-Vergleich (Seite an Seite)</span>
        </div>
      </CollapsibleCardHeader>
      <CollapsibleCardContent className="space-y-6">
        <p className="text-xs text-muted-foreground">
          Vergleichen Sie zwei Szenarien direkt und prüfen Sie Parameteränderungen sowie Ergebnis-Deltas.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ScenarioColumnEditor prefix="diff-a" title="Szenario A" scenario={inputA} presets={presets} onChange={setInputA} />
          <ScenarioColumnEditor prefix="diff-b" title="Szenario B" scenario={inputB} presets={presets} onChange={setInputB} />
        </div>
        <OutcomeDeltasSection
          scenarioAName={diffResult.scenarioAName}
          scenarioBName={diffResult.scenarioBName}
          outcomeDeltas={diffResult.outcomeDeltas}
        />
        <ParameterDiffTable
          scenarioAName={diffResult.scenarioAName}
          scenarioBName={diffResult.scenarioBName}
          parameterDiffs={diffResult.parameterDiffs}
          changedCount={diffResult.changedParameters.length}
        />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
