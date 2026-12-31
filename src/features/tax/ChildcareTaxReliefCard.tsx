import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Switch } from '~/components/ui/switch'
import {
  calculateChildcareTaxRelief,
  createDefaultChildcareTaxReliefInput,
  type ChildcareTaxReliefResult,
} from '@domain/childcare-tax-relief'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  numberOfChildren: number
  annualChildcareCostPerChild: number
  taxableIncome: number
  isJointFiling: boolean
  yearsOfChildcare: number
  totalInvestmentHorizonYears: number
  etfAnnualReturnPercent: number
}

function createInitialState(): FormState {
  const d = createDefaultChildcareTaxReliefInput()
  return {
    numberOfChildren: d.numberOfChildren,
    annualChildcareCostPerChild: d.annualChildcareCostPerChild,
    taxableIncome: d.taxableIncome,
    isJointFiling: d.isJointFiling,
    yearsOfChildcare: d.yearsOfChildcare,
    totalInvestmentHorizonYears: d.totalInvestmentHorizonYears,
    etfAnnualReturnPercent: d.etfAnnualReturn * 100,
  }
}

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function ChildcareField({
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

function ChildcareForm({
  form,
  onUpdate,
}: {
  form: FormState
  onUpdate: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}) {
  const kidsId = useFormId('childcare', 'kids')
  const costId = useFormId('childcare', 'cost')
  const incId = useFormId('childcare', 'income')
  const yearsId = useFormId('childcare', 'years')
  const horId = useFormId('childcare', 'horizon')
  const retId = useFormId('childcare', 'return')
  const jointId = useFormId('childcare', 'joint')

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ChildcareField id={kidsId} label="Anzahl Kinder" value={form.numberOfChildren} onChange={(v) => onUpdate('numberOfChildren', Math.floor(v))} />
        <ChildcareField id={costId} label="Betreuungskosten/Kind (€/Jahr)" value={form.annualChildcareCostPerChild} step={250} onChange={(v) => onUpdate('annualChildcareCostPerChild', v)} />
        <ChildcareField id={incId} label="Zu versteuerndes Einkommen (€)" value={form.taxableIncome} step={1000} onChange={(v) => onUpdate('taxableIncome', v)} />
        <ChildcareField id={yearsId} label="Betreuungsdauer (Jahre)" value={form.yearsOfChildcare} onChange={(v) => onUpdate('yearsOfChildcare', Math.floor(v))} />
        <ChildcareField id={horId} label="Anlagehorizont (Jahre)" value={form.totalInvestmentHorizonYears} onChange={(v) => onUpdate('totalInvestmentHorizonYears', Math.floor(v))} />
        <ChildcareField id={retId} label="ETF-Rendite (% p.a.)" value={form.etfAnnualReturnPercent} step={0.5} onChange={(v) => onUpdate('etfAnnualReturnPercent', v)} />
      </div>
      <div className="flex items-center space-x-3">
        <Switch id={jointId} checked={form.isJointFiling} onCheckedChange={(c) => onUpdate('isJointFiling', c)} />
        <Label htmlFor={jointId}>Zusammenveranlagung (Ehegattensplitting)</Label>
      </div>
    </div>
  )
}

function ChildcareResults({ result }: { result: ChildcareTaxReliefResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Absetzbar gesamt (€/Jahr)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.totalAnnualDeduction)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Steuerersparnis (€/Jahr)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.annualIncomeTaxSavings)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Monatlicher Spar-Boost</div>
        <div className="text-lg font-semibold">{formatCurrency(result.monthlyTaxSavingsCashflow)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">ETF-Endkapital aus Ersparnis</div>
        <div className="text-lg font-semibold">{formatCurrency(result.etfNetCapitalAtHorizon)}</div>
      </div>
    </div>
  )
}

export function ChildcareTaxReliefCard() {
  const [form, setForm] = useState<FormState>(createInitialState)
  const handleUpdate = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const result = useMemo(
    () =>
      calculateChildcareTaxRelief({
        numberOfChildren: form.numberOfChildren,
        annualChildcareCostPerChild: form.annualChildcareCostPerChild,
        taxableIncome: form.taxableIncome,
        isJointFiling: form.isJointFiling,
        yearsOfChildcare: form.yearsOfChildcare,
        totalInvestmentHorizonYears: form.totalInvestmentHorizonYears,
        etfAnnualReturn: form.etfAnnualReturnPercent / 100,
      }),
    [form],
  )

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Kinderbetreuungskosten & Spar-Boost (§ 10 EStG)</CollapsibleCardHeader>
      <CollapsibleCardContent className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Berechnet die Einkommensteuer-Ersparnis aus absetzbaren Kinderbetreuungskosten (80 % bis max. 4.800 €
          pro Kind ab 2025) und den Vermögensaufbau bei Anlage der Ersparnis in einen ETF.
        </p>
        <ChildcareForm form={form} onUpdate={handleUpdate} />
        <ChildcareResults result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
