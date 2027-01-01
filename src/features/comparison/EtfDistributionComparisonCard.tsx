import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  calculateEtfDistributionComparison,
  createDefaultEtfDistributionComparisonInput,
  type EtfDistributionComparisonInput,
  type EtfDistributionComparisonResult,
} from '@domain/etf-distribution-comparison'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

function parseNonNegative(value: string, max = Number.POSITIVE_INFINITY): number {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed) || parsed < 0) return 0
  return Math.min(max, parsed)
}

function EtfNumberField({
  id,
  label,
  value,
  step = 100,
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

function EtfDistributionForm({
  form,
  onUpdate,
}: {
  form: EtfDistributionComparisonInput
  onUpdate: <K extends keyof EtfDistributionComparisonInput>(key: K, value: EtfDistributionComparisonInput[K]) => void
}) {
  const initId = useFormId('etf-dist', 'init')
  const contribId = useFormId('etf-dist', 'contrib')
  const horizonId = useFormId('etf-dist', 'horizon')
  const divId = useFormId('etf-dist', 'dividend')
  const basisId = useFormId('etf-dist', 'basiszins')
  const freibetragId = useFormId('etf-dist', 'freibetrag')

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <EtfNumberField id={initId} label="Startkapital (€)" value={form.initialInvestment} step={1000} onChange={(v) => onUpdate('initialInvestment', v)} />
      <EtfNumberField id={contribId} label="Jährliche Sparrate (€)" value={form.annualContribution} step={500} onChange={(v) => onUpdate('annualContribution', v)} />
      <EtfNumberField id={horizonId} label="Anlagehorizont (Jahre)" value={form.horizonYears} step={1} max={40} onChange={(v) => onUpdate('horizonYears', Math.max(10, v))} />
      <EtfNumberField id={divId} label="Ausschüttungsrendite (%)" value={Number((form.dividendYield * 100).toFixed(2))} step={0.25} max={10} onChange={(v) => onUpdate('dividendYield', v / 100)} />
      <EtfNumberField id={basisId} label="Basiszins (%)" value={Number((form.basiszins * 100).toFixed(2))} step={0.1} max={10} onChange={(v) => onUpdate('basiszins', v / 100)} />
      <EtfNumberField id={freibetragId} label="Sparer-Pauschbetrag (€/Jahr)" value={form.annualSparerPauschbetrag} step={500} max={2000} onChange={(v) => onUpdate('annualSparerPauschbetrag', v)} />
    </div>
  )
}

function EtfDistributionTable({ result }: { result: EtfDistributionComparisonResult }) {
  const variants = [result.accumulating, result.distributing]
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-2 pr-3">Variante</th>
            <th className="py-2 pr-3 text-right">Genutzter Freibetrag</th>
            <th className="py-2 pr-3 text-right">Laufende Steuer</th>
            <th className="py-2 pr-3 text-right">Schlusssteuer</th>
            <th className="py-2 text-right">Netto-Endvermögen</th>
          </tr>
        </thead>
        <tbody>
          {variants.map((item) => {
            const isBest = item.variant === result.betterVariant
            return (
              <tr key={item.variant} className={`border-b ${isBest ? 'bg-green-50/70 dark:bg-green-950/30 font-semibold' : ''}`}>
                <td className="py-2 pr-3">{item.label}</td>
                <td className="py-2 pr-3 text-right">{formatCurrency(item.totalFreibetragUsed)}</td>
                <td className="py-2 pr-3 text-right">{formatCurrency(item.totalTaxPaidDuringHorizon)}</td>
                <td className="py-2 pr-3 text-right">{formatCurrency(item.finalSaleTax)}</td>
                <td className="py-2 text-right">{formatCurrency(item.netEndWealth)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="text-xs text-muted-foreground mt-2">
        Netto-Vorteil der besseren Variante: {formatCurrency(result.advantageNetWealth)}.
      </p>
    </div>
  )
}

export function EtfDistributionComparisonCard() {
  const [form, setForm] = useState<EtfDistributionComparisonInput>(createDefaultEtfDistributionComparisonInput)
  const result = useMemo(() => calculateEtfDistributionComparison(form), [form])

  const handleUpdate = <K extends keyof EtfDistributionComparisonInput>(
    key: K,
    value: EtfDistributionComparisonInput[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Thesaurierend vs. Ausschüttend (Vorabpauschale § 18 InvStG)</CollapsibleCardHeader>
      <CollapsibleCardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Vergleicht einen thesaurierenden ETF (Vorabpauschale auf Basis des Basiszinses) mit einem ausschüttenden
            ETF (jährliche Ausschüttungsbesteuerung &amp; Wiederanlage) über 10–40 Jahre.
          </p>
          <EtfDistributionForm form={form} onUpdate={handleUpdate} />
          <EtfDistributionTable result={result} />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
