import { useState, useMemo } from 'react'
import { Info, Trophy } from 'lucide-react'
import { CollapsibleCard, CollapsibleCardHeader, CollapsibleCardContent } from '../../components/ui/collapsible-card'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table'
import {
  comparePensionWrappers,
  getDefaultPensionThreeWayInput,
  type PensionThreeWayInput,
  type PensionThreeWayComparisonResult,
  type PensionWrapperResult,
} from '@domain/pension-three-way-comparison'
import { formatCurrency } from '../../utils/currency'
import { useFormId } from '../../utils/unique-id'

interface NumericFieldProps {
  id: string
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (value: number) => void
}

function NumericField({ id, label, value, min = 0, max, step = 1, onChange }: NumericFieldProps) {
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

function InfoBanner() {
  return (
    <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-100">
      <div className="flex items-start gap-2">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <div>
          <p className="font-medium mb-1">Riester vs. Rürup vs. bAV vs. ETF-Sparplan</p>
          <p>
            Vergleich von Netto-Eigenaufwand, Brutto-Rentenkapital, Netto-Monatsrente nach Steuern und
            Break-even-Alter für die drei geförderten Vorsorgewege und einen privaten ETF-Sparplan.
          </p>
        </div>
      </div>
    </div>
  )
}

interface InputGridProps {
  input: PensionThreeWayInput
  onUpdate: <K extends keyof PensionThreeWayInput>(key: K, value: PensionThreeWayInput[K]) => void
}

function ContributionAndHorizonFields({ input, onUpdate }: InputGridProps) {
  const contributionId = useFormId('three-way', 'contribution')
  const yearsId = useFormId('three-way', 'years')
  const retirementYearsId = useFormId('three-way', 'retirement-years')
  const returnId = useFormId('three-way', 'return')

  return (
    <>
      <NumericField
        id={contributionId}
        label="Monatlicher Bruttobeitrag (€)"
        value={input.monthlyGrossContribution}
        step={25}
        onChange={v => onUpdate('monthlyGrossContribution', v)}
      />
      <NumericField
        id={yearsId}
        label="Jahre bis zur Rente"
        value={input.yearsToRetirement}
        min={1}
        max={50}
        onChange={v => onUpdate('yearsToRetirement', v)}
      />
      <NumericField
        id={retirementYearsId}
        label="Rentenbezugsdauer (Jahre)"
        value={input.retirementDurationYears}
        min={1}
        max={45}
        onChange={v => onUpdate('retirementDurationYears', v)}
      />
      <NumericField
        id={returnId}
        label="Erwartete Rendite (% p.a.)"
        value={input.expectedReturnPercent}
        max={15}
        step={0.5}
        onChange={v => onUpdate('expectedReturnPercent', v)}
      />
    </>
  )
}

function TaxAndAllowanceFields({ input, onUpdate }: InputGridProps) {
  const taxWorkId = useFormId('three-way', 'tax-work')
  const taxRetId = useFormId('three-way', 'tax-ret')
  const grundzulageId = useFormId('three-way', 'grundzulage')
  const kinderzulageId = useFormId('three-way', 'kinderzulage')
  const bavMatchId = useFormId('three-way', 'bav-match')

  return (
    <>
      <NumericField
        id={taxWorkId}
        label="Grenzsteuersatz Erwerbsphase (%)"
        value={input.marginalTaxRateWorkPercent}
        max={50}
        onChange={v => onUpdate('marginalTaxRateWorkPercent', v)}
      />
      <NumericField
        id={taxRetId}
        label="Grenzsteuersatz Ruhestand (%)"
        value={input.marginalTaxRateRetirementPercent}
        max={50}
        onChange={v => onUpdate('marginalTaxRateRetirementPercent', v)}
      />
      <NumericField
        id={grundzulageId}
        label="Riester Grundzulage (€/Jahr)"
        value={input.riesterGrundzulage}
        step={25}
        onChange={v => onUpdate('riesterGrundzulage', v)}
      />
      <NumericField
        id={kinderzulageId}
        label="Riester Kinderzulage (€/Jahr)"
        value={input.riesterKinderzulage}
        step={50}
        onChange={v => onUpdate('riesterKinderzulage', v)}
      />
      <NumericField
        id={bavMatchId}
        label="bAV Arbeitgeberzuschuss (%)"
        value={input.bavEmployerMatchPercent}
        max={200}
        step={5}
        onChange={v => onUpdate('bavEmployerMatchPercent', v)}
      />
    </>
  )
}

function InputGrid({ input, onUpdate }: InputGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <ContributionAndHorizonFields input={input} onUpdate={onUpdate} />
      <TaxAndAllowanceFields input={input} onUpdate={onUpdate} />
    </div>
  )
}

