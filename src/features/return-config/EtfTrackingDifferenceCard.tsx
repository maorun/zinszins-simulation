import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  calculateEtfTrackingDifference,
  createDefaultEtfTrackingDifferenceInput,
  type EtfReplicationMethod,
  type EtfTrackingDifferenceResult,
} from '@domain/etf-tracking-difference'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  initialInvestment: number
  monthlyContribution: number
  years: number
  grossIndexReturnPercent: number
  terPercent: number
  trackingDifferencePercent: number
  replicationMethod: EtfReplicationMethod
  teilfreistellungPercent: number
}

function createInitialState(): FormState {
  const d = createDefaultEtfTrackingDifferenceInput()
  return {
    initialInvestment: d.initialInvestment,
    monthlyContribution: d.monthlyContribution,
    years: d.years,
    grossIndexReturnPercent: d.grossIndexReturn * 100,
    terPercent: d.ter * 100,
    trackingDifferencePercent: d.trackingDifference * 100,
    replicationMethod: d.replicationMethod,
    teilfreistellungPercent: d.teilfreistellungRate * 100,
  }
}

function parseNumber(value: string, allowNegative = false): number {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed)) return 0
  return allowNegative ? parsed : Math.max(0, parsed)
}

function TdNumericField({
  id,
  label,
  value,
  step = 0.05,
  allowNegative = false,
  onChange,
}: {
  id: string
  label: string
  value: number
  step?: number
  allowNegative?: boolean
  onChange: (val: number) => void
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        step={step}
        value={value}
        onChange={(e) => onChange(parseNumber(e.target.value, allowNegative))}
      />
    </div>
  )
}

function EtfTrackingDifferenceForm({
  form,
  onUpdate,
}: {
  form: FormState
  onUpdate: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}) {
  const initId = useFormId('etf-td', 'initial')
  const monthlyId = useFormId('etf-td', 'monthly')
  const yearsId = useFormId('etf-td', 'years')
  const grossId = useFormId('etf-td', 'gross')
  const terId = useFormId('etf-td', 'ter')
  const tdId = useFormId('etf-td', 'td')

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <TdNumericField id={initId} label="Startkapital (€)" value={form.initialInvestment} step={1000} onChange={(v) => onUpdate('initialInvestment', v)} />
      <TdNumericField id={monthlyId} label="Monatliche Sparrate (€)" value={form.monthlyContribution} step={50} onChange={(v) => onUpdate('monthlyContribution', v)} />
      <TdNumericField id={yearsId} label="Anlagehorizont (Jahre)" value={form.years} step={1} onChange={(v) => onUpdate('years', Math.max(1, Math.floor(v)))} />
      <TdNumericField id={grossId} label="Brutto-Indexrendite (% p.a.)" value={form.grossIndexReturnPercent} step={0.5} onChange={(v) => onUpdate('grossIndexReturnPercent', v)} />
      <TdNumericField id={terId} label="TER (% p.a.)" value={form.terPercent} step={0.05} onChange={(v) => onUpdate('terPercent', v)} />
      <TdNumericField id={tdId} label="Tracking Difference (% p.a.)" value={form.trackingDifferencePercent} step={0.05} allowNegative onChange={(v) => onUpdate('trackingDifferencePercent', v)} />
    </div>
  )
}

function EtfTrackingDifferenceResults({ result }: { result: EtfTrackingDifferenceResult }) {
  const diffLabel = result.netDifference >= 0 ? 'Vorteil durch Tracking Difference' : 'Nachteil durch Tracking Difference'

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Netto-Endkapital (TER-Modell)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.terNetFinalCapital)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Netto-Endkapital (TD-Modell)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.tdNetFinalCapital)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">{diffLabel}</div>
        <div className="text-lg font-semibold">{formatCurrency(result.netDifference)}</div>
      </div>
    </div>
  )
}

export function EtfTrackingDifferenceCard() {
  const [form, setForm] = useState<FormState>(createInitialState)
  const handleUpdate = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const result = useMemo(
    () =>
      calculateEtfTrackingDifference({
        initialInvestment: form.initialInvestment,
        monthlyContribution: form.monthlyContribution,
        years: form.years,
        grossIndexReturn: form.grossIndexReturnPercent / 100,
        ter: form.terPercent / 100,
        trackingDifference: form.trackingDifferencePercent / 100,
        replicationMethod: form.replicationMethod,
        teilfreistellungRate: form.teilfreistellungPercent / 100,
        capitalGainsTaxRate: 0.26375,
      }),
    [form],
  )

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>ETF-Replikation & Tracking-Difference</CollapsibleCardHeader>
      <CollapsibleCardContent className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Vergleich von TER-basierter Kostenrechnung mit der tatsächlichen Tracking Difference (inkl. 30 % Teilfreistellung).
          Negative TD bedeutet Outperformance gegenüber dem Index (z. B. durch Swap-Steuervorteile oder Wertpapierleihe).
        </p>
        <EtfTrackingDifferenceForm form={form} onUpdate={handleUpdate} />
        <EtfTrackingDifferenceResults result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
