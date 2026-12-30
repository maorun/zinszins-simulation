import { useState, useMemo } from 'react'
import { Briefcase, Info, AlertTriangle } from 'lucide-react'
import {
  CollapsibleCard,
  CollapsibleCardHeader,
  CollapsibleCardContent,
} from '../../components/ui/collapsible-card'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import {
  getDefaultSabbaticalConfig,
  simulateSabbaticalPlan,
  type SabbaticalPlannerConfig,
  type SabbaticalPlannerResult,
} from '@domain/sabbatical-planner'
import { formatCurrency } from '../../utils/currency'
import { useFormId } from '../../utils/unique-id'

interface NumberFieldProps {
  id: string
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (value: number) => void
}

function NumberField({ id, label, value, min = 0, max, step = 1, onChange }: NumberFieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(parseFloat(e.target.value) || 0)}
      />
    </div>
  )
}

function SabbaticalInfoBanner() {
  return (
    <div className="text-sm text-muted-foreground bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
      <div className="flex gap-2 items-start">
        <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
        <p className="text-xs text-blue-900 dark:text-blue-100">
          Simuliert eine unbezahlte berufliche Auszeit (Sabbatical) während der Ansparphase inklusive Sparpause,
          Lebenshaltungskosten, freiwilliger GKV-Mindestbeiträge und Auswirkung auf die gesetzlichen Rentenpunkte.
        </p>
      </div>
    </div>
  )
}

interface FormSectionProps {
  config: SabbaticalPlannerConfig
  onUpdate: (patch: Partial<SabbaticalPlannerConfig>) => void
}

function PortfolioInputsSection({ config, onUpdate }: FormSectionProps) {
  const initialId = useFormId('sabbatical', 'initial-capital')
  const savingsId = useFormId('sabbatical', 'monthly-savings')
  const returnId = useFormId('sabbatical', 'return-rate')
  const yearsId = useFormId('sabbatical', 'total-years')

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <NumberField
        id={initialId}
        label="Startkapital (€)"
        value={config.initialCapital}
        step={1000}
        onChange={initialCapital => onUpdate({ initialCapital })}
      />
      <NumberField
        id={savingsId}
        label="Monatliche Sparrate (€)"
        value={config.monthlySavingsRate}
        step={50}
        onChange={monthlySavingsRate => onUpdate({ monthlySavingsRate })}
      />
      <NumberField
        id={returnId}
        label="Erwartete Rendite (% p.a.)"
        value={Number((config.annualReturnRate * 100).toFixed(2))}
        min={-20}
        max={25}
        step={0.1}
        onChange={pct => onUpdate({ annualReturnRate: pct / 100 })}
      />
      <NumberField
        id={yearsId}
        label="Anlagehorizont (Jahre)"
        value={config.totalYears}
        min={1}
        max={60}
        onChange={totalYears => onUpdate({ totalYears })}
      />
    </div>
  )
}

function SabbaticalTimingInputs({ config, onUpdate }: FormSectionProps) {
  const startId = useFormId('sabbatical', 'start-month')
  const durationId = useFormId('sabbatical', 'duration-months')
  const livingId = useFormId('sabbatical', 'living-expenses')

  return (
    <>
      <NumberField
        id={startId}
        label="Sabbatical-Beginn (Monat)"
        value={config.sabbaticalStartMonth}
        onChange={sabbaticalStartMonth => onUpdate({ sabbaticalStartMonth })}
      />
      <NumberField
        id={durationId}
        label="Sabbatical-Dauer (Monate)"
        value={config.sabbaticalDurationMonths}
        max={120}
        onChange={sabbaticalDurationMonths => onUpdate({ sabbaticalDurationMonths })}
      />
      <NumberField
        id={livingId}
        label="Lebenshaltung (€/Monat)"
        value={config.monthlyLivingExpenses}
        step={100}
        onChange={monthlyLivingExpenses => onUpdate({ monthlyLivingExpenses })}
      />
    </>
  )
}

