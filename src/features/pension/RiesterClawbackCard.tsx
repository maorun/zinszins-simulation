import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  calculateRiesterClawback,
  createDefaultRiesterClawbackInput,
  type RiesterClawbackResult,
} from '@domain/riester-clawback'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  contractValue: number
  totalOwnContributions: number
  totalZulagenReceived: number
  totalTaxSavingsReceived: number
  marginalTaxPercent: number
  contractYears: number
  ageAtCancellation: number
  cancellationFee: number
}

function createInitialState(): FormState {
  const d = createDefaultRiesterClawbackInput()
  return {
    contractValue: d.contractValue,
    totalOwnContributions: d.totalOwnContributions,
    totalZulagenReceived: d.totalZulagenReceived,
    totalTaxSavingsReceived: d.totalTaxSavingsReceived,
    marginalTaxPercent: d.marginalTaxRate * 100,
    contractYears: d.contractYears,
    ageAtCancellation: d.ageAtCancellation,
    cancellationFee: d.cancellationFee,
  }
}

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function ClawbackField({
  id,
  label,
  value,
  step = 100,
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

function RiesterClawbackForm({
  form,
  onUpdate,
}: {
  form: FormState
  onUpdate: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}) {
  const valId = useFormId('riester-clawback', 'value')
  const ownId = useFormId('riester-clawback', 'own')
  const zulId = useFormId('riester-clawback', 'zulagen')
  const taxSavId = useFormId('riester-clawback', 'tax-savings')
  const taxId = useFormId('riester-clawback', 'tax-rate')
  const feeId = useFormId('riester-clawback', 'fee')

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <ClawbackField id={valId} label="Vertragswert / Rückkaufswert (€)" value={form.contractValue} step={500} onChange={(v) => onUpdate('contractValue', v)} />
      <ClawbackField id={ownId} label="Eigene Einzahlungen (€)" value={form.totalOwnContributions} step={500} onChange={(v) => onUpdate('totalOwnContributions', v)} />
      <ClawbackField id={zulId} label="Erhaltene Zulagen (€)" value={form.totalZulagenReceived} step={100} onChange={(v) => onUpdate('totalZulagenReceived', v)} />
      <ClawbackField id={taxSavId} label="Zusätzliche Steuerersparnis § 10a (€)" value={form.totalTaxSavingsReceived} step={100} onChange={(v) => onUpdate('totalTaxSavingsReceived', v)} />
      <ClawbackField id={taxId} label="Grenzsteuersatz (%)" value={form.marginalTaxPercent} step={1} onChange={(v) => onUpdate('marginalTaxPercent', Math.min(48, v))} />
      <ClawbackField id={feeId} label="Kündigungsgebühr (€)" value={form.cancellationFee} step={25} onChange={(v) => onUpdate('cancellationFee', v)} />
    </div>
  )
}

function RiesterClawbackResults({ result }: { result: RiesterClawbackResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Rückzahlung Zulagen + Steuer</div>
        <div className="text-lg font-semibold">{formatCurrency(result.totalStateClawback)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Steuer auf Erträge (§ 22 Nr. 5)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.gainsIncomeTax)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Netto-Auszahlung nach Kündigung</div>
        <div className="text-lg font-semibold">{formatCurrency(result.netSurrenderPayout)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Abzugsquote vom Vertragswert</div>
        <div className="text-lg font-semibold">{result.effectiveLossPercent.toFixed(1)} %</div>
      </div>
    </div>
  )
}

export function RiesterClawbackCard() {
  const [form, setForm] = useState<FormState>(createInitialState)
  const handleUpdate = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const result = useMemo(
    () =>
      calculateRiesterClawback({
        contractValue: form.contractValue,
        totalOwnContributions: form.totalOwnContributions,
        totalZulagenReceived: form.totalZulagenReceived,
        totalTaxSavingsReceived: form.totalTaxSavingsReceived,
        marginalTaxRate: form.marginalTaxPercent / 100,
        contractYears: form.contractYears,
        ageAtCancellation: form.ageAtCancellation,
        cancellationFee: form.cancellationFee,
      }),
    [form],
  )

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Riester-Kündigung & Rückforderung (§ 93 EStG)</CollapsibleCardHeader>
      <CollapsibleCardContent className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Berechnung der schädlichen Verwendung bei vorzeitiger Riester-Kündigung (§ 93 EStG): Rückzahlung aller
          Zulagen und Steuervorteile sowie Nachversteuerung der verbleibenden Erträge nach § 22 Nr. 5 EStG.
        </p>
        <RiesterClawbackForm form={form} onUpdate={handleUpdate} />
        <RiesterClawbackResults result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
