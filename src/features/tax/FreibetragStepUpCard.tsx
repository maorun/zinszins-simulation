import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { RadioTile, RadioTileGroup } from '~/components/ui/radio-tile'
import {
  calculateFreibetragStepUp,
  createDefaultFreibetragStepUpInput,
  type FreibetragStepUpInput,
  type FreibetragStepUpResult,
  type StepUpFilingStatus,
} from '@domain/freibetrag-step-up'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

function parseNonNegative(value: string, max = Number.POSITIVE_INFINITY): number {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed) || parsed < 0) return 0
  return Math.min(max, parsed)
}

function StepUpNumberField({
  id,
  label,
  value,
  max,
  step,
  onChange,
}: {
  id: string
  label: string
  value: number
  max?: number
  step: number
  onChange: (val: number) => void
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="number" min={0} max={max} step={step} value={value} onChange={(e) => onChange(parseNonNegative(e.target.value, max))} />
    </div>
  )
}

function StepUpForm({
  form,
  onUpdate,
}: {
  form: FreibetragStepUpInput
  onUpdate: <K extends keyof FreibetragStepUpInput>(key: K, value: FreibetragStepUpInput[K]) => void
}) {
  const usedId = useFormId('freibetrag-step-up', 'used')
  const tfId = useFormId('freibetrag-step-up', 'teilfreistellung')
  const gainRatioId = useFormId('freibetrag-step-up', 'gain-ratio')

  return (
    <div className="space-y-4">
      <RadioTileGroup
        value={form.filingStatus}
        onValueChange={(v) => onUpdate('filingStatus', v as StepUpFilingStatus)}
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        <RadioTile value="single" label="Einzelveranlagung (1.000 €)">
          Sparer-Pauschbetrag 1.000 € p.a.
        </RadioTile>
        <RadioTile value="married" label="Zusammenveranlagung (2.000 €)">
          Gemeinsamer Sparer-Pauschbetrag 2.000 € p.a.
        </RadioTile>
      </RadioTileGroup>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StepUpNumberField id={usedId} label="Bereits genutzter Freibetrag (€)" value={form.alreadyUsedFreibetrag} step={50} onChange={(v) => onUpdate('alreadyUsedFreibetrag', v)} />
        <StepUpNumberField id={tfId} label="ETF-Teilfreistellung (%)" value={form.etfTeilfreistellungsquote} max={100} step={5} onChange={(v) => onUpdate('etfTeilfreistellungsquote', v)} />
        <StepUpNumberField id={gainRatioId} label="Gewinnanteil im Depot (%)" value={form.unrealizedGainRatio} max={100} step={5} onChange={(v) => onUpdate('unrealizedGainRatio', v)} />
      </div>
    </div>
  )
}

function StepUpResults({ result }: { result: FreibetragStepUpResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Ungenutzter Freibetrag</div>
        <div className="text-lg font-semibold">{formatCurrency(result.unusedFreibetrag)}</div>
      </div>
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Zu realisierender Bruttogewinn</div>
        <div className="text-lg font-semibold">{formatCurrency(result.requiredGrossGain)}</div>
      </div>
      <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
        <div className="text-xs text-muted-foreground">ETF-Verkaufsbetrag vor 31.12.</div>
        <div className="text-lg font-bold text-blue-700 dark:text-blue-300">
          {formatCurrency(result.requiredGrossSaleAmount)}
        </div>
      </div>
      <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
        <div className="text-xs text-muted-foreground">Dauerhafte Steuerersparnis</div>
        <div className="text-lg font-bold text-green-700 dark:text-green-300">
          {formatCurrency(result.estimatedFutureTaxSaved)}
        </div>
      </div>
    </div>
  )
}

export function FreibetragStepUpCard() {
  const [form, setForm] = useState<FreibetragStepUpInput>(createDefaultFreibetragStepUpInput)
  const result = useMemo(() => calculateFreibetragStepUp(form), [form])

  const handleUpdate = <K extends keyof FreibetragStepUpInput>(key: K, value: FreibetragStepUpInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Jahresend-Sparer-Pauschbetrag-Optimierer (§ 20 Abs. 9 EStG)</CollapsibleCardHeader>
      <CollapsibleCardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Berechnet den exakten ETF-Verkaufsbetrag vor dem 31.12. (inkl. Teilfreistellung), um den ungenutzten
            Sparer-Pauschbetrag durch Verkauf und direkten Wiederkauf steuerfrei zu nutzen.
          </p>
          <StepUpForm form={form} onUpdate={handleUpdate} />
          <StepUpResults result={result} />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
