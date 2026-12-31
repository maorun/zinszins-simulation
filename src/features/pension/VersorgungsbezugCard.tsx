import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { useNestingLevel } from '../../lib/nesting-utils'
import { formatCurrency } from '../../utils/currency'
import { useFormId } from '../../utils/unique-id'
import { calculateVersorgungsbezugTaxation } from '@domain/versorgungsfreibetrag'
import type { VersorgungsbezugConfig } from '@domain/other-income'

interface VersorgungsbezugCardProps {
  /** Versorgungsbezug configuration of the income source */
  config: VersorgungsbezugConfig
  /** Monthly pension of the income source in EUR (used if no first-year amount is set) */
  monthlyAmount: number
  onChange: (config: VersorgungsbezugConfig) => void
}

const MIN_YEAR = 1950
const MAX_YEAR = 2100

function formatPercentage(value: number): string {
  return value.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

function SummaryRow({ label, value, testId }: { label: string; value: string; testId: string }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-gray-700">{label}</span>
      <span className="font-medium" data-testid={testId}>
        {value}
      </span>
    </div>
  )
}

type Taxation = ReturnType<typeof calculateVersorgungsbezugTaxation>

interface InputFieldsProps {
  config: VersorgungsbezugConfig
  monthlyAmount: number
  onChange: (config: VersorgungsbezugConfig) => void
}

interface FirstPaymentYearFieldProps {
  config: VersorgungsbezugConfig
  onChange: (config: VersorgungsbezugConfig) => void
}

function FirstPaymentYearField({ config, onChange }: FirstPaymentYearFieldProps) {
  const firstPaymentYearId = useFormId('versorgungsbezug', 'first-payment-year')
  // The draft keeps partial keystrokes (for example "20") until the value is a valid year
  const [yearDraft, setYearDraft] = useState<string | null>(null)

  const handleChange = (value: string) => {
    setYearDraft(value)
    const year = Number(value)
    if (value === '' || !Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) return
    onChange({ ...config, firstPaymentYear: year })
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={firstPaymentYearId}>Jahr der ersten Zahlung</Label>
      <Input
        id={firstPaymentYearId}
        type="number"
        value={yearDraft ?? config.firstPaymentYear}
        onChange={e => handleChange(e.target.value)}
        onBlur={() => setYearDraft(null)}
        min={MIN_YEAR}
        max={MAX_YEAR}
        step={1}
      />
    </div>
  )
}

function VersorgungsbezugInputFields({ config, monthlyAmount, onChange }: InputFieldsProps) {
  const firstYearAmountId = useFormId('versorgungsbezug', 'first-year-amount')

  const handleFirstYearAmountChange = (value: string) => {
    if (value === '') {
      onChange({ firstPaymentYear: config.firstPaymentYear })
      return
    }
    const amount = Number(value)
    if (!Number.isFinite(amount) || amount < 0) return
    onChange({ ...config, firstYearMonthlyAmount: amount })
  }

  return (
    <>
      <FirstPaymentYearField config={config} onChange={onChange} />

      <div className="space-y-2">
        <Label htmlFor={firstYearAmountId}>Versorgungsbezug im ersten Bezugsjahr (€/Monat)</Label>
        <Input
          id={firstYearAmountId}
          type="number"
          value={config.firstYearMonthlyAmount ?? ''}
          placeholder={String(monthlyAmount)}
          onChange={e => handleFirstYearAmountChange(e.target.value)}
          min={0}
          step={50}
        />
        <p className="text-xs text-gray-600">
          Leer lassen, um den Monatsbetrag der Einkommensquelle (Betrag im Startjahr) als Bemessungsgrundlage zu verwenden.
        </p>
      </div>
    </>
  )
}

function VersorgungsbezugSummary({ taxation }: { taxation: Taxation }) {
  return (
    <div className="space-y-2 rounded-lg border bg-gray-50 p-3">
      <SummaryRow
        label="Prozentsatz der Versorgungsbezüge"
        value={`${formatPercentage(taxation.percentage)} %`}
        testId="versorgungsbezug-percentage"
      />
      <SummaryRow
        label="Höchstbetrag Versorgungsfreibetrag"
        value={formatCurrency(taxation.maxAmount)}
        testId="versorgungsbezug-max"
      />
      <SummaryRow
        label="Versorgungsfreibetrag"
        value={formatCurrency(taxation.freibetrag)}
        testId="versorgungsbezug-freibetrag"
      />
      <SummaryRow
        label="Zuschlag zum Versorgungsfreibetrag"
        value={formatCurrency(taxation.zuschlag)}
        testId="versorgungsbezug-zuschlag"
      />
      <SummaryRow
        label="Werbungskosten-Pauschbetrag (einmal je Jahr)"
        value={formatCurrency(taxation.werbungskostenPauschbetrag)}
        testId="versorgungsbezug-pauschbetrag"
      />
      <SummaryRow
        label="Steuerpflichtiger Betrag im ersten Jahr"
        value={formatCurrency(taxation.taxableAmount)}
        testId="versorgungsbezug-taxable"
      />
    </div>
  )
}

export function VersorgungsbezugCard({ config, monthlyAmount, onChange }: VersorgungsbezugCardProps) {
  const nestingLevel = useNestingLevel()
  const firstYearAnnualBezug = Math.max(0, config.firstYearMonthlyAmount ?? monthlyAmount) * 12
  const taxation = calculateVersorgungsbezugTaxation({
    firstPaymentYear: config.firstPaymentYear,
    firstYearAnnualBezug,
    annualBezug: firstYearAnnualBezug,
  })

  return (
    <Card nestingLevel={nestingLevel}>
      <CardHeader>
        <CardTitle className="text-base">Versorgungsbezug (Beamtenpension)</CardTitle>
        <CardDescription>
          Steuerfreie Anteile nach § 19 Abs. 2 EStG: Versorgungsfreibetrag und Zuschlag richten sich nach dem Jahr der
          ersten Zahlung.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <VersorgungsbezugInputFields config={config} monthlyAmount={monthlyAmount} onChange={onChange} />
        <VersorgungsbezugSummary taxation={taxation} />
        <p className="text-xs text-gray-600">
          Versorgungsfreibetrag und Zuschlag bleiben für alle Folgejahre in Euro fest (Kohortenprinzip). Die
          Berechnung gilt für Bruttobeträge und setzt zwölf volle Zahlungsmonate im ersten Jahr voraus.
        </p>
      </CardContent>
    </Card>
  )
}
