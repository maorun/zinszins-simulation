import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Switch } from '~/components/ui/switch'
import {
  compareBausparVsEtf,
  createDefaultBausparInput,
  type BausparComparisonResult,
  type BausparFilingStatus,
} from '@domain/bauspar'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  bausparsumme: number
  closingFeePercent: number
  monthlySavingsRate: number
  savingsInterestPercent: number
  allocationTargetPercent: number
  loanInterestPercent: number
  monthlyLoanPayment: number
  taxableIncome: number
  filingStatus: BausparFilingStatus
  etfReturnPercent: number
  marketMortgagePercent: number
}

function createInitialFormState(): FormState {
  const defaults = createDefaultBausparInput()
  return {
    bausparsumme: defaults.bausparsumme,
    closingFeePercent: defaults.closingFeeRate * 100,
    monthlySavingsRate: defaults.monthlySavingsRate,
    savingsInterestPercent: defaults.savingsInterestRate * 100,
    allocationTargetPercent: defaults.allocationTargetRate * 100,
    loanInterestPercent: defaults.loanInterestRate * 100,
    monthlyLoanPayment: defaults.monthlyLoanPayment,
    taxableIncome: defaults.taxableIncome,
    filingStatus: defaults.filingStatus,
    etfReturnPercent: defaults.etfReturnRate * 100,
    marketMortgagePercent: defaults.marketMortgageRate * 100,
  }
}

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

type NumericFieldKey = Exclude<keyof FormState, 'filingStatus'>

interface NumericFieldDefinition {
  key: NumericFieldKey
  label: string
  step: string
  max?: number
}

const NUMERIC_FIELDS: NumericFieldDefinition[] = [
  { key: 'bausparsumme', label: 'Bausparsumme (€)', step: '5000' },
  { key: 'closingFeePercent', label: 'Abschlussgebühr (%)', step: '0.1', max: 10 },
  { key: 'monthlySavingsRate', label: 'Monatliche Sparrate (€)', step: '50' },
  { key: 'savingsInterestPercent', label: 'Guthabenzins (% p.a.)', step: '0.1', max: 10 },
  { key: 'allocationTargetPercent', label: 'Zuteilungsziel (%)', step: '5', max: 100 },
  { key: 'loanInterestPercent', label: 'Sollzins Bauspardarlehen (% p.a.)', step: '0.1', max: 15 },
  { key: 'monthlyLoanPayment', label: 'Tilgungsbeitrag (€/Monat)', step: '50' },
  { key: 'taxableIncome', label: 'Zu versteuerndes Einkommen (€/Jahr)', step: '1000' },
  { key: 'etfReturnPercent', label: 'Erwartete ETF-Rendite (% p.a.)', step: '0.5', max: 20 },
  { key: 'marketMortgagePercent', label: 'Marktzins Restdarlehen (% p.a.)', step: '0.1', max: 15 },
]

function BausparInfoBanner() {
  return (
    <div className="text-sm text-muted-foreground bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
      <p className="font-medium text-amber-900 dark:text-amber-200 mb-1">
        🏠 Bausparvertrag vs. ETF-Sparplan
      </p>
      <p className="text-xs text-amber-800 dark:text-amber-300">
        Vergleicht Ansparphase (inkl. Abschlussgebühr und Wohnungsbauprämie nach § 2 WoPG: 10 % bis 700 €/Jahr
        ledig bzw. 1.400 €/Jahr verheiratet) sowie Darlehensphase mit einem ETF-Sparplan gleicher Sparrate und
        Marktdarlehen.
      </p>
    </div>
  )
}

function NumericField({
  id,
  label,
  value,
  step,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  step: string
  max?: number
  onChange: (value: number) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min="0"
        max={max !== undefined ? String(max) : undefined}
        step={step}
        value={value}
        onChange={(e) => {
          const parsed = parseNonNegative(e.target.value)
          onChange(max !== undefined ? Math.min(max, parsed) : parsed)
        }}
      />
    </div>
  )
}

function BausparInputGrid({
  form,
  onChange,
}: {
  form: FormState
  onChange: (patch: Partial<FormState>) => void
}) {
  const baseId = useFormId('bauspar-comparison', 'field')
  const marriedId = `${baseId}-married`

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {NUMERIC_FIELDS.map(field => (
          <NumericField
            key={field.key}
            id={`${baseId}-${field.key}`}
            label={field.label}
            value={form[field.key]}
            step={field.step}
            max={field.max}
            onChange={val => onChange({ [field.key]: val })}
          />
        ))}
      </div>
      <div className="flex items-center gap-3 pt-1">
        <Switch
          id={marriedId}
          checked={form.filingStatus === 'married'}
          onCheckedChange={checked => onChange({ filingStatus: checked ? 'married' : 'single' })}
        />
        <Label htmlFor={marriedId}>Verheiratet / Zusammenveranlagung (WoP-Grenze 70.000 €)</Label>
      </div>
    </div>
  )
}