function WinnerBanner({ result }: { result: PensionThreeWayComparisonResult }) {
  const best = result.byId[result.bestWrapperId]

  return (
    <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100">
      <Trophy className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
      <span>
        Bestes Netto-Ergebnis: <strong>{best.label}</strong> ({formatCurrency(best.netMonthlyPayout)}/Monat netto,
        Nettogewinn {formatCurrency(best.netProfit)})
      </span>
    </div>
  )
}

function formatBreakEven(wrapper: PensionWrapperResult): string {
  return wrapper.breakEvenAge !== null ? `${wrapper.breakEvenAge.toFixed(1)} Jahre` : 'Nicht erreicht'
}

interface MetricRowProps {
  label: string
  wrappers: PensionWrapperResult[]
  renderValue: (wrapper: PensionWrapperResult) => string
  bold?: boolean
}

function ComparisonMetricRow({ label, wrappers, renderValue, bold = false }: MetricRowProps) {
  return (
    <TableRow>
      <TableCell className="font-medium">{label}</TableCell>
      {wrappers.map(wrapper => (
        <TableCell key={wrapper.id} className={bold ? 'font-semibold' : undefined}>
          {renderValue(wrapper)}
        </TableCell>
      ))}
    </TableRow>
  )
}

function ComparisonTable({ result }: { result: PensionThreeWayComparisonResult }) {
  const { wrappers } = result

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Kennzahl</TableHead>
          {wrappers.map(wrapper => (
            <TableHead key={wrapper.id}>{wrapper.label}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        <ComparisonMetricRow
          label="Netto-Eigenaufwand / Monat"
          wrappers={wrappers}
          renderValue={w => formatCurrency(w.netOutOfPocketMonthly)}
        />
        <ComparisonMetricRow
          label="Brutto-Rentenkapital"
          wrappers={wrappers}
          renderValue={w => formatCurrency(w.grossRetirementCapital)}
        />
        <ComparisonMetricRow
          label="Netto-Rente / Monat (nach Steuern)"
          wrappers={wrappers}
          renderValue={w => formatCurrency(w.netMonthlyPayout)}
          bold
        />
        <ComparisonMetricRow
          label="Nettogewinn (Auszahlung - Aufwand)"
          wrappers={wrappers}
          renderValue={w => formatCurrency(w.netProfit)}
        />
        <ComparisonMetricRow label="Break-even-Alter" wrappers={wrappers} renderValue={formatBreakEven} />
        <ComparisonMetricRow label="Rang" wrappers={wrappers} renderValue={w => `#${w.rank}`} bold />
      </TableBody>
    </Table>
  )
}

/**
 * Three-way (+ private ETF) German pension wrapper comparison card
 */
export function PensionThreeWayComparisonCard() {
  const [input, setInput] = useState<PensionThreeWayInput>(getDefaultPensionThreeWayInput)

  const handleUpdate = <K extends keyof PensionThreeWayInput>(key: K, value: PensionThreeWayInput[K]) => {
    setInput(prev => ({ ...prev, [key]: value }))
  }

  const result = useMemo(() => comparePensionWrappers(input), [input])

  return (
    <CollapsibleCard defaultOpen={false}>
      <CollapsibleCardHeader titleClassName="text-left" simplifiedPadding>
        ⚖️ Riester vs. Rürup vs. bAV vs. ETF-Sparplan (3-Wege-Vergleich)
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <InfoBanner />
        <InputGrid input={input} onUpdate={handleUpdate} />
        <WinnerBanner result={result} />
        <ComparisonTable result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
