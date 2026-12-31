import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  calculateBavBreakeven,
  createDefaultBavBreakevenInput,
  type BavBreakevenResult,
} from '@domain/bav-breakeven'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  monthlyGrossSalarySacrifice: number
  employerMatchPercent: number
  workingYears: number
  workingMarginalTaxPercent: number
  bavReturnPercent: number
  etfReturnPercent: number
}

function createInitialState(): FormState {
  const d = createDefaultBavBreakevenInput()
  return {
    monthlyGrossSalarySacrifice: d.monthlyGrossSalarySacrifice,
    employerMatchPercent: d.employerMatchRate * 100,
    workingYears: d.workingYears,
    workingMarginalTaxPercent: d.workingMarginalTaxRate * 100,
    bavReturnPercent: d.bavAnnualReturn * 100,
    etfReturnPercent: d.etfAnnualReturn * 100,
  }
}

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function BavField({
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

function BavForm({
  form,
  onUpdate,
}: {
  form: FormState
  onUpdate: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}) {
  const sacId = useFormId('bav-be', 'sacrifice')
  const matchId = useFormId('bav-be', 'match')
  const yearsId = useFormId('bav-be', 'years')
  const taxId = useFormId('bav-be', 'tax')
  const bavRetId = useFormId('bav-be', 'bav-ret')
  const etfRetId = useFormId('bav-be', 'etf-ret')

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <BavField id={sacId} label="Entgeltumwandlung brutto (€/Monat)" value={form.monthlyGrossSalarySacrifice} step={50} onChange={(v) => onUpdate('monthlyGrossSalarySacrifice', v)} />
      <BavField id={matchId} label="Arbeitgeberzuschuss (%)" value={form.employerMatchPercent} step={5} onChange={(v) => onUpdate('employerMatchPercent', v)} />
      <BavField id={yearsId} label="Ansparjahre" value={form.workingYears} step={1} onChange={(v) => onUpdate('workingYears', Math.max(1, Math.floor(v)))} />
      <BavField id={taxId} label="Grenzsteuersatz Erwerbsphase (%)" value={form.workingMarginalTaxPercent} step={1} onChange={(v) => onUpdate('workingMarginalTaxPercent', Math.min(48, v))} />
      <BavField id={bavRetId} label="bAV-Rendite (% p.a.)" value={form.bavReturnPercent} step={0.5} onChange={(v) => onUpdate('bavReturnPercent', v)} />
      <BavField id={etfRetId} label="ETF-Rendite (% p.a.)" value={form.etfReturnPercent} step={0.5} onChange={(v) => onUpdate('etfReturnPercent', v)} />
    </div>
  )
}

function BavResults({ result }: { result: BavBreakevenResult }) {
  const statusText = result.isCurrentMatchSufficient
    ? `bAV lohnt sich beim aktuellen Zuschuss (Netto-Vorteil: ${formatCurrency(result.netMonthlyAdvantageAtCurrentMatch)}/Monat).`
    : `Mindest-Arbeitgeberzuschuss für Gleichstand mit ETF: ${result.breakevenEmployerMatchPercent.toFixed(1)} %.`

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-lg border bg-muted/40 text-sm font-medium">{statusText}</div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3 rounded-lg border bg-card">
          <div className="text-xs text-muted-foreground">Erforderlicher AG-Zuschuss</div>
          <div className="text-lg font-semibold">{result.breakevenEmployerMatchPercent.toFixed(1)} %</div>
        </div>
        <div className="p-3 rounded-lg border bg-card">
          <div className="text-xs text-muted-foreground">bAV-Nettorente (€/Monat)</div>
          <div className="text-lg font-semibold">{formatCurrency(result.bavMonthlyNetPension)}</div>
        </div>
        <div className="p-3 rounded-lg border bg-card">
          <div className="text-xs text-muted-foreground">ETF-Nettoentnahme (€/Monat)</div>
          <div className="text-lg font-semibold">{formatCurrency(result.etfMonthlyNetWithdrawal)}</div>
        </div>
        <div className="p-3 rounded-lg border bg-card">
          <div className="text-xs text-muted-foreground">GRV-Rentenverlust netto (€/Monat)</div>
          <div className="text-lg font-semibold">{formatCurrency(result.monthlyGrvNetLoss)}</div>
        </div>
      </div>
    </div>
  )
}

export function BavBreakevenCard() {
  const [form, setForm] = useState<FormState>(createInitialState)
  const handleUpdate = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const result = useMemo(() => {
    const defaults = createDefaultBavBreakevenInput()
    return calculateBavBreakeven({
      ...defaults,
      monthlyGrossSalarySacrifice: form.monthlyGrossSalarySacrifice,
      employerMatchRate: form.employerMatchPercent / 100,
      workingYears: form.workingYears,
      workingMarginalTaxRate: form.workingMarginalTaxPercent / 100,
      bavAnnualReturn: form.bavReturnPercent / 100,
      etfAnnualReturn: form.etfReturnPercent / 100,
    })
  }, [form])

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>bAV Arbeitgeberzuschuss-Breakeven (§ 1a BetrAVG)</CollapsibleCardHeader>
      <CollapsibleCardContent className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Ermittelt den erforderlichen Arbeitgeberzuschuss (%), ab dem die betriebliche Altersvorsorge (Entgeltumwandlung)
          trotz GKV/PV-Beiträgen, nachgelagerter Besteuerung und GRV-Minderung einen privaten ETF schlägt.
        </p>
        <BavForm form={form} onUpdate={handleUpdate} />
        <BavResults result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
