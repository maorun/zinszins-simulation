import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  calculateSplittingComparison,
  createDefaultSplittingComparisonInput,
  type SplittingComparisonResult,
} from '@domain/splitting-comparison'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  aOther: number
  aCap: number
  bOther: number
  bCap: number
}

function createInitialState(): FormState {
  const d = createDefaultSplittingComparisonInput()
  return {
    aOther: d.partnerA.taxableOtherIncome,
    aCap: d.partnerA.capitalGains,
    bOther: d.partnerB.taxableOtherIncome,
    bCap: d.partnerB.capitalGains,
  }
}

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function SplitField({
  id,
  label,
  value,
  step = 1000,
  onChange,
}: {
  id: string
  label: string
  value: number
  step?: number
  onChange: (val: number) => void
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min={0}
        step={step}
        value={value}
        onChange={(e) => onChange(parseNonNegative(e.target.value))}
      />
    </div>
  )
}

function SplittingForm({
  form,
  onUpdate,
}: {
  form: FormState
  onUpdate: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}) {
  const aIncId = useFormId('splitting', 'a-other')
  const aCapId = useFormId('splitting', 'a-cap')
  const bIncId = useFormId('splitting', 'b-other')
  const bCapId = useFormId('splitting', 'b-cap')

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <SplitField id={aIncId} label="Partner A: Einkünfte zvE (€)" value={form.aOther} onChange={(v) => onUpdate('aOther', v)} />
      <SplitField id={aCapId} label="Partner A: Kapitalerträge (€)" value={form.aCap} step={500} onChange={(v) => onUpdate('aCap', v)} />
      <SplitField id={bIncId} label="Partner B: Einkünfte zvE (€)" value={form.bOther} onChange={(v) => onUpdate('bOther', v)} />
      <SplitField id={bCapId} label="Partner B: Kapitalerträge (€)" value={form.bCap} step={500} onChange={(v) => onUpdate('bCap', v)} />
    </div>
  )
}

function SplittingResults({ result }: { result: SplittingComparisonResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Einzelveranlagung (Summe)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.totalIndividualTax)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Zusammenveranlagung (Splitting)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.totalJointTax)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Splitting-Vorteil (§ 32a Abs. 5)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.splittingAdvantage)}</div>
      </div>
    </div>
  )
}

export function SplittingComparisonCard() {
  const [form, setForm] = useState<FormState>(createInitialState)
  const handleUpdate = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const result = useMemo(
    () =>
      calculateSplittingComparison({
        partnerA: { taxableOtherIncome: form.aOther, capitalGains: form.aCap },
        partnerB: { taxableOtherIncome: form.bOther, capitalGains: form.bCap },
      }),
    [form],
  )

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Ehegattensplitting vs. Einzelveranlagung</CollapsibleCardHeader>
      <CollapsibleCardContent className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Vergleich zwischen Zusammenveranlagung (§ 32a Abs. 5 EStG Splittingtarif) und Einzelveranlagung
          bei gemischten Gehalts-, Renten- und Kapitalerträgen inklusive Günstigerprüfung.
        </p>
        <SplittingForm form={form} onUpdate={handleUpdate} />
        <SplittingResults result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
