import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  calculateRiesterExitComparison,
  createDefaultRiesterExitComparisonInput,
  type RiesterExitComparisonInput,
  type RiesterExitComparisonResult,
} from '@domain/riester-exit-comparison'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

function parseNonNegative(value: string, max = Number.POSITIVE_INFINITY): number {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed) || parsed < 0) return 0
  return Math.min(max, parsed)
}

function ComparisonNumberField({
  id,
  label,
  value,
  step = 100,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  step?: number
  max?: number
  onChange: (val: number) => void
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="number" min={0} max={max} step={step} value={value} onChange={(e) => onChange(parseNonNegative(e.target.value, max))} />
    </div>
  )
}

function RiesterExitForm({
  form,
  onUpdate,
}: {
  form: RiesterExitComparisonInput
  onUpdate: <K extends keyof RiesterExitComparisonInput>(key: K, value: RiesterExitComparisonInput[K]) => void
}) {
  const valId = useFormId('riester-exit', 'value')
  const zulId = useFormId('riester-exit', 'zulagen')
  const contribId = useFormId('riester-exit', 'contrib')
  const horizonId = useFormId('riester-exit', 'horizon')
  const riesterRetId = useFormId('riester-exit', 'riester-ret')
  const etfRetId = useFormId('riester-exit', 'etf-ret')

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <ComparisonNumberField id={valId} label="Aktuelles Vertragsguthaben (€)" value={form.contractValue} step={1000} onChange={(v) => onUpdate('contractValue', v)} />
      <ComparisonNumberField id={zulId} label="Erhaltene Zulagen gesamt (€)" value={form.totalZulagenReceived} step={500} onChange={(v) => onUpdate('totalZulagenReceived', v)} />
      <ComparisonNumberField id={contribId} label="Jährlicher Eigenbeitrag (€)" value={form.annualOwnContribution} step={100} onChange={(v) => onUpdate('annualOwnContribution', v)} />
      <ComparisonNumberField id={horizonId} label="Anlagehorizont (Jahre)" value={form.horizonYears} step={1} max={40} onChange={(v) => onUpdate('horizonYears', Math.max(1, v))} />
      <ComparisonNumberField id={riesterRetId} label="Riester-Nettorendite (%)" value={Number((form.riesterNetReturn * 100).toFixed(2))} step={0.5} max={15} onChange={(v) => onUpdate('riesterNetReturn', v / 100)} />
      <ComparisonNumberField id={etfRetId} label="ETF-Nettorendite (%)" value={Number((form.etfNetReturn * 100).toFixed(2))} step={0.5} max={15} onChange={(v) => onUpdate('etfNetReturn', v / 100)} />
    </div>
  )
}

function RiesterExitTable({ result }: { result: RiesterExitComparisonResult }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-2 pr-3">Option</th>
            <th className="py-2 pr-3 text-right">Brutto-Endwert</th>
            <th className="py-2 pr-3 text-right">Steuer bei Entnahme</th>
            <th className="py-2 pr-3 text-right">Netto-Endvermögen</th>
            <th className="py-2 text-right">Vorteil vs. Fortführen</th>
          </tr>
        </thead>
        <tbody>
          {result.paths.map((path) => {
            const isBest = path.option === result.bestOption
            return (
              <tr key={path.option} className={`border-b ${isBest ? 'bg-green-50/70 dark:bg-green-950/30 font-semibold' : ''}`}>
                <td className="py-2 pr-3">
                  {path.label} {isBest && <span className="text-xs text-green-700 dark:text-green-300">(Favorit)</span>}
                </td>
                <td className="py-2 pr-3 text-right">{formatCurrency(path.grossEndValue)}</td>
                <td className="py-2 pr-3 text-right">{formatCurrency(path.endTax)}</td>
                <td className="py-2 pr-3 text-right">{formatCurrency(path.netEndValue)}</td>
                <td className="py-2 text-right">{path.option === 'keep' ? '—' : formatCurrency(path.deltaVsKeep)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="text-xs text-muted-foreground mt-2">
        Sofortiger Rückforderungsverlust bei Kündigung (§ 93 EStG): {formatCurrency(result.clawbackLoss)}.
      </p>
    </div>
  )
}

export function RiesterExitComparisonCard() {
  const [form, setForm] = useState<RiesterExitComparisonInput>(createDefaultRiesterExitComparisonInput)
  const result = useMemo(() => calculateRiesterExitComparison(form), [form])

  const handleUpdate = <K extends keyof RiesterExitComparisonInput>(key: K, value: RiesterExitComparisonInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Riester: Fortführen vs. Beitragsfrei vs. Kündigung (§ 93 EStG)</CollapsibleCardHeader>
      <CollapsibleCardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Vergleicht das Fortführen eines Riester-Vertrags, die Beitragsfreistellung plus ETF-Sparplan und die
            förderschädliche Kündigung (§ 93 EStG) mit ETF-Neuanlage bei identischem Eigenbeitrag.
          </p>
          <RiesterExitForm form={form} onUpdate={handleUpdate} />
          <RiesterExitTable result={result} />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
