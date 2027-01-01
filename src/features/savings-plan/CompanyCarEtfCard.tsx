import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  calculateCompanyCarEtf,
  createDefaultCompanyCarEtfInput,
  type CompanyCarEtfInput,
  type CompanyCarEtfResult,
} from '@domain/company-car-etf'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

function parseBounded(value: string, min = 0, max = Number.POSITIVE_INFINITY): number {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed)) return min
  return Math.min(max, Math.max(min, parsed))
}

function CarField({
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

function CompanyCarForm({
  form,
  onUpdate,
}: {
  form: CompanyCarEtfInput
  onUpdate: <K extends keyof CompanyCarEtfInput>(key: K, value: CompanyCarEtfInput[K]) => void
}) {
  const priceId = useFormId('company-car', 'price')
  const commuteId = useFormId('company-car', 'commute')
  const taxId = useFormId('company-car', 'tax')
  const returnId = useFormId('company-car', 'return')
  const yearsId = useFormId('company-car', 'years')

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      <CarField id={priceId} label="Bruttolistenpreis (€)" value={form.grossListPrice} step={1000} onChange={(v) => onUpdate('grossListPrice', v)} />
      <CarField id={commuteId} label="Arbeitsweg (km)" value={form.commuteDistanceKm} step={1} max={200} onChange={(v) => onUpdate('commuteDistanceKm', v)} />
      <CarField id={taxId} label="Grenzabgabenlast (%)" value={form.marginalTaxAndSocialRatePercent} step={1} max={60} onChange={(v) => onUpdate('marginalTaxAndSocialRatePercent', v)} />
      <CarField id={returnId} label="ETF-Rendite p.a. (%)" value={form.annualEtfReturnPercent} step={0.5} max={15} onChange={(v) => onUpdate('annualEtfReturnPercent', v)} />
      <CarField id={yearsId} label="Laufzeit (Jahre)" value={form.investmentYears} min={1} max={40} step={1} onChange={(v) => onUpdate('investmentYears', v)} />
    </div>
  )
}

function CompanyCarResults({ result }: { result: CompanyCarEtfResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Geldwerter Vorteil (1 % vs. 0,25 %)</div>
        <div className="text-sm font-semibold">
          {formatCurrency(result.combustionMonthlyTaxableBenefit)} vs. {formatCurrency(result.evMonthlyTaxableBenefit)}
        </div>
      </div>
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Monatliche Netto-Ersparnis</div>
        <div className="text-lg font-semibold">{formatCurrency(result.monthlyNetSalarySavings)}</div>
      </div>
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Eingezahltes Kapital</div>
        <div className="text-lg font-semibold">{formatCurrency(result.totalContributed)}</div>
      </div>
      <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
        <div className="text-xs text-muted-foreground">ETF-Endvermögen</div>
        <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
          {formatCurrency(result.etfEndBalance)}
        </div>
      </div>
    </div>
  )
}

export function CompanyCarEtfCard() {
  const [form, setForm] = useState<CompanyCarEtfInput>(() => createDefaultCompanyCarEtfInput())
  const result = useMemo(() => calculateCompanyCarEtf(form), [form])

  const updateField = <K extends keyof CompanyCarEtfInput>(key: K, value: CompanyCarEtfInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader titleClassName="text-lg">
        🚗 Dienstwagen 1 % vs. 0,25 % E-Auto → ETF-Sparplan (§ 6 EStG)
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Berechnet die monatliche Netto-Gehaltsersparnis beim Wechsel vom Verbrenner (1 %) auf ein
            Elektrofahrzeug (0,25 %) und legt die Ersparnis in einen ETF-Sparplan an.
          </p>
          <CompanyCarForm form={form} onUpdate={updateField} />
          <CompanyCarResults result={result} />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
