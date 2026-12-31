import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  calculatePensionDeductionOffset,
  createDefaultPensionDeductionOffsetInput,
  type PensionDeductionOffsetResult,
} from '@domain/pension-deduction-offset'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  currentAge: number
  earlyRetirementAge: number
  expectedMonthlyPension: number
  workingMarginalTaxPercent: number
  etfAnnualReturnPercent: number
}

function createInitialState(): FormState {
  const d = createDefaultPensionDeductionOffsetInput()
  return {
    currentAge: d.currentAge,
    earlyRetirementAge: d.earlyRetirementAge,
    expectedMonthlyPension: d.expectedMonthlyPensionAtStandardAge,
    workingMarginalTaxPercent: d.workingMarginalTaxRate * 100,
    etfAnnualReturnPercent: d.etfAnnualReturn * 100,
  }
}

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function OffsetField({
  id,
  label,
  value,
  step = 1,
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

function OffsetForm({
  form,
  onUpdate,
}: {
  form: FormState
  onUpdate: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}) {
  const ageId = useFormId('grv-offset', 'age')
  const earlyId = useFormId('grv-offset', 'early')
  const penId = useFormId('grv-offset', 'pension')
  const taxId = useFormId('grv-offset', 'tax')
  const etfId = useFormId('grv-offset', 'etf')

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <OffsetField id={ageId} label="Aktuelles Alter (ab 50)" value={form.currentAge} onChange={(v) => onUpdate('currentAge', v)} />
      <OffsetField id={earlyId} label="Geplanter Rentenbeginn (Alter)" value={form.earlyRetirementAge} onChange={(v) => onUpdate('earlyRetirementAge', v)} />
      <OffsetField id={penId} label="Regelaltersrente (€/Monat)" value={form.expectedMonthlyPension} step={100} onChange={(v) => onUpdate('expectedMonthlyPension', v)} />
      <OffsetField id={taxId} label="Grenzsteuersatz Einzahlung (%)" value={form.workingMarginalTaxPercent} step={1} onChange={(v) => onUpdate('workingMarginalTaxPercent', Math.min(48, v))} />
      <OffsetField id={etfId} label="ETF-Rendite (% p.a.)" value={form.etfAnnualReturnPercent} step={0.5} onChange={(v) => onUpdate('etfAnnualReturnPercent', v)} />
    </div>
  )
}

function OffsetResults({ result }: { result: PensionDeductionOffsetResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Ausgleichsbetrag brutto (§ 187a)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.requiredGrossBuyIn)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Netto-Eigenaufwand (nach Steuer)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.netBuyInCost)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">GRV-Netto-IRR</div>
        <div className="text-lg font-semibold">{result.grvNetIrrPercent.toFixed(1)} % p.a.</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">ETF-Nettoentnahme (€/Monat)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.etfMonthlyNetWithdrawal)}</div>
      </div>
    </div>
  )
}

export function PensionDeductionOffsetCard() {
  const [form, setForm] = useState<FormState>(createInitialState)
  const handleUpdate = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const result = useMemo(() => {
    const d = createDefaultPensionDeductionOffsetInput()
    return calculatePensionDeductionOffset({
      ...d,
      currentAge: form.currentAge,
      earlyRetirementAge: form.earlyRetirementAge,
      expectedMonthlyPensionAtStandardAge: form.expectedMonthlyPension,
      workingMarginalTaxRate: form.workingMarginalTaxPercent / 100,
      etfAnnualReturn: form.etfAnnualReturnPercent / 100,
    })
  }, [form])

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Rentenabschlags-Ausgleich (§ 187a SGB VI)</CollapsibleCardHeader>
      <CollapsibleCardContent className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Berechnung der freiwilligen Ausgleichszahlung ab 50 Jahren (§ 187a SGB VI) zum Ausgleich von
          Abschlägen bei vorzeitigem Rentenbeginn (0,3 %/Monat) inklusive Steuerersparnis und Netto-IRR-Vergleich.
        </p>
        <OffsetForm form={form} onUpdate={handleUpdate} />
        <OffsetResults result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
