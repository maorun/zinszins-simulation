import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { RadioTile, RadioTileGroup } from '~/components/ui/radio-tile'
import {
  calculatePreciousMetalsCost,
  createDefaultPreciousMetalsCostInput,
  type PreciousMetalsCostInput,
  type PreciousMetalsCostResult,
  type PreciousMetalType,
} from '@domain/precious-metals-cost'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

function parseNonNegative(value: string, min = 0, max = Number.POSITIVE_INFINITY): number {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed)) return min
  return Math.min(max, Math.max(min, parsed))
}

function MetalNumberField({
  id,
  label,
  value,
  step = 0.5,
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
      <Input id={id} type="number" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseNonNegative(e.target.value, min, max))} />
    </div>
  )
}

function PreciousMetalsForm({
  form,
  onUpdate,
}: {
  form: PreciousMetalsCostInput
  onUpdate: <K extends keyof PreciousMetalsCostInput>(key: K, value: PreciousMetalsCostInput[K]) => void
}) {
  const amtId = useFormId('precious-metals', 'amount')
  const monthsId = useFormId('precious-metals', 'months')
  const spreadId = useFormId('precious-metals', 'spread')
  const feeId = useFormId('precious-metals', 'storage-fee')

  return (
    <div className="space-y-4">
      <RadioTileGroup
        value={form.metal}
        onValueChange={(v) => onUpdate('metal', v as PreciousMetalType)}
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        <RadioTile value="gold" label="Anlagegold (§ 25c UStG)">0 % MwSt, steuerfrei &gt; 1 Jahr</RadioTile>
        <RadioTile value="silver" label="Physisches Silber (§ 12 UStG)">19 % MwSt, steuerfrei &gt; 1 Jahr</RadioTile>
      </RadioTileGroup>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetalNumberField id={amtId} label="Anlagebetrag (€)" value={form.investmentAmount} step={1000} onChange={(v) => onUpdate('investmentAmount', v)} />
        <MetalNumberField id={monthsId} label="Haltedauer (Monate)" value={form.holdingMonths} min={1} max={480} step={6} onChange={(v) => onUpdate('holdingMonths', v)} />
        <MetalNumberField id={spreadId} label="An-/Verkaufsspread (%)" value={form.bidAskSpreadPercent} max={25} step={0.5} onChange={(v) => onUpdate('bidAskSpreadPercent', v)} />
        <MetalNumberField id={feeId} label="Lagergebühr p.a. (%)" value={form.annualStorageFeePercent} max={5} step={0.1} onChange={(v) => onUpdate('annualStorageFeePercent', v)} />
      </div>
    </div>
  )
}

function PreciousMetalsResults({ result }: { result: PreciousMetalsCostResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">MwSt &amp; Spread-Abzug</div>
        <div className="text-lg font-semibold">{formatCurrency(result.vatCost + result.spreadCost)}</div>
      </div>
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Lagerkosten gesamt</div>
        <div className="text-lg font-semibold">{formatCurrency(result.storageFeesTotal)}</div>
      </div>
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">§ 23 EStG Steuer</div>
        <div className="text-lg font-semibold">
          {result.speculationTaxApplies ? formatCurrency(result.speculationTax) : '0,00 € (frei)'}
        </div>
      </div>
      <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
        <div className="text-xs text-muted-foreground">Netto-Endwert ({result.netAnnualizedReturnPercent.toFixed(2)} % p.a.)</div>
        <div className="text-lg font-bold text-blue-700 dark:text-blue-300">
          {formatCurrency(result.netEndValue)}
        </div>
      </div>
    </div>
  )
}

export function PreciousMetalsCostCard() {
  const [form, setForm] = useState<PreciousMetalsCostInput>(createDefaultPreciousMetalsCostInput)
  const result = useMemo(() => calculatePreciousMetalsCost(form), [form])

  const handleUpdate = <K extends keyof PreciousMetalsCostInput>(key: K, value: PreciousMetalsCostInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Edelmetall-Kostenrechner: Spread, Lagerung &amp; MwSt</CollapsibleCardHeader>
      <CollapsibleCardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Berechnet die Nettorendite von physischem Gold (§ 25c UStG, 0 % MwSt) und Silber (19 % MwSt) nach
            Spread, laufenden Lagergebühren und 1-Jahres-Spekulationsfrist (§ 23 EStG).
          </p>
          <PreciousMetalsForm form={form} onUpdate={handleUpdate} />
          <PreciousMetalsResults result={result} />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
