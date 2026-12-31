import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Switch } from '~/components/ui/switch'
import {
  calculateFamilienheimExemption,
  createDefaultFamilienheimInput,
  type FamilienheimExemptionResult,
  type FamilienheimHeirType,
} from '@domain/familienheim-exemption'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  heirType: FamilienheimHeirType
  propertyMarketValue: number
  livingAreaSqm: number
  staysTenYearsSelfOccupied: boolean
  otherInheritedAssets: number
}

function createInitialState(): FormState {
  return { ...createDefaultFamilienheimInput() }
}

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function FamField({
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

function FamilienheimForm({
  form,
  onUpdate,
}: {
  form: FormState
  onUpdate: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}) {
  const valId = useFormId('familienheim', 'value')
  const sqmId = useFormId('familienheim', 'sqm')
  const otherId = useFormId('familienheim', 'other')
  const spouseId = useFormId('familienheim', 'spouse')
  const tenYId = useFormId('familienheim', 'ten-years')

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <FamField id={valId} label="Verkehrswert Immobilie (€)" value={form.propertyMarketValue} step={10000} onChange={(v) => onUpdate('propertyMarketValue', v)} />
        <FamField id={sqmId} label="Wohnfläche (m²)" value={form.livingAreaSqm} step={10} onChange={(v) => onUpdate('livingAreaSqm', Math.max(1, v))} />
        <FamField id={otherId} label="Übriges Erbe (€)" value={form.otherInheritedAssets} step={10000} onChange={(v) => onUpdate('otherInheritedAssets', v)} />
      </div>
      <div className="flex flex-wrap gap-6">
        <div className="flex items-center space-x-3">
          <Switch id={spouseId} checked={form.heirType === 'spouse'} onCheckedChange={(c) => onUpdate('heirType', c ? 'spouse' : 'child')} />
          <Label htmlFor={spouseId}>Ehegatte / Lebenspartner (§ 13 Abs. 1 Nr. 4b)</Label>
        </div>
        <div className="flex items-center space-x-3">
          <Switch id={tenYId} checked={form.staysTenYearsSelfOccupied} onCheckedChange={(c) => onUpdate('staysTenYearsSelfOccupied', c)} />
          <Label htmlFor={tenYId}>10 Jahre Selbstnutzung eingehalten</Label>
        </div>
      </div>
    </div>
  )
}

function FamilienheimResults({ result }: { result: FamilienheimExemptionResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Steuerfreier Anteil</div>
        <div className="text-lg font-semibold">{(result.exemptShare * 100).toFixed(1)} %</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Steuerpflichtiger Immo-Teil</div>
        <div className="text-lg font-semibold">{formatCurrency(result.taxablePropertyValue)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Steuerpflichtiges Gesamterbe</div>
        <div className="text-lg font-semibold">{formatCurrency(result.totalTaxableEstateAfterAllowance)}</div>
      </div>
      <div className="p-3 rounded-lg border bg-card">
        <div className="text-xs text-muted-foreground">Geschätzte Erbschaftsteuer</div>
        <div className="text-lg font-semibold">{formatCurrency(result.estimatedInheritanceTax)}</div>
      </div>
    </div>
  )
}

export function FamilienheimExemptionCard() {
  const [form, setForm] = useState<FormState>(createInitialState)
  const handleUpdate = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const result = useMemo(() => calculateFamilienheimExemption(form), [form])

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Familienheim-Steuerbefreiung (§ 13 ErbStG)</CollapsibleCardHeader>
      <CollapsibleCardContent className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Prüft die Erbschaftsteuer-Befreiung für selbstgenutztes Wohneigentum (§ 13 Abs. 1 Nr. 4b/4c ErbStG):
          Ehegatten unbegrenzt, Kinder bis 200 m² Wohnfläche bei 10-jähriger Selbstnutzung.
        </p>
        <FamilienheimForm form={form} onUpdate={handleUpdate} />
        <FamilienheimResults result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
