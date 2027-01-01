import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { RadioTile, RadioTileGroup } from '~/components/ui/radio-tile'
import {
  calculateRollingRetirementWindows,
  createDefaultRollingRetirementWindowsInput,
  type RollingRetirementWindowsInput,
  type RollingRetirementWindowsSummary,
} from '@domain/rolling-retirement-windows'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

function parseNonNegative(value: string, max = Number.POSITIVE_INFINITY): number {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed) || parsed < 0) return 0
  return Math.min(max, parsed)
}

function RollingNumberField({
  id,
  label,
  value,
  step = 1000,
  min = 0,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  step?: number
  min?: number
  max?: number
  onChange: (val: number) => void
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="number" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Math.max(min, parseNonNegative(e.target.value, max)))} />
    </div>
  )
}

function RollingWindowsForm({
  form,
  onUpdate,
}: {
  form: RollingRetirementWindowsInput
  onUpdate: <K extends keyof RollingRetirementWindowsInput>(key: K, value: RollingRetirementWindowsInput[K]) => void
}) {
  const capId = useFormId('rolling-windows', 'capital')
  const wdId = useFormId('rolling-windows', 'withdrawal')
  const yrsId = useFormId('rolling-windows', 'years')

  return (
    <div className="space-y-4">
      <RadioTileGroup
        value={form.indexId}
        onValueChange={(v) => onUpdate('indexId', v as RollingRetirementWindowsInput['indexId'])}
        className="grid grid-cols-1 sm:grid-cols-3 gap-3"
      >
        <RadioTile value="msci-world" label="MSCI World">2000–2023</RadioTile>
        <RadioTile value="sp500" label="S&P 500">2000–2023</RadioTile>
        <RadioTile value="dax" label="DAX">2000–2023</RadioTile>
      </RadioTileGroup>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <RollingNumberField id={capId} label="Startkapital (€)" value={form.initialCapital} step={25000} onChange={(v) => onUpdate('initialCapital', v)} />
        <RollingNumberField id={wdId} label="Jährliche Entnahme (€)" value={form.annualWithdrawal} step={1000} onChange={(v) => onUpdate('annualWithdrawal', v)} />
        <RollingNumberField id={yrsId} label="Entnahmedauer (Jahre)" value={form.windowYears} min={20} max={35} step={1} onChange={(v) => onUpdate('windowYears', v)} />
      </div>
    </div>
  )
}

function RollingWindowsResults({ summary }: { summary: RollingRetirementWindowsSummary }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3 rounded-lg bg-muted/50 border">
          <div className="text-xs text-muted-foreground">Überlebensrate ({summary.windowCount} Fenster)</div>
          <div className="text-lg font-bold">{summary.survivalRatePercent.toFixed(0)} %</div>
        </div>
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800">
          <div className="text-xs text-muted-foreground">Schlechtestes Startjahr ({summary.worstWindow.startYear})</div>
          <div className="text-lg font-semibold">{formatCurrency(summary.worstWindow.endingWealth)}</div>
        </div>
        <div className="p-3 rounded-lg bg-muted/50 border">
          <div className="text-xs text-muted-foreground">Median ({summary.medianWindow.startYear})</div>
          <div className="text-lg font-semibold">{formatCurrency(summary.medianWindow.endingWealth)}</div>
        </div>
        <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
          <div className="text-xs text-muted-foreground">Bestes Startjahr ({summary.bestWindow.startYear})</div>
          <div className="text-lg font-semibold">{formatCurrency(summary.bestWindow.endingWealth)}</div>
        </div>
      </div>

      <div className="overflow-x-auto max-h-64 overflow-y-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-1.5 pr-3">Startjahr</th>
              <th className="py-1.5 pr-3 text-right">1. Jahresrendite</th>
              <th className="py-1.5 pr-3 text-right">Status</th>
              <th className="py-1.5 text-right">Endvermögen</th>
            </tr>
          </thead>
          <tbody>
            {summary.windows.map((w) => (
              <tr key={w.startYear} className="border-b">
                <td className="py-1 pr-3">{w.startYear}</td>
                <td className="py-1 pr-3 text-right">{(w.firstYearReturn * 100).toFixed(1)} %</td>
                <td className="py-1 pr-3 text-right">{w.survived ? 'Überlebt' : `Erschöpft (${w.depletionYear})`}</td>
                <td className="py-1 text-right">{formatCurrency(w.endingWealth)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function RollingRetirementWindowsCard() {
  const [form, setForm] = useState<RollingRetirementWindowsInput>(createDefaultRollingRetirementWindowsInput)
  const summary = useMemo(() => calculateRollingRetirementWindows(form), [form])

  const handleUpdate = <K extends keyof RollingRetirementWindowsInput>(
    key: K,
    value: RollingRetirementWindowsInput[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Historische Entnahme-Startjahre (Rollierende Fenster)</CollapsibleCardHeader>
      <CollapsibleCardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Testet das Entnahmedepot deterministisch über alle historischen Startjahre (2000–2023) mit 20- bis
            35-jähriger Entnahmedauer und zeigt Überlebensrate sowie schlechtestes, mittleres und bestes Endvermögen.
          </p>
          <RollingWindowsForm form={form} onUpdate={handleUpdate} />
          <RollingWindowsResults summary={summary} />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
