import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { RadioTile, RadioTileGroup } from '~/components/ui/radio-tile'
import {
  calculateCareGradeGap,
  createDefaultCareGradeGapInput,
  type CareGradeGapInput,
  type CareGradeGapResult,
  type CareSetting,
  type Pflegegrad,
} from '@domain/care-grade-gap'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function CareNumberField({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: number
  onChange: (val: number) => void
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="number" min={0} step={100} value={value} onChange={(e) => onChange(parseNonNegative(e.target.value))} />
    </div>
  )
}

function CareGradeSelector({
  pflegegrad,
  onSelect,
}: {
  pflegegrad: Pflegegrad
  onSelect: (grade: Pflegegrad) => void
}) {
  const grades: Pflegegrad[] = [1, 2, 3, 4, 5]
  return (
    <div className="flex flex-wrap gap-2">
      {grades.map((g) => (
        <button
          key={g}
          type="button"
          onClick={() => onSelect(g)}
          className={`px-3 py-1.5 rounded-md text-sm border transition-colors ${
            pflegegrad === g
              ? 'bg-primary text-primary-foreground border-primary font-semibold'
              : 'bg-background hover:bg-muted border-border'
          }`}
        >
          Pflegegrad {g}
        </button>
      ))}
    </div>
  )
}

function CareForm({
  form,
  onUpdate,
}: {
  form: CareGradeGapInput
  onUpdate: <K extends keyof CareGradeGapInput>(key: K, value: CareGradeGapInput[K]) => void
}) {
  const costId = useFormId('care-gap', 'cost')
  const pensionId = useFormId('care-gap', 'pension')
  const privId = useFormId('care-gap', 'private')

  return (
    <div className="space-y-4">
      <CareGradeSelector pflegegrad={form.pflegegrad} onSelect={(g) => onUpdate('pflegegrad', g)} />
      <RadioTileGroup
        value={form.setting}
        onValueChange={(v) => onUpdate('setting', v as CareSetting)}
        className="grid grid-cols-1 sm:grid-cols-3 gap-3"
      >
        <RadioTile value="stationaer" label="Stationär (Pflegeheim)">
          Leistungssatz § 43 SGB XI
        </RadioTile>
        <RadioTile value="ambulant_sachleistung" label="Ambulant (Pflegedienst)">
          Pflegesachleistung § 36 SGB XI
        </RadioTile>
        <RadioTile value="ambulant_pflegegeld" label="Ambulant (Pflegegeld)">
          Geldleistung § 37 SGB XI
        </RadioTile>
      </RadioTileGroup>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <CareNumberField id={costId} label="Erwartete Pflegekosten (€/Monat)" value={form.expectedMonthlyCareCost} onChange={(v) => onUpdate('expectedMonthlyCareCost', v)} />
        <CareNumberField id={pensionId} label="Verfügbare Rente (€/Monat)" value={form.monthlyPensionAvailable} onChange={(v) => onUpdate('monthlyPensionAvailable', v)} />
        <CareNumberField id={privId} label="Private Pflegezusatzversicherung (€/Monat)" value={form.privateCareInsuranceMonthly} onChange={(v) => onUpdate('privateCareInsuranceMonthly', v)} />
      </div>
    </div>
  )
}

function CareResults({ result }: { result: CareGradeGapResult }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-3 rounded-lg bg-muted/50 border">
          <div className="text-xs text-muted-foreground">Pflegekasse (PG {result.pflegegrad})</div>
          <div className="text-lg font-semibold">{formatCurrency(result.statutoryBenefit)} / Mon.</div>
        </div>
        <div className="p-3 rounded-lg bg-muted/50 border">
          <div className="text-xs text-muted-foreground">Eigenanteil nach Pflegekasse</div>
          <div className="text-lg font-semibold">{formatCurrency(result.monthlyOutOfPocketGap)} / Mon.</div>
        </div>
        <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
          <div className="text-xs text-muted-foreground">Erforderliche Depot-Entnahme</div>
          <div className="text-lg font-bold text-amber-800 dark:text-amber-300">
            {formatCurrency(result.requiredMonthlyPortfolioWithdrawal)} / Mon.
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-1.5 pr-3">Pflegegrad</th>
              <th className="py-1.5 pr-3 text-right">Pflegekasse</th>
              <th className="py-1.5 pr-3 text-right">Eigenanteil</th>
              <th className="py-1.5 text-right">Depot-Entnahme/Mon.</th>
            </tr>
          </thead>
          <tbody>
            {result.overviewAllGrades.map((row) => (
              <tr key={row.pflegegrad} className={`border-b ${row.pflegegrad === result.pflegegrad ? 'bg-muted/60 font-semibold' : ''}`}>
                <td className="py-1.5 pr-3">Pflegegrad {row.pflegegrad}</td>
                <td className="py-1.5 pr-3 text-right">{formatCurrency(row.statutoryBenefit)}</td>
                <td className="py-1.5 pr-3 text-right">{formatCurrency(row.outOfPocketGap)}</td>
                <td className="py-1.5 text-right">{formatCurrency(row.requiredMonthlyWithdrawal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function CareGradeGapCard() {
  const [form, setForm] = useState<CareGradeGapInput>(createDefaultCareGradeGapInput)
  const result = useMemo(() => calculateCareGradeGap(form), [form])

  const handleUpdate = <K extends keyof CareGradeGapInput>(key: K, value: CareGradeGapInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Pflegegrad 1–5 Pflegelücken-Rechner (SGB XI)</CollapsibleCardHeader>
      <CollapsibleCardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Berechnet die gesetzlichen Leistungen der Pflegeversicherung (SGB XI, Sätze 2025/2026) je Pflegegrad und
            die monatlich erforderliche Depot-Entnahme zur Deckung der Versorgungslücke.
          </p>
          <CareForm form={form} onUpdate={handleUpdate} />
          <CareResults result={result} />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
