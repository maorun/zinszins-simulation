import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  calculateRebalancingBandComparison,
  createDefaultRebalancingBandInput,
  type RebalancingBandComparisonResult,
  type RebalancingBandInput,
} from '@domain/rebalancing-band-comparison'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

function parseNonNegative(value: string, min = 0, max = Number.POSITIVE_INFINITY): number {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed)) return min
  return Math.min(max, Math.max(min, parsed))
}

function BandNumberField({
  id,
  label,
  value,
  step = 1,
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
      <Input id={id} type="number" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseNonNegative(e.target.value, min, max))} />
    </div>
  )
}

function BandForm({
  form,
  onUpdate,
}: {
  form: RebalancingBandInput
  onUpdate: <K extends keyof RebalancingBandInput>(key: K, value: RebalancingBandInput[K]) => void
}) {
  const portId = useFormId('rebalance-band', 'portfolio')
  const eqId = useFormId('rebalance-band', 'equity-weight')
  const bandId = useFormId('rebalance-band', 'abs-band')
  const horId = useFormId('rebalance-band', 'horizon')

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <BandNumberField id={portId} label="Startdepot (€)" value={form.initialPortfolio} step={10000} onChange={(v) => onUpdate('initialPortfolio', v)} />
      <BandNumberField id={eqId} label="Aktienquote (%)" value={Number((form.targetEquityWeight * 100).toFixed(0))} min={10} max={90} step={5} onChange={(v) => onUpdate('targetEquityWeight', v / 100)} />
      <BandNumberField id={bandId} label="Toleranzband (± %)" value={form.absoluteBandPercent} min={1} max={15} step={1} onChange={(v) => onUpdate('absoluteBandPercent', v)} />
      <BandNumberField id={horId} label="Anlagehorizont (Jahre)" value={form.horizonYears} min={5} max={40} step={1} onChange={(v) => onUpdate('horizonYears', v)} />
    </div>
  )
}

function BandTable({ result }: { result: RebalancingBandComparisonResult }) {
  const rows = [result.calendar, result.driftBand]
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-2 pr-3">Strategie</th>
            <th className="py-2 pr-3 text-right">Umschichtungen</th>
            <th className="py-2 pr-3 text-right">Laufende Abgeltungsteuer</th>
            <th className="py-2 text-right">Netto-Endvermögen</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.strategy} className="border-b">
              <td className="py-2 pr-3">{row.label}</td>
              <td className="py-2 pr-3 text-right">{row.rebalanceCount}×</td>
              <td className="py-2 pr-3 text-right">{formatCurrency(row.totalRealizedGainsTax)}</td>
              <td className="py-2 text-right font-semibold">{formatCurrency(row.netEndValue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-muted-foreground mt-2">
        Effektive Auslöseschwelle: ±{result.thresholdPercent.toFixed(1)} % · Ersparnis bei laufender Steuer:{' '}
        {formatCurrency(result.taxDragSaved)} · Netto-Vorteil Toleranzband:{' '}
        {formatCurrency(result.netWealthAdvantageDriftBand)}.
      </p>
    </div>
  )
}

export function RebalancingBandComparisonCard() {
  const [form, setForm] = useState<RebalancingBandInput>(createDefaultRebalancingBandInput)
  const result = useMemo(() => calculateRebalancingBandComparison(form), [form])

  const handleUpdate = <K extends keyof RebalancingBandInput>(key: K, value: RebalancingBandInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Toleranzband- vs. Kalender-Rebalancing (Steuervergleich)</CollapsibleCardHeader>
      <CollapsibleCardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Vergleicht jährliches Kalender-Rebalancing mit Toleranzband-Rebalancing (z. B. 5%/25%-Regel) und misst den
            deterministischen Abgeltungsteuer-Abfluss durch Gewinnrealisierungen.
          </p>
          <BandForm form={form} onUpdate={handleUpdate} />
          <BandTable result={result} />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