function BausparResultColumn({ result }: { result: BausparComparisonResult }) {
  const { savingsPhase, loanPhase, wopEligibility } = result
  const highlight = result.recommendedOption === 'bauspar'
  const boxClass = highlight
    ? 'p-4 rounded-lg border bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800'
    : 'p-4 rounded-lg border bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'

  return (
    <div className={boxClass}>
      <h4 className="font-medium text-sm mb-1">Bausparvertrag</h4>
      <p className="text-xs text-muted-foreground mb-3">
        Zuteilung nach {savingsPhase.months} Monaten ({savingsPhase.years.toFixed(1)} J.)
      </p>
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between">
          <span>Angespartes Guthaben:</span>
          <span className="font-medium">{formatCurrency(savingsPhase.accumulatedSavings)}</span>
        </div>
        <div className="flex justify-between">
          <span>Wohnungsbauprämie:</span>
          <span className="font-medium">
            {wopEligibility.eligible ? formatCurrency(savingsPhase.totalWohnungsbaupraemie) : '0,00 € (nicht berechtigt)'}
          </span>
        </div>
        <div className="flex justify-between">
          <span>Bauspardarlehen:</span>
          <span className="font-medium">{formatCurrency(loanPhase.loanAmount)}</span>
        </div>
        <div className="flex justify-between">
          <span>Darlehenszinsen gesamt:</span>
          <span className="font-medium">{formatCurrency(loanPhase.totalInterest)}</span>
        </div>
        <div className="flex justify-between pt-1.5 border-t border-black/10 dark:border-white/10">
          <span className="font-medium">Gesamtaufwand:</span>
          <span className="font-bold">{formatCurrency(result.bausparTotalOutflow)}</span>
        </div>
      </div>
    </div>
  )
}

function EtfResultColumn({ result }: { result: BausparComparisonResult }) {
  const { etfComparison } = result
  const highlight = result.recommendedOption === 'etf'
  const boxClass = highlight
    ? 'p-4 rounded-lg border bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800'
    : 'p-4 rounded-lg border bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'

  return (
    <div className={boxClass}>
      <h4 className="font-medium text-sm mb-1">ETF-Sparplan + Marktdarlehen</h4>
      <p className="text-xs text-muted-foreground mb-3">
        Gleiche Anspardauer ({etfComparison.months} Monate)
      </p>
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between">
          <span>ETF-Endwert (netto):</span>
          <span className="font-medium">{formatCurrency(etfComparison.netValue)}</span>
        </div>
        <div className="flex justify-between">
          <span>Abgeltungsteuer (ETF):</span>
          <span className="font-medium">{formatCurrency(etfComparison.taxAmount)}</span>
        </div>
        <div className="flex justify-between">
          <span>Restdarlehen (Marktzins):</span>
          <span className="font-medium">{formatCurrency(etfComparison.residualLoanAmount)}</span>
        </div>
        <div className="flex justify-between">
          <span>Marktdarlehen-Zinsen:</span>
          <span className="font-medium">{formatCurrency(etfComparison.residualLoan.totalInterest)}</span>
        </div>
        <div className="flex justify-between pt-1.5 border-t border-black/10 dark:border-white/10">
          <span className="font-medium">Gesamtaufwand:</span>
          <span className="font-bold">{formatCurrency(etfComparison.totalOutflow)}</span>
        </div>
      </div>
    </div>
  )
}

function getSummaryLabel(recommendedOption: BausparComparisonResult['recommendedOption']): string {
  if (recommendedOption === 'bauspar') return 'Vorteil Bausparvertrag'
  if (recommendedOption === 'etf') return 'Vorteil ETF + Marktdarlehen'
  return 'Beide Optionen gleichwertig'
}

function BausparComparisonSummary({ result }: { result: BausparComparisonResult }) {
  const label = getSummaryLabel(result.recommendedOption)
  const absDiff = Math.abs(result.netAdvantageBauspar)

  return (
    <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-sm space-y-1">
      <div className="flex justify-between font-medium text-blue-900 dark:text-blue-200">
        <span>{label}:</span>
        <span>{formatCurrency(absDiff)}</span>
      </div>
      <div className="flex justify-between text-xs text-blue-800 dark:text-blue-300">
        <span>Netto-Finanzierungskosten (Bauspar vs. ETF):</span>
        <span>
          {formatCurrency(result.bausparNetFinancingCost)} vs. {formatCurrency(result.etfComparison.netFinancingCost)}
        </span>
      </div>
    </div>
  )
}

export interface BausparComparisonCardProps {
  defaultOpen?: boolean
}

/**
 * Interactive comparison card for a German Bausparvertrag (including Wohnungsbauprämie)
 * versus an ETF savings plan with optional residual market mortgage.
 */
export function BausparComparisonCard({ defaultOpen = false }: BausparComparisonCardProps) {
  const [form, setForm] = useState<FormState>(createInitialFormState)

  const result = useMemo(
    () =>
      compareBausparVsEtf({
        bausparsumme: form.bausparsumme,
        closingFeeRate: form.closingFeePercent / 100,
        monthlySavingsRate: form.monthlySavingsRate,
        savingsInterestRate: form.savingsInterestPercent / 100,
        allocationTargetRate: form.allocationTargetPercent / 100,
        loanInterestRate: form.loanInterestPercent / 100,
        monthlyLoanPayment: form.monthlyLoanPayment,
        filingStatus: form.filingStatus,
        taxableIncome: form.taxableIncome,
        includeWohnungsbaupraemie: true,
        etfReturnRate: form.etfReturnPercent / 100,
        marketMortgageRate: form.marketMortgagePercent / 100,
        applyEtfTax: true,
      }),
    [form],
  )

  const handlePatch = (patch: Partial<FormState>) => {
    setForm(prev => ({ ...prev, ...patch }))
  }

  return (
    <CollapsibleCard defaultOpen={defaultOpen}>
      <CollapsibleCardHeader titleClassName="text-left" simplifiedPadding>
        🏠 Bausparvertrag vs. ETF-Sparplan
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <BausparInfoBanner />
        <BausparInputGrid form={form} onChange={handlePatch} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <BausparResultColumn result={result} />
          <EtfResultColumn result={result} />
        </div>
        <BausparComparisonSummary result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