function SabbaticalCostInputs({ config, onUpdate }: FormSectionProps) {
  const bufferId = useFormId('sabbatical', 'cash-buffer')
  const gkvId = useFormId('sabbatical', 'gkv-minimum')
  const salaryId = useFormId('sabbatical', 'annual-salary')

  return (
    <>
      <NumberField
        id={bufferId}
        label="Cash-Puffer (€)"
        value={config.cashBuffer}
        step={500}
        onChange={cashBuffer => onUpdate({ cashBuffer })}
      />
      <NumberField
        id={gkvId}
        label="GKV-Mindestbeitrag (€/Monat)"
        value={config.monthlyGkvMinimum}
        step={10}
        onChange={monthlyGkvMinimum => onUpdate({ monthlyGkvMinimum })}
      />
      <NumberField
        id={salaryId}
        label="Jahresbruttogehalt (€)"
        value={config.annualGrossSalary}
        step={1000}
        onChange={annualGrossSalary => onUpdate({ annualGrossSalary })}
      />
    </>
  )
}

function SabbaticalInputsSection({ config, onUpdate }: FormSectionProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <SabbaticalTimingInputs config={config} onUpdate={onUpdate} />
      <SabbaticalCostInputs config={config} onUpdate={onUpdate} />
    </div>
  )
}

interface SummaryMetricProps {
  label: string
  value: string
  highlight?: 'positive' | 'negative' | 'neutral'
}

function SummaryMetric({ label, value, highlight = 'neutral' }: SummaryMetricProps) {
  const colorClass =
    highlight === 'negative'
      ? 'text-red-700 dark:text-red-400'
      : highlight === 'positive'
        ? 'text-emerald-700 dark:text-emerald-400'
        : 'text-foreground'

  return (
    <div className="rounded-lg border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-base font-semibold mt-1 ${colorClass}`}>{value}</p>
    </div>
  )
}

function SabbaticalSummary({ result }: { result: SabbaticalPlannerResult }) {
  return (
    <div className="space-y-3 pt-2 border-t" data-testid="sabbatical-summary">
      <h4 className="text-sm font-semibold">Ergebnisvergleich & Auswirkungen</h4>

      {result.capitalDepleted && (
        <div className="flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-2.5 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>Das Depot wird während des Sabbaticals vollständig aufgebraucht.</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <SummaryMetric label="Endkapital ohne Sabbatical" value={formatCurrency(result.baselineFinalCapital)} />
        <SummaryMetric
          label="Endkapital mit Sabbatical"
          value={formatCurrency(result.sabbaticalFinalCapital)}
          highlight="positive"
        />
        <SummaryMetric
          label="Kapitallücke (Differenz)"
          value={formatCurrency(result.finalCapitalGap)}
          highlight="negative"
        />
        <SummaryMetric label="Pausierte Sparbeiträge" value={formatCurrency(result.totalPausedContributions)} />
        <SummaryMetric label="Depot-Entnahmen" value={formatCurrency(result.totalInterimWithdrawals)} />
        <SummaryMetric label="GKV-Mindestbeiträge gesamt" value={formatCurrency(result.totalGkvCosts)} />
        <SummaryMetric label="Aus Cash-Puffer gedeckt" value={formatCurrency(result.coveredByCashBuffer)} />
        <SummaryMetric
          label="Verlorene Rentenpunkte"
          value={`${result.lostPensionPoints.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} EP`}
        />
        <SummaryMetric
          label="Geschätzter Rentenverlust"
          value={`${formatCurrency(result.lostMonthlyPension)} / Monat`}
          highlight="negative"
        />
      </div>
    </div>
  )
}

export function SabbaticalPlannerCard() {
  const [config, setConfig] = useState<SabbaticalPlannerConfig>(() => getDefaultSabbaticalConfig())
  const result = useMemo(() => simulateSabbaticalPlan(config), [config])

  const handleUpdate = (patch: Partial<SabbaticalPlannerConfig>) => {
    setConfig(prev => ({ ...prev, ...patch }))
  }

  return (
    <CollapsibleCard
      navigationId="sabbatical-planner"
      navigationTitle="Sabbatical- & Auszeit-Planer"
      hideId="sabbatical-planner"
      hideTitle="Sabbatical- & Auszeit-Planer"
    >
      <CollapsibleCardHeader>
        <span className="flex items-center gap-2">
          <Briefcase className="h-4 w-4" />
          Sabbatical- & Auszeit-Planer
        </span>
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <SabbaticalInfoBanner />
        <PortfolioInputsSection config={config} onUpdate={handleUpdate} />
        <SabbaticalInputsSection config={config} onUpdate={handleUpdate} />
        <SabbaticalSummary result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
