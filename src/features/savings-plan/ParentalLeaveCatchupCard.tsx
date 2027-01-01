import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  calculateParentalLeaveCatchup,
  createDefaultParentalLeaveCatchupInput,
  type ParentalLeaveCatchupInput,
  type ParentalLeaveCatchupResult,
} from '@domain/parental-leave-catchup'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

function parseNonNegative(value: string, min = 0, max = Number.POSITIVE_INFINITY): number {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed)) return min
  return Math.min(max, Math.max(min, parsed))
}

function CatchupNumberField({
  id,
  label,
  value,
  step = 50,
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

function CatchupForm({
  form,
  onUpdate,
}: {
  form: ParentalLeaveCatchupInput
  onUpdate: <K extends keyof ParentalLeaveCatchupInput>(key: K, value: ParentalLeaveCatchupInput[K]) => void
}) {
  const rateId = useFormId('parental-catchup', 'rate')
  const pauseId = useFormId('parental-catchup', 'pause-months')
  const horizonId = useFormId('parental-catchup', 'horizon')
  const returnId = useFormId('parental-catchup', 'return')

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <CatchupNumberField id={rateId} label="Reguläre Sparrate (€/Monat)" value={form.monthlySavingsRate} onChange={(v) => onUpdate('monthlySavingsRate', v)} />
      <CatchupNumberField id={pauseId} label="Elternzeit-Pause (Monate)" value={form.pauseDurationMonths} min={6} max={36} step={3} onChange={(v) => onUpdate('pauseDurationMonths', v)} />
      <CatchupNumberField id={horizonId} label="Gesamtlaufzeit (Jahre)" value={form.totalYears} min={5} max={45} step={1} onChange={(v) => onUpdate('totalYears', v)} />
      <CatchupNumberField id={returnId} label="Erwartete Rendite (% p.a.)" value={Number((form.annualReturnRate * 100).toFixed(2))} max={15} step={0.5} onChange={(v) => onUpdate('annualReturnRate', v / 100)} />
    </div>
  )
}

function CatchupResults({ result }: { result: ParentalLeaveCatchupResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Endkapital ohne Pause</div>
        <div className="text-lg font-semibold">{formatCurrency(result.withoutPauseEndingCapital)}</div>
      </div>
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Endkapital mit Pause</div>
        <div className="text-lg font-semibold">{formatCurrency(result.withPauseEndingCapital)}</div>
      </div>
      <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
        <div className="text-xs text-muted-foreground">Kapitallücke durch Pause</div>
        <div className="text-lg font-bold text-amber-800 dark:text-amber-300">
          {formatCurrency(result.shortfall)}
        </div>
      </div>
      <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
        <div className="text-xs text-muted-foreground">Aufhol-Sparrate danach</div>
        <div className="text-lg font-bold text-blue-700 dark:text-blue-300">
          {formatCurrency(result.requiredCatchUpMonthlyRate)} / Mon.
        </div>
        <div className="text-xs text-muted-foreground">
          +{formatCurrency(result.additionalMonthlyRate)} (+{result.catchUpPercentageIncrease.toFixed(1)} %)
        </div>
      </div>
    </div>
  )
}

export function ParentalLeaveCatchupCard() {
  const [form, setForm] = useState<ParentalLeaveCatchupInput>(createDefaultParentalLeaveCatchupInput)
  const result = useMemo(() => calculateParentalLeaveCatchup(form), [form])

  const handleUpdate = <K extends keyof ParentalLeaveCatchupInput>(
    key: K,
    value: ParentalLeaveCatchupInput[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Elternzeit-Sparpause &amp; Aufholraten-Rechner</CollapsibleCardHeader>
      <CollapsibleCardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Berechnet die durch eine 6- bis 36-monatige Elternzeit-Sparpause entstehende Endkapitallücke sowie die
            danach erforderliche monatliche Aufhol-Sparrate.
          </p>
          <CatchupForm form={form} onUpdate={handleUpdate} />
          <CatchupResults result={result} />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
