import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Switch } from '~/components/ui/switch'
import {
  calculateImmobilienSpeculation,
  createDefaultImmobilienSpeculationInput,
  type ImmobilienSpeculationResult,
} from '@domain/immobilien-speculation'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  purchasePrice: number
  acquisitionCosts: number
  salePrice: number
  sellingCosts: number
  holdingYears: number
  otherTaxableIncome: number
  isJointFiling: boolean
}

function createInitialState(): FormState {
  const d = createDefaultImmobilienSpeculationInput()
  return {
    purchasePrice: d.purchasePrice,
    acquisitionCosts: d.acquisitionCosts,
    salePrice: d.salePrice,
    sellingCosts: d.sellingCosts,
    holdingYears: d.holdingYears,
    otherTaxableIncome: d.otherTaxableIncome,
    isJointFiling: d.isJointFiling,
  }
}

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function SpecField({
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

function SpeculationForm({
  form,
  onUpdate,
}: {
  form: FormState
  onUpdate: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}) {
  const buyId = useFormId('immo-spec', 'buy')
  const acqId = useFormId('immo-spec', 'acq')
  const saleId = useFormId('immo-spec', 'sale')
  const sellId = useFormId('immo-spec', 'sell')
  const yearsId = useFormId('immo-spec', 'years')
  const incId = useFormId('immo-spec', 'income')
  const jointId = useFormId('immo-spec', 'joint')

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SpecField id={buyId} label="Kaufpreis (€)" value={form.purchasePrice} step={5000} onChange={(v) => onUpdate('purchasePrice', v)} />
        <SpecField id={acqId} label="Kaufnebenkosten (€)" value={form.acquisitionCosts} step={1000} onChange={(v) => onUpdate('acquisitionCosts', v)} />
        <SpecField id={saleId} label="Verkaufspreis (€)" value={form.salePrice} step={5000} onChange={(v) => onUpdate('salePrice', v)} />
        <SpecField id={sellId} label="Verkaufskosten (€)" value={form.sellingCosts} step={500} onChange={(v) => onUpdate('sellingCosts', v)} />
        <SpecField id={yearsId} label="Haltedauer (Jahre)" value={form.holdingYears} step={1} onChange={(v) => onUpdate('holdingYears', v)} />
        <SpecField id={incId} label="Übriges zvE (€/Jahr)" value={form.otherTaxableIncome} step={1000} onChange={(v) => onUpdate('otherTaxableIncome', v)} />
      </div>
      <div className="flex items-center space-x-3">
        <Switch id={jointId} checked={form.isJointFiling} onCheckedChange={(c) => onUpdate('isJointFiling', c)} />
        <Label htmlFor={jointId}>Zusammenveranlagung (Ehegattensplitting)</Label>
      </div>
    </div>
  )
}

function SpeculationResults({ result }: { result: ImmobilienSpeculationResult }) {
  const statusText = result.isWithinSpeculationPeriod
    ? `Innerhalb der 10-Jahres-Frist: AfA-Rückholung (${formatCurrency(result.cumulativeAfa)}) erhöht den steuerpflichtigen Gewinn auf ${formatCurrency(result.taxableGainIfSoldNow)}.`
    : 'Ab 10 Jahren Haltedauer: Verkauf nach § 23 EStG vollständig steuerfrei.'

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-lg border bg-muted/40 text-sm font-medium">{statusText}</div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-3 rounded-lg border bg-card">
          <div className="text-xs text-muted-foreground">Spekulationssteuer bei Sofortverkauf</div>
          <div className="text-lg font-semibold">{formatCurrency(result.speculationTaxIfSoldNow)}</div>
        </div>
        <div className="p-3 rounded-lg border bg-card">
          <div className="text-xs text-muted-foreground">Netto-Erlös sofort</div>
          <div className="text-lg font-semibold">{formatCurrency(result.netProceedsIfSoldNow)}</div>
        </div>
        <div className="p-3 rounded-lg border bg-card">
          <div className="text-xs text-muted-foreground">Steuerersparnis ab Jahr 10</div>
          <div className="text-lg font-semibold">{formatCurrency(result.taxSavedByWaiting)}</div>
        </div>
      </div>
    </div>
  )
}

export function ImmobilienSpeculationCard() {
  const [form, setForm] = useState<FormState>(createInitialState)
  const handleUpdate = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const result = useMemo(
    () =>
      calculateImmobilienSpeculation({
        purchasePrice: form.purchasePrice,
        acquisitionCosts: form.acquisitionCosts,
        salePrice: form.salePrice,
        sellingCosts: form.sellingCosts,
        buildingShare: 0.75,
        annualAfaRate: 0.02,
        holdingYears: form.holdingYears,
        otherTaxableIncome: form.otherTaxableIncome,
        isJointFiling: form.isJointFiling,
      }),
    [form],
  )

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>10-Jahres-Spekulationsfrist (§ 23 EStG)</CollapsibleCardHeader>
      <CollapsibleCardContent className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Vergleich eines Immobilienverkaufs vor vs. ab Ablauf der 10-jährigen Spekulationsfrist (§ 23 EStG)
          inklusive AfA-Rückholung und progressiver Einkommensteuer nach § 32a EStG.
        </p>
        <SpeculationForm form={form} onUpdate={handleUpdate} />
        <SpeculationResults result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
