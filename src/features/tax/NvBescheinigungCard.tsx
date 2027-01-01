import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { RadioTile, RadioTileGroup } from '~/components/ui/radio-tile'
import {
  calculateNvBescheinigung,
  createDefaultNvBescheinigungInput,
  type NvBescheinigungInput,
  type NvBescheinigungResult,
  type NvFilingStatus,
} from '@domain/nv-bescheinigung'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

function parseNonNegative(value: string, max = Number.POSITIVE_INFINITY): number {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed) || parsed < 0) return 0
  return Math.min(max, parsed)
}

function NvNumberField({
  id,
  label,
  value,
  step = 500,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  step?: number
  max?: number
  onChange: (val: number) => void
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="number" min={0} max={max} step={step} value={value} onChange={(e) => onChange(parseNonNegative(e.target.value, max))} />
    </div>
  )
}

function NvForm({
  form,
  onUpdate,
}: {
  form: NvBescheinigungInput
  onUpdate: <K extends keyof NvBescheinigungInput>(key: K, value: NvBescheinigungInput[K]) => void
}) {
  const pensionId = useFormId('nv-bescheinigung', 'pension')
  const gainsId = useFormId('nv-bescheinigung', 'gains')
  const tfId = useFormId('nv-bescheinigung', 'teilfreistellung')

  return (
    <div className="space-y-4">
      <RadioTileGroup
        value={form.filingStatus}
        onValueChange={(v) => onUpdate('filingStatus', v as NvFilingStatus)}
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        <RadioTile value="single" label="Einzelveranlagung">Grenze 13.384 € (2026)</RadioTile>
        <RadioTile value="married" label="Zusammenveranlagung">Grenze 26.768 € (2026)</RadioTile>
      </RadioTileGroup>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <NvNumberField id={pensionId} label="Steuerpfl. Rente / sonst. Einkünfte (€/Jahr)" value={form.taxablePensionAndOtherIncome} onChange={(v) => onUpdate('taxablePensionAndOtherIncome', v)} />
        <NvNumberField id={gainsId} label="Kapitalerträge brutto (€/Jahr)" value={form.annualCapitalGains} onChange={(v) => onUpdate('annualCapitalGains', v)} />
        <NvNumberField id={tfId} label="ETF-Teilfreistellung (%)" value={Number((form.teilfreistellungsquote * 100).toFixed(0))} step={5} max={100} onChange={(v) => onUpdate('teilfreistellungsquote', v / 100)} />
      </div>
    </div>
  )
}

function NvResults({ result }: { result: NvBescheinigungResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
      <div className={`p-3 rounded-lg border ${result.isEligible ? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800' : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800'}`}>
        <div className="text-xs text-muted-foreground">NV-Anspruch (§ 44a Abs. 2 EStG)</div>
        <div className="text-lg font-bold">{result.isEligible ? 'Berechtigt' : 'Nicht berechtigt'}</div>
      </div>
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Gesamteinkommen / Grenze</div>
        <div className="text-sm font-semibold">
          {formatCurrency(result.totalIncome)} / {formatCurrency(result.thresholds.totalThreshold)}
        </div>
      </div>
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">{result.isEligible ? 'Verbleibender Spielraum' : 'Überschreitung'}</div>
        <div className="text-lg font-semibold">
          {formatCurrency(result.isEligible ? result.remainingHeadroom : result.excessIncome)}
        </div>
      </div>
      <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
        <div className="text-xs text-muted-foreground">Vermiedener Steuerabzug/Jahr</div>
        <div className="text-lg font-bold text-blue-700 dark:text-blue-300">
          {formatCurrency(result.avoidedWithholdingTax)}
        </div>
      </div>
    </div>
  )
}

export function NvBescheinigungCard() {
  const [form, setForm] = useState<NvBescheinigungInput>(createDefaultNvBescheinigungInput)
  const result = useMemo(() => calculateNvBescheinigung(form), [form])

  const handleUpdate = <K extends keyof NvBescheinigungInput>(key: K, value: NvBescheinigungInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>NV-Bescheinigung &amp; Quellensteuer-Befreiung (§ 44a Abs. 2 EStG)</CollapsibleCardHeader>
      <CollapsibleCardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Prüft, ob Ihr Gesamteinkommen unter Grundfreibetrag + Sparer-Pauschbetrag + Sonderausgaben-Pauschbetrag
            bleibt und wie viel Abgeltungsteuer-Einbehalt durch eine NV-Bescheinigung vermieden wird.
          </p>
          <NvForm form={form} onUpdate={handleUpdate} />
          <NvResults result={result} />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
