import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  calculateFlexirente,
  createDefaultFlexirenteInput,
  type FlexirenteResult,
} from '@domain/statutory-pension-flexirente'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  baseMonthlyPension: number
  deferralMonths: number
  partialPensionPercent: number
  retirementStartYear: number
  marginalTaxPercent: number
}

function createInitialState(): FormState {
  const d = createDefaultFlexirenteInput()
  return {
    baseMonthlyPension: d.baseMonthlyPension,
    deferralMonths: d.deferralMonths,
    partialPensionPercent: d.partialPensionShareDuringDeferral * 100,
    retirementStartYear: d.retirementStartYear,
    marginalTaxPercent: d.marginalTaxRate * 100,
  }
}

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function FlexField({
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

function FlexirenteForm({
  form,
  onUpdate,
}: {
  form: FormState
  onUpdate: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}) {
  const baseId = useFormId('flexirente', 'base')
  const monthsId = useFormId('flexirente', 'months')
  const shareId = useFormId('flexirente', 'share')
  const yearId = useFormId('flexirente', 'year')
  const taxId = useFormId('flexirente', 'tax')

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <FlexField id={baseId} label="Regelaltersrente brutto (€/Monat)" value={form.baseMonthlyPension} step={50} onChange={(v) => onUpdate('baseMonthlyPension', v)} />
      <FlexField id={monthsId} label="Aufschub (Monate)" value={form.deferralMonths} onChange={(v) => onUpdate('deferralMonths', Math.min(60, Math.floor(v)))} />
      <FlexField id={shareId} label="Teilrente während Aufschub (%)" value={form.partialPensionPercent} step={10} onChange={(v) => onUpdate('partialPensionPercent', Math.min(100, v))} />
      <FlexField id={yearId} label="Rentenbeginn (Jahr)" value={form.retirementStartYear} onChange={(v) => onUpdate('retirementStartYear', Math.floor(v))} />
      <FlexField id={taxId} label="Grenzsteuersatz im Alter (%)" value={form.marginalTaxPercent} step={1} onChange={(v) => onUpdate('marginalTaxPercent', Math.min(48, v))} />
    </div>
  )
}

function FlexirenteResults({ result }: { result: FlexirenteResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Zuschlag (§ 77 SGB VI)</div>
        <div className="text-lg font-semibold">+{result.effectiveBonusPercent.toFixed(1)} %</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Bruttorente nach Aufschub</div>
        <div className="text-lg font-semibold">{formatCurrency(result.monthlyGrossAfterDeferral)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Nettorente (§ 22 EStG)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.monthlyNetAfterDeferral)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Amortisation (Break-Even)</div>
        <div className="text-lg font-semibold">
          {result.breakevenYears !== null ? `${result.breakevenYears} Jahre` : '—'}
        </div>
      </div>
    </div>
  )
}

export function FlexirenteCard() {
  const [form, setForm] = useState<FormState>(createInitialState)
  const handleUpdate = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const result = useMemo(
    () =>
      calculateFlexirente({
        baseMonthlyPension: form.baseMonthlyPension,
        deferralMonths: form.deferralMonths,
        partialPensionShareDuringDeferral: form.partialPensionPercent / 100,
        retirementStartYear: form.retirementStartYear,
        marginalTaxRate: form.marginalTaxPercent / 100,
      }),
    [form],
  )

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Flexirente & Rentenaufschub (§ 77 SGB VI)</CollapsibleCardHeader>
      <CollapsibleCardContent className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Berechnung des Rentenzuschlags bei aufgeschobenem Rentenbeginn (+0,5 % pro Monat nach § 77 SGB VI) sowie der
          Teilrenten-Option (Flexirente, § 42 SGB VI) inklusive Besteuerungsanteil nach § 22 EStG.
        </p>
        <FlexirenteForm form={form} onUpdate={handleUpdate} />
        <FlexirenteResults result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
