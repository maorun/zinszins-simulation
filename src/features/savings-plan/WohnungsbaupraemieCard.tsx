import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Switch } from '~/components/ui/switch'
import {
  createDefaultWohnungsbaupraemieInput,
  projectWohnungsbaupraemie,
  type WohnungsbaupraemieFilingMode,
  type WohnungsbaupraemieProjectionResult,
} from '@domain/wohnungsbaupraemie'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  annualSavings: number
  taxableIncome: number
  filingMode: WohnungsbaupraemieFilingMode
  years: number
  annualInterestPercent: number
}

function createInitialFormState(): FormState {
  const defaults = createDefaultWohnungsbaupraemieInput()
  return {
    annualSavings: defaults.annualSavings,
    taxableIncome: defaults.taxableIncome,
    filingMode: defaults.filingMode,
    years: defaults.years,
    annualInterestPercent: defaults.annualInterestRate * 100,
  }
}

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function NumericField({
  id,
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  id: string
  label: string
  min: number
  max?: number
  step: number
  value: number
  onChange: (value: number) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseNonNegative(e.target.value))}
      />
    </div>
  )
}

function WohnungsbaupraemieNumericGrid({
  form,
  onUpdate,
}: {
  form: FormState
  onUpdate: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}) {
  const savingsId = useFormId('wohnungsbaupraemie', 'savings')
  const incomeId = useFormId('wohnungsbaupraemie', 'income')
  const yearsId = useFormId('wohnungsbaupraemie', 'years')
  const interestId = useFormId('wohnungsbaupraemie', 'interest')

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <NumericField
        id={savingsId}
        label="Jährliche Sparleistung (€)"
        min={0}
        step={50}
        value={form.annualSavings}
        onChange={(v) => onUpdate('annualSavings', v)}
      />
      <NumericField
        id={incomeId}
        label="Zu versteuerndes Einkommen (€)"
        min={0}
        step={1000}
        value={form.taxableIncome}
        onChange={(v) => onUpdate('taxableIncome', v)}
      />
      <NumericField
        id={yearsId}
        label="Laufzeit (Jahre)"
        min={1}
        max={40}
        step={1}
        value={form.years}
        onChange={(v) => onUpdate('years', Math.max(1, Math.floor(v)))}
      />
      <NumericField
        id={interestId}
        label="Guthabenzins (% p.a.)"
        min={0}
        max={15}
        step={0.1}
        value={form.annualInterestPercent}
        onChange={(v) => onUpdate('annualInterestPercent', v)}
      />
    </div>
  )
}

function WohnungsbaupraemieFormFields({
  form,
  onUpdate,
}: {
  form: FormState
  onUpdate: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}) {
  const coupleId = useFormId('wohnungsbaupraemie', 'couple')

  return (
    <div className="space-y-4">
      <WohnungsbaupraemieNumericGrid form={form} onUpdate={onUpdate} />
      <div className="flex items-center space-x-3">
        <Switch
          id={coupleId}
          checked={form.filingMode === 'couple'}
          onCheckedChange={(checked) => onUpdate('filingMode', checked ? 'couple' : 'individual')}
        />
        <Label htmlFor={coupleId}>Zusammenveranlagung (Ehe-/Lebenspartner: 70.000 € Grenze, max. 1.400 €/Jahr)</Label>
      </div>
    </div>
  )
}

function getStatusMessage(result: WohnungsbaupraemieProjectionResult): string {
  if (!result.isIncomeEligible) {
    return `Einkommensgrenze überschritten (max. ${formatCurrency(result.incomeLimit)} zvE) – keine Wohnungsbauprämie.`
  }
  if (!result.meetsMinimumSavings) {
    return 'Mindestsparleistung von 50 € pro Jahr nicht erreicht – keine Wohnungsbauprämie.'
  }
  return `Förderberechtigt: 10 % Prämie auf bis zu ${formatCurrency(result.maxEligibleSavings)} pro Jahr.`
}

function WohnungsbaupraemieResults({ result }: { result: WohnungsbaupraemieProjectionResult }) {
  const statusClass = result.isEligible
    ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200'
    : 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200'

  return (
    <div className="space-y-4">
      <div className={`p-3 rounded-lg border text-sm font-medium ${statusClass}`}>
        {getStatusMessage(result)}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3 rounded-lg border bg-card">
          <div className="text-xs text-muted-foreground">Jährliche Wohnungsbauprämie</div>
          <div className="text-lg font-semibold">{formatCurrency(result.annualBonus)}</div>
        </div>
        <div className="p-3 rounded-lg border bg-card">
          <div className="text-xs text-muted-foreground">Prämie gesamt ({result.years} Jahre)</div>
          <div className="text-lg font-semibold">{formatCurrency(result.totalBonus)}</div>
        </div>
        <div className="p-3 rounded-lg border bg-card">
          <div className="text-xs text-muted-foreground">Eigene Einzahlungen</div>
          <div className="text-lg font-semibold">{formatCurrency(result.totalOwnContributions)}</div>
        </div>
        <div className="p-3 rounded-lg border bg-card">
          <div className="text-xs text-muted-foreground">Endkapital (inkl. Zinsen)</div>
          <div className="text-lg font-semibold">{formatCurrency(result.finalCapital)}</div>
        </div>
      </div>
    </div>
  )
}

export function WohnungsbaupraemieCard() {
  const [form, setForm] = useState<FormState>(createInitialFormState)

  const handleUpdate = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const result = useMemo(
    () =>
      projectWohnungsbaupraemie({
        annualSavings: form.annualSavings,
        taxableIncome: form.taxableIncome,
        filingMode: form.filingMode,
        years: form.years,
        annualInterestRate: form.annualInterestPercent / 100,
      }),
    [form],
  )

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Wohnungsbauprämie (§ 2 WoPG)</CollapsibleCardHeader>
      <CollapsibleCardContent className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Berechnung der staatlichen Wohnungsbauprämie (10 % auf bis zu 700 € / 1.400 € Sparleistung pro Jahr)
          inklusive Einkommensgrenzen (35.000 € / 70.000 € zvE) und Laufzeit-Projektion.
        </p>
        <WohnungsbaupraemieFormFields form={form} onUpdate={handleUpdate} />
        <WohnungsbaupraemieResults result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
