import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { RadioTile, RadioTileGroup } from '~/components/ui/radio-tile'
import {
  calculateKirchensteuerKappung,
  createDefaultKirchensteuerKappungInput,
  type KirchensteuerKappungInput,
  type KirchensteuerKappungResult,
  type KirchensteuerStateCode,
} from '@domain/kirchensteuer-kappung'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed)) return 0
  return Math.max(0, parsed)
}

function KappungForm({
  form,
  onUpdate,
}: {
  form: KirchensteuerKappungInput
  onUpdate: <K extends keyof KirchensteuerKappungInput>(key: K, value: KirchensteuerKappungInput[K]) => void
}) {
  const stateName = useFormId('kist-kappung', 'state')
  const incomeId = useFormId('kist-kappung', 'income')
  const taxId = useFormId('kist-kappung', 'tax')

  return (
    <div className="space-y-4">
      <RadioTileGroup
        name={stateName}
        value={form.stateCode}
        onValueChange={(v) => onUpdate('stateCode', v as KirchensteuerStateCode)}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
      >
        <RadioTile value="bw" label="Baden-Württemberg">8 % KiSt, Kappung 2,75 %</RadioTile>
        <RadioTile value="be" label="Berlin / Hamburg">9 % KiSt, Kappung 3,0 %</RadioTile>
        <RadioTile value="nw" label="NRW / Hessen / Sachsen">9 % KiSt, Kappung 3,5 %</RadioTile>
        <RadioTile value="by" label="Bayern">8 % KiSt, keine Kappung</RadioTile>
      </RadioTileGroup>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor={incomeId}>Zu versteuerndes Einkommen (€)</Label>
          <Input id={incomeId} type="number" min={0} step={10000} value={form.taxableIncome} onChange={(e) => onUpdate('taxableIncome', parseNonNegative(e.target.value))} />
        </div>
        <div className="space-y-1">
          <Label htmlFor={taxId}>Festgesetzte Einkommensteuer (€)</Label>
          <Input id={taxId} type="number" min={0} step={5000} value={form.incomeTax} onChange={(e) => onUpdate('incomeTax', parseNonNegative(e.target.value))} />
        </div>
      </div>
    </div>
  )
}

function KappungResults({ result }: { result: KirchensteuerKappungResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Ungekappte Kirchensteuer ({result.kirchensteuerRatePercent} %)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.uncappedKirchensteuer)}</div>
      </div>
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">
          Kappungsgrenze ({result.kappungRatePercent !== null ? `${result.kappungRatePercent} % zvE` : 'keine'})
        </div>
        <div className="text-lg font-semibold">
          {result.cappedLimit !== null ? formatCurrency(result.cappedLimit) : 'Unbegrenzt'}
        </div>
      </div>
      <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
        <div className="text-xs text-muted-foreground">Effektive Kirchensteuer</div>
        <div className="text-lg font-bold text-blue-700 dark:text-blue-300">
          {formatCurrency(result.effectiveKirchensteuer)}
        </div>
      </div>
      <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
        <div className="text-xs text-muted-foreground">Ersparnis durch Kappung</div>
        <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
          {formatCurrency(result.kappungSavings)}
        </div>
      </div>
    </div>
  )
}

export function KirchensteuerKappungCard() {
  const [form, setForm] = useState<KirchensteuerKappungInput>(() => createDefaultKirchensteuerKappungInput())
  const result = useMemo(() => calculateKirchensteuerKappung(form), [form])

  const updateField = <K extends keyof KirchensteuerKappungInput>(key: K, value: KirchensteuerKappungInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader titleClassName="text-lg">
        ⛪ Kirchensteuer-Kappung nach Bundesland
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Berechnet die Kappung der Kirchensteuer (2,75 %–4,0 % des zu versteuernden Einkommens) in
            einkommensstarken Jahren wie Unternehmensverkäufen oder hohen Entnahmen.
          </p>
          <KappungForm form={form} onUpdate={updateField} />
          <KappungResults result={result} />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
