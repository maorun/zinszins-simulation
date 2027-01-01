import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { RadioTile, RadioTileGroup } from '~/components/ui/radio-tile'
import {
  calculateStiftungDeduction,
  createDefaultStiftungDeductionInput,
  type StiftungAllocationMode,
  type StiftungDeductionInput,
  type StiftungDeductionResult,
  type StiftungFilingStatus,
} from '@domain/stiftung-deduction'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

function parseBounded(value: string, min = 0, max = Number.POSITIVE_INFINITY): number {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed)) return min
  return Math.min(max, Math.max(min, parsed))
}

function StiftungNumberField({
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
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseBounded(e.target.value, min, max))}
      />
    </div>
  )
}

function StiftungForm({
  form,
  onUpdate,
}: {
  form: StiftungDeductionInput
  onUpdate: <K extends keyof StiftungDeductionInput>(key: K, value: StiftungDeductionInput[K]) => void
}) {
  const filingName = useFormId('stiftung', 'filing')
  const allocationName = useFormId('stiftung', 'allocation')
  const amountId = useFormId('stiftung', 'amount')
  const yearsId = useFormId('stiftung', 'years')
  const taxRateId = useFormId('stiftung', 'tax-rate')
  const incomeId = useFormId('stiftung', 'income')

  return (
    <div className="space-y-4">
      <RadioTileGroup
        name={filingName}
        value={form.filingStatus}
        onValueChange={(v) => onUpdate('filingStatus', v as StiftungFilingStatus)}
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        <RadioTile value="single" label="Einzelveranlagung">Höchstbetrag 1.000.000 € in 10 Jahren</RadioTile>
        <RadioTile value="married" label="Zusammenveranlagung">Höchstbetrag 2.000.000 € in 10 Jahren</RadioTile>
      </RadioTileGroup>
      <RadioTileGroup
        name={allocationName}
        value={form.allocationMode}
        onValueChange={(v) => onUpdate('allocationMode', v as StiftungAllocationMode)}
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        <RadioTile value="equal" label="Gleichmäßige Verteilung">Aufteilung gleichmäßig über den Zeitraum</RadioTile>
        <RadioTile value="frontloaded" label="Vorgezogene Nutzung">Maximaler Abzug bis zum Jahreseinkommen</RadioTile>
      </RadioTileGroup>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StiftungNumberField id={amountId} label="Zustiftung (€)" value={form.endowmentAmount} step={10000} onChange={(v) => onUpdate('endowmentAmount', v)} />
        <StiftungNumberField id={yearsId} label="Verteilungsjahre (1–10)" value={form.distributionYears} min={1} max={10} step={1} onChange={(v) => onUpdate('distributionYears', v)} />
        <StiftungNumberField id={taxRateId} label="Grenzsteuersatz (%)" value={form.marginalTaxRatePercent} min={0} max={45} step={1} onChange={(v) => onUpdate('marginalTaxRatePercent', v)} />
        <StiftungNumberField id={incomeId} label="Zu verst. Einkommen/J. (€)" value={form.annualTaxableIncome} step={5000} onChange={(v) => onUpdate('annualTaxableIncome', v)} />
      </div>
    </div>
  )
}

function StiftungResults({ result }: { result: StiftungDeductionResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Abzugsfähiges Kapital</div>
        <div className="text-lg font-semibold">{formatCurrency(result.deductibleTotal)}</div>
      </div>
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Effektive Netto-Kosten</div>
        <div className="text-lg font-semibold">{formatCurrency(result.effectiveNetCost)}</div>
      </div>
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Ungenutzter Vortrag</div>
        <div className="text-lg font-semibold">{formatCurrency(result.unusedCarryforward)}</div>
      </div>
      <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
        <div className="text-xs text-muted-foreground">Steuerersparnis ({result.effectiveDiscountPercent.toFixed(1)} %)</div>
        <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
          {formatCurrency(result.totalTaxSavings)}
        </div>
      </div>
    </div>
  )
}

export function StiftungDeductionCard() {
  const [form, setForm] = useState<StiftungDeductionInput>(() => createDefaultStiftungDeductionInput())
  const result = useMemo(() => calculateStiftungDeduction(form), [form])

  const updateField = <K extends keyof StiftungDeductionInput>(key: K, value: StiftungDeductionInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader titleClassName="text-lg">
        🏛️ Stiftungs-Vermögensstock-Planer (§ 10b Abs. 1a EStG)
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Berechnet die 10-Jahres-Verteilung von Zustiftungen in den Vermögensstock einer gemeinnützigen Stiftung
            (1 Mio. € / 2 Mio. € Höchstbetrag) inklusive Einkommensteuerersparnis.
          </p>
          <StiftungForm form={form} onUpdate={updateField} />
          <StiftungResults result={result} />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
