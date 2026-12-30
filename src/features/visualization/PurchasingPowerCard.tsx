import { useMemo, useState } from 'react'
import { TrendingDown } from 'lucide-react'
import {
  calculatePurchasingPowerTimeline,
  type PurchasingPowerTimelineInput,
  type PurchasingPowerTimelineResult,
  type PurchasingPowerYearEntry,
} from '@domain/purchasing-power'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '../../components/ui/collapsible-card'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { formatCurrency } from '../../utils/currency'

interface NumericFieldProps {
  id: string
  label: string
  value: number
  min?: number
  max?: number
  step?: string
  onChange: (value: number) => void
}

function NumericField({ id, label, value, min = 0, max, step = '1', onChange }: NumericFieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={event => onChange(Number(event.target.value) || 0)}
      />
    </div>
  )
}

interface PurchasingPowerInputsProps {
  input: PurchasingPowerTimelineInput
  onChange: <K extends keyof PurchasingPowerTimelineInput>(key: K, value: number) => void
}

function PurchasingPowerInputs({ input, onChange }: PurchasingPowerInputsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      <NumericField
        id="pp-starting-capital"
        label="Startkapital (€)"
        value={input.startingCapital}
        step="500"
        onChange={value => onChange('startingCapital', value)}
      />
      <NumericField
        id="pp-monthly-savings"
        label="Monatliche Sparrate (€)"
        value={input.monthlySavings}
        step="50"
        onChange={value => onChange('monthlySavings', value)}
      />
      <NumericField
        id="pp-return-rate"
        label="Rendite (% p.a.)"
        value={input.annualReturnRatePercent}
        min={-20}
        max={30}
        step="0.1"
        onChange={value => onChange('annualReturnRatePercent', value)}
      />
      <NumericField
        id="pp-inflation-rate"
        label="Inflation (% p.a.)"
        value={input.inflationRatePercent}
        min={0}
        max={25}
        step="0.1"
        onChange={value => onChange('inflationRatePercent', value)}
      />
      <NumericField
        id="pp-horizon-years"
        label="Anlagehorizont (Jahre)"
        value={input.horizonYears}
        min={1}
        max={60}
        onChange={value => onChange('horizonYears', value)}
      />
    </div>
  )
}

function PurchasingPowerSummary({ result, horizonYears }: { result: PurchasingPowerTimelineResult; horizonYears: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/60 p-4">
        <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
          Nominalkapital (nach {horizonYears} Jahren)
        </div>
        <div className="mt-1 text-xl font-bold text-gray-900 dark:text-gray-100">
          {formatCurrency(result.finalNominalCapital)}
        </div>
      </div>

      <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 p-4">
        <div className="text-xs font-medium text-blue-700 dark:text-blue-300">
          Reale Kaufkraft (heutige €)
        </div>
        <div className="mt-1 text-xl font-bold text-blue-900 dark:text-blue-100">
          {formatCurrency(result.finalRealPurchasingPower)}
        </div>
      </div>

      <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4">
        <div className="text-xs font-medium text-amber-700 dark:text-amber-300">
          Kumulierter Kaufkraftverlust
        </div>
        <div className="mt-1 text-xl font-bold text-amber-900 dark:text-amber-100">
          {formatCurrency(result.finalLossEuro)} ({result.finalLossPercent.toFixed(1)}%)
        </div>
      </div>
    </div>
  )
}

function PurchasingPowerMilestonesTable({ milestones }: { milestones: PurchasingPowerYearEntry[] }) {
  if (milestones.length === 0) {
    return null
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-slate-700">
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-gray-300">
          <tr>
            <th className="px-4 py-2.5 font-medium">Meilenstein</th>
            <th className="px-4 py-2.5 font-medium text-right">Nominalkapital</th>
            <th className="px-4 py-2.5 font-medium text-right">Reale Kaufkraft</th>
            <th className="px-4 py-2.5 font-medium text-right">Kaufkraftverlust</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-slate-700 bg-white dark:bg-slate-900">
          {milestones.map(entry => (
            <tr key={entry.year} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
              <td className="px-4 py-2.5 font-medium text-gray-900 dark:text-gray-100">Jahr {entry.year}</td>
              <td className="px-4 py-2.5 text-right text-gray-700 dark:text-gray-300">
                {formatCurrency(entry.nominalCapital)}
              </td>
              <td className="px-4 py-2.5 text-right font-semibold text-blue-700 dark:text-blue-300">
                {formatCurrency(entry.realPurchasingPower)}
              </td>
              <td className="px-4 py-2.5 text-right text-amber-700 dark:text-amber-300">
                {formatCurrency(entry.cumulativeLossEuro)} ({entry.cumulativeLossPercent.toFixed(1)}%)
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function PurchasingPowerCard() {
  const [input, setInput] = useState<PurchasingPowerTimelineInput>({
    startingCapital: 10000,
    monthlySavings: 500,
    annualReturnRatePercent: 7,
    inflationRatePercent: 2,
    horizonYears: 30,
  })

  const result = useMemo(() => calculatePurchasingPowerTimeline(input), [input])

  const handleFieldChange = <K extends keyof PurchasingPowerTimelineInput>(
    key: K,
    value: number,
  ) => {
    setInput(prev => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard defaultOpen>
      <CollapsibleCardHeader>
        <span className="inline-flex items-center gap-2">
          <TrendingDown className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          <span>Kaufkraft-Zeitverlauf (Nominal vs. Real)</span>
        </span>
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Vergleichen Sie die nominale Vermögensentwicklung mit der realen Kaufkraft in heutigen Euro über
          Dekaden-Meilensteine.
        </p>
        <PurchasingPowerInputs input={input} onChange={handleFieldChange} />
        <PurchasingPowerSummary result={result} horizonYears={input.horizonYears} />
        <PurchasingPowerMilestonesTable milestones={result.milestones} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
