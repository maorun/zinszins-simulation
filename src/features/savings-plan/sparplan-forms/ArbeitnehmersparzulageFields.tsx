import type { ChangeEvent } from 'react'
import { Input } from '../../../components/ui/input'
import { Label } from '../../../components/ui/label'
import { SimulationAnnual, type SimulationAnnualType } from '@domain/types/simulation'
import {
  calculateArbeitnehmersparzulage,
  type ArbeitnehmersparzulagePlanningMode,
  type ArbeitnehmersparzulageResult,
} from '@domain/arbeitnehmersparzulage'

export interface VlFormValues {
  vlAmount?: string
  vlTaxableIncome?: string
  vlPlanningMode?: ArbeitnehmersparzulagePlanningMode
}

interface ArbeitnehmersparzulageFieldsProps {
  values: VlFormValues
  simulationAnnual: SimulationAnnualType
  onValueChange: (values: VlFormValues) => void
  handleNumberChange: (e: ChangeEvent<HTMLInputElement>, callback: (value: string) => void) => void
  idPrefix?: string
}

function toAnnualVlAmount(vlAmount: string | undefined, simulationAnnual: SimulationAnnualType): number {
  if (!vlAmount) return 0
  const numeric = Number(vlAmount)
  if (!Number.isFinite(numeric) || numeric <= 0) return 0
  return simulationAnnual === SimulationAnnual.monthly ? numeric * 12 : numeric
}

function formatEur(amount: number): string {
  return amount.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'
}

function ArbeitnehmersparzulagePreview({ result }: { result: ArbeitnehmersparzulageResult }) {
  return (
    <div
      className={`mt-3 rounded-md border p-3 text-sm ${
        result.isEligible ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-200 bg-amber-50 text-amber-900'
      }`}
      data-testid="arbeitnehmersparzulage-preview"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 font-medium">
        <span>Arbeitnehmersparzulage (20 % auf max. 400 € VL/Jahr):</span>
        <span className="font-bold">{formatEur(result.annualBonus)} / Jahr</span>
      </div>
      <div className="mt-1 text-xs opacity-90">
        {result.isEligible
          ? `Geförderter VL-Anteil: ${formatEur(result.eligibleVlAmount)} (Einkommensgrenze ${result.incomeLimit.toLocaleString('de-DE')} € zvE eingehalten)`
          : `Einkommensgrenze von ${result.incomeLimit.toLocaleString('de-DE')} € zvE überschritten – kein Anspruch auf Arbeitnehmersparzulage.`}
      </div>
    </div>
  )
}

function VlAmountInput({
  id,
  value,
  simulationAnnual,
  onChange,
}: {
  id: string
  value: string
  simulationAnnual: SimulationAnnualType
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
}) {
  const isMonthly = simulationAnnual === SimulationAnnual.monthly
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{isMonthly ? 'VL-Betrag je Monat (€)' : 'VL-Betrag je Jahr (€)'}</Label>
      <Input
        id={id}
        type="number"
        value={value}
        onChange={onChange}
        placeholder={isMonthly ? 'z.B. 33.33' : 'z.B. 400'}
        className="w-full"
        min={0}
        step={isMonthly ? 5 : 50}
      />
      <div className="text-xs text-muted-foreground">Vermögenswirksame Leistungen im Aktienfonds-Sparplan</div>
    </div>
  )
}

function VlIncomeInput({
  id,
  value,
  onChange,
}: {
  id: string
  value: string
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Zu versteuerndes Einkommen (zvE, €)</Label>
      <Input
        id={id}
        type="number"
        value={value}
        onChange={onChange}
        placeholder="z.B. 35000"
        className="w-full"
        min={0}
        step={1000}
      />
      <div className="text-xs text-muted-foreground">Optional für Prüfung der Einkommensgrenze</div>
    </div>
  )
}

function VlPlanningModeSelect({
  id,
  value,
  onChange,
}: {
  id: string
  value: ArbeitnehmersparzulagePlanningMode
  onChange: (mode: ArbeitnehmersparzulagePlanningMode) => void
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Veranlagung (Einkommensgrenze)</Label>
      <select
        id={id}
        value={value}
        onChange={e => onChange(e.target.value === 'couple' ? 'couple' : 'individual')}
        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="individual">Einzelveranlagung (max. 40.000 € zvE)</option>
        <option value="couple">Zusammenveranlagung (max. 80.000 € zvE)</option>
      </select>
      <div className="text-xs text-muted-foreground">Grenze nach § 13 5. VermBG seit 2024</div>
    </div>
  )
}

/**
 * Optional vermögenswirksame Leistungen (VL) & Arbeitnehmersparzulage form fields
 * Complexity: <8, Lines: <50
 */
export function ArbeitnehmersparzulageFields({
  values,
  simulationAnnual,
  onValueChange,
  handleNumberChange,
  idPrefix = 'sparplan',
}: ArbeitnehmersparzulageFieldsProps) {
  const annualVlAmount = toAnnualVlAmount(values.vlAmount, simulationAnnual)
  const taxableIncome = values.vlTaxableIncome ? Number(values.vlTaxableIncome) : undefined
  const planningMode = values.vlPlanningMode ?? 'individual'
  const result = calculateArbeitnehmersparzulage({ annualVlAmount, taxableIncome, planningMode })

  return (
    <div className="mb-4">
      <div className="mb-2 text-sm text-gray-600">
        🏛️ Vermögenswirksame Leistungen (VL) &amp; Arbeitnehmersparzulage (optional)
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        <VlAmountInput
          id={`${idPrefix}-vl-amount`}
          value={values.vlAmount || ''}
          simulationAnnual={simulationAnnual}
          onChange={e => handleNumberChange(e, value => onValueChange({ ...values, vlAmount: value }))}
        />
        <VlIncomeInput
          id={`${idPrefix}-vl-taxable-income`}
          value={values.vlTaxableIncome || ''}
          onChange={e => handleNumberChange(e, value => onValueChange({ ...values, vlTaxableIncome: value }))}
        />
        <VlPlanningModeSelect
          id={`${idPrefix}-vl-planning-mode`}
          value={planningMode}
          onChange={mode => onValueChange({ ...values, vlPlanningMode: mode })}
        />
      </div>
      {annualVlAmount > 0 && <ArbeitnehmersparzulagePreview result={result} />}
    </div>
  )
}
