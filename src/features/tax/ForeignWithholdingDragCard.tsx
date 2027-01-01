import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { RadioTile, RadioTileGroup } from '~/components/ui/radio-tile'
import {
  calculateForeignWithholdingDrag,
  createDefaultForeignWithholdingDragInput,
  FOREIGN_WITHHOLDING_PRESETS,
  type ForeignWithholdingCountry,
  type ForeignWithholdingDragInput,
  type ForeignWithholdingDragResult,
} from '@domain/foreign-withholding-drag'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

function parseBounded(value: string, min = 0, max = Number.POSITIVE_INFINITY): number {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed)) return min
  return Math.min(max, Math.max(min, parsed))
}

function WithholdingField({
  id,
  label,
  value,
  step = 1,
  min = 0,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  step?: number
  min?: number
  max?: number
  onChange: (val: number) => void
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseBounded(e.target.value, min, max))}
      />
    </div>
  )
}

function WithholdingForm({
  form,
  onCountryChange,
  onUpdate,
}: {
  form: ForeignWithholdingDragInput
  onCountryChange: (country: ForeignWithholdingCountry) => void
  onUpdate: <K extends keyof ForeignWithholdingDragInput>(key: K, value: ForeignWithholdingDragInput[K]) => void
}) {
  const countryName = useFormId('withholding', 'country')
  const valueId = useFormId('withholding', 'portfolio-value')
  const yieldId = useFormId('withholding', 'yield')
  const rateId = useFormId('withholding', 'rate')
  const pauschbetragId = useFormId('withholding', 'pauschbetrag')
  const reclaimId = useFormId('withholding', 'reclaim')

  return (
    <div className="space-y-4">
      <RadioTileGroup
        name={countryName}
        value={form.country}
        onValueChange={(v) => onCountryChange(v as ForeignWithholdingCountry)}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
      >
        <RadioTile value="usa" label="USA (15 %)">Voll anrechenbar</RadioTile>
        <RadioTile value="switzerland" label="Schweiz (35 %)">20 % nicht anrechenbar</RadioTile>
        <RadioTile value="france" label="Frankreich (25 %)">10 % nicht anrechenbar</RadioTile>
        <RadioTile value="austria" label="Österreich (27,5 %)">12,5 % nicht anrechenbar</RadioTile>
      </RadioTileGroup>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <WithholdingField id={valueId} label="Depotwert (€)" value={form.portfolioValue} step={5000} onChange={(v) => onUpdate('portfolioValue', v)} />
        <WithholdingField id={yieldId} label="Bruttorendite (%)" value={form.grossDividendYieldPercent} step={0.5} max={20} onChange={(v) => onUpdate('grossDividendYieldPercent', v)} />
        <WithholdingField id={rateId} label="Quellensteuer (%)" value={form.foreignWithholdingRatePercent} step={0.5} max={50} onChange={(v) => onUpdate('foreignWithholdingRatePercent', v)} />
        <WithholdingField id={pauschbetragId} label="Rest-Pauschbetrag (€)" value={form.remainingSparerPauschbetrag} step={250} max={4000} onChange={(v) => onUpdate('remainingSparerPauschbetrag', v)} />
        <WithholdingField id={reclaimId} label="Erstattungsquote (%)" value={form.reclaimRatePercent} step={10} max={100} onChange={(v) => onUpdate('reclaimRatePercent', v)} />
      </div>
    </div>
  )
}

function WithholdingResults({ result }: { result: ForeignWithholdingDragResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Anrechenbare Quellensteuer (max. 15 %)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.creditableForeignTax)}</div>
      </div>
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Restliche deutsche Abgeltungsteuer</div>
        <div className="text-lg font-semibold">{formatCurrency(result.remainingGermanTax)}</div>
      </div>
      <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
        <div className="text-xs text-muted-foreground">Verbleibender Quellensteuer-Drag</div>
        <div className="text-lg font-semibold text-amber-700 dark:text-amber-300">
          {formatCurrency(result.finalUnreclaimedDrag)}
        </div>
      </div>
      <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
        <div className="text-xs text-muted-foreground">Netto-Dividende ({result.netDividendYieldPercent.toFixed(2)} %)</div>
        <div className="text-lg font-bold text-blue-700 dark:text-blue-300">
          {formatCurrency(result.netDividend)}
        </div>
      </div>
    </div>
  )
}

export function ForeignWithholdingDragCard() {
  const [form, setForm] = useState<ForeignWithholdingDragInput>(() => createDefaultForeignWithholdingDragInput())
  const result = useMemo(() => calculateForeignWithholdingDrag(form), [form])

  const handleCountryChange = (country: ForeignWithholdingCountry) => {
    setForm((prev) => ({
      ...prev,
      country,
      foreignWithholdingRatePercent:
        country === 'custom'
          ? prev.foreignWithholdingRatePercent
          : FOREIGN_WITHHOLDING_PRESETS[country].withholdingRatePercent,
    }))
  }

  const updateField = <K extends keyof ForeignWithholdingDragInput>(key: K, value: ForeignWithholdingDragInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader titleClassName="text-lg">
        🌍 Ausländische Quellensteuer &amp; Anrechnungs-Drag (§ 32d Abs. 5 EStG)
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Berechnet die deutsche Anrechnung ausländischer Quellensteuer (max. 15 %) sowie den
            nicht anrechenbaren Erstattungs-Drag auf Auslandsdividenden.
          </p>
          <WithholdingForm form={form} onCountryChange={handleCountryChange} onUpdate={updateField} />
          <WithholdingResults result={result} />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
