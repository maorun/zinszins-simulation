import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Switch } from '~/components/ui/switch'
import {
  calculatePkvEntlastungComparison,
  createDefaultPkvEntlastungInput,
  type PkvEntlastungResult,
} from '@domain/health-care-insurance/pkv-entlastung'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  currentAge: number
  retirementAge: number
  horizonAge: number
  monthlyBetPremium: number
  isEmployee: boolean
  remainingEmployerSubsidyCap: number
  taxDeductiblePercent: number
  workingTaxPercent: number
  retirementTaxPercent: number
  monthlyRetirementRelief: number
  etfReturnPercent: number
}

function createInitialState(): FormState {
  const d = createDefaultPkvEntlastungInput()
  return {
    currentAge: d.currentAge,
    retirementAge: d.retirementAge,
    horizonAge: d.horizonAge,
    monthlyBetPremium: d.monthlyBetPremium,
    isEmployee: d.isEmployee,
    remainingEmployerSubsidyCap: d.remainingEmployerSubsidyCap,
    taxDeductiblePercent: d.taxDeductibleShare * 100,
    workingTaxPercent: d.workingMarginalTaxRate * 100,
    retirementTaxPercent: d.retirementMarginalTaxRate * 100,
    monthlyRetirementRelief: d.monthlyRetirementRelief,
    etfReturnPercent: d.etfReturnRate * 100,
  }
}

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function NumField({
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

function PkvEntlastungForm({
  form,
  onUpdate,
}: {
  form: FormState
  onUpdate: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}) {
  const ageId = useFormId('pkv-bet', 'age')
  const retAgeId = useFormId('pkv-bet', 'ret-age')
  const premId = useFormId('pkv-bet', 'premium')
  const reliefId = useFormId('pkv-bet', 'relief')
  const capId = useFormId('pkv-bet', 'cap')
  const etfId = useFormId('pkv-bet', 'etf')
  const empId = useFormId('pkv-bet', 'employee')

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <NumField id={ageId} label="Aktuelles Alter" value={form.currentAge} onChange={(v) => onUpdate('currentAge', v)} />
        <NumField id={retAgeId} label="Rentenalter" value={form.retirementAge} onChange={(v) => onUpdate('retirementAge', v)} />
        <NumField id={premId} label="BET-Beitrag (€/Monat)" value={form.monthlyBetPremium} step={10} onChange={(v) => onUpdate('monthlyBetPremium', v)} />
        <NumField id={reliefId} label="Entlastung im Alter (€/Monat)" value={form.monthlyRetirementRelief} step={25} onChange={(v) => onUpdate('monthlyRetirementRelief', v)} />
        <NumField id={capId} label="Freier AG-Zuschuss-Rest (€/Monat)" value={form.remainingEmployerSubsidyCap} step={10} onChange={(v) => onUpdate('remainingEmployerSubsidyCap', v)} />
        <NumField id={etfId} label="ETF-Rendite (% p.a.)" value={form.etfReturnPercent} step={0.5} onChange={(v) => onUpdate('etfReturnPercent', v)} />
      </div>
      <div className="flex items-center space-x-3">
        <Switch id={empId} checked={form.isEmployee} onCheckedChange={(c) => onUpdate('isEmployee', c)} />
        <Label htmlFor={empId}>Angestellt (50 % Arbeitgeberzuschuss bis zur Höchstgrenze)</Label>
      </div>
    </div>
  )
}

function PkvEntlastungResults({ result }: { result: PkvEntlastungResult }) {
  const banner =
    result.recommendedOption === 'bet'
      ? `Beitragsentlastungstarif vorteilhaft (Vorteil bis Planungshorizont: ${formatCurrency(result.betAdvantageAtHorizon)})`
      : `ETF-Anlage vorteilhaft (Vorteil bis Planungshorizont: ${formatCurrency(Math.abs(result.betAdvantageAtHorizon))})`

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-lg border bg-muted/40 text-sm font-medium">{banner}</div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3 rounded-lg border bg-card">
          <div className="text-xs text-muted-foreground">AG-Zuschuss / Steuerersparnis</div>
          <div className="text-lg font-semibold">
            {formatCurrency(result.monthlyEmployerSubsidy)} / {formatCurrency(result.monthlyTaxSavingsWorking)}
          </div>
        </div>
        <div className="p-3 rounded-lg border bg-card">
          <div className="text-xs text-muted-foreground">Netto-Eigenanteil (€/Monat)</div>
          <div className="text-lg font-semibold">{formatCurrency(result.netMonthlyOutOfPocket)}</div>
        </div>
        <div className="p-3 rounded-lg border bg-card">
          <div className="text-xs text-muted-foreground">ETF-Kapital bei Rentenbeginn</div>
          <div className="text-lg font-semibold">{formatCurrency(result.etfCapitalAtRetirement)}</div>
        </div>
        <div className="p-3 rounded-lg border bg-card">
          <div className="text-xs text-muted-foreground">Break-Even-Alter (BET)</div>
          <div className="text-lg font-semibold">
            {result.breakevenAge !== null ? `${result.breakevenAge} Jahre` : 'ETF reicht bis Horizont'}
          </div>
        </div>
      </div>
    </div>
  )
}

export function PkvEntlastungCard() {
  const [form, setForm] = useState<FormState>(createInitialState)
  const handleUpdate = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const result = useMemo(
    () =>
      calculatePkvEntlastungComparison({
        currentAge: form.currentAge,
        retirementAge: form.retirementAge,
        horizonAge: form.horizonAge,
        monthlyBetPremium: form.monthlyBetPremium,
        isEmployee: form.isEmployee,
        remainingEmployerSubsidyCap: form.remainingEmployerSubsidyCap,
        taxDeductibleShare: form.taxDeductiblePercent / 100,
        workingMarginalTaxRate: form.workingTaxPercent / 100,
        retirementMarginalTaxRate: form.retirementTaxPercent / 100,
        monthlyRetirementRelief: form.monthlyRetirementRelief,
        etfReturnRate: form.etfReturnPercent / 100,
        etfEffectiveTaxRate: 0.184625,
      }),
    [form],
  )

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>PKV Altersrückstellungen & Beitragsentlastung</CollapsibleCardHeader>
      <CollapsibleCardContent className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Vergleich eines PKV-Beitragsentlastungstarifs (inkl. Arbeitgeberzuschuss und Absetzbarkeit nach § 10 Abs. 1 Nr. 3 EStG)
          mit der privaten ETF-Anlage des identischen Netto-Eigenanteils.
        </p>
        <PkvEntlastungForm form={form} onUpdate={handleUpdate} />
        <PkvEntlastungResults result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
