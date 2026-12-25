import { Label } from '../../../components/ui/label'
import { Input } from '../../../components/ui/input'
import { Slider } from '../../../components/ui/slider'
import { Button } from '../../../components/ui/button'
import { RotateCcw } from 'lucide-react'
import {
  calculateBesteuerungsanteil,
  calculateRentenfreibetrag,
  type IndividualStatutoryPensionConfig,
} from '@domain/statutory-pension'

interface PersonPensionFieldsProps {
  config: IndividualStatutoryPensionConfig
  onChange: (updates: Partial<IndividualStatutoryPensionConfig>) => void
  birthYear?: number
}

function formatPercentage(value: number): string {
  return value % 1 === 0 ? value.toFixed(0) : value.toFixed(1)
}

function MonthlyPensionField({
  config,
  onChange,
}: {
  config: IndividualStatutoryPensionConfig
  onChange: (updates: Partial<IndividualStatutoryPensionConfig>) => void
}) {
  return (
    <div className="space-y-2">
      <Label>Monatliche Rente (brutto) €</Label>
      <Input
        type="number"
        value={config.monthlyAmount}
        onChange={e => onChange({ monthlyAmount: Number(e.target.value) })}
        min={0}
        step={50}
        className="w-40"
      />
      <div className="text-sm text-muted-foreground">
        Jährliche Rente: {(config.monthlyAmount * 12).toLocaleString('de-DE')} €
      </div>
    </div>
  )
}

function RetirementAgeField({
  config,
  onChange,
  birthYear,
}: {
  config: IndividualStatutoryPensionConfig
  onChange: (updates: Partial<IndividualStatutoryPensionConfig>) => void
  birthYear?: number
}) {
  return (
    <div className="space-y-2">
      <Label>Renteneintrittsalter</Label>
      <Input
        type="number"
        value={config.retirementAge || 67}
        onChange={e => {
          const retirementAge = Number(e.target.value)
          const startYear = birthYear ? birthYear + retirementAge : config.startYear
          const updates: Partial<IndividualStatutoryPensionConfig> = {
            retirementAge,
            startYear,
          }
          if (!config.isTaxablePercentageManual) {
            updates.taxablePercentage = calculateBesteuerungsanteil(startYear)
          }
          onChange(updates)
        }}
        min={60}
        max={75}
        className="w-32"
      />
      <div className="text-sm text-muted-foreground">
        Rentenbeginn: {birthYear ? birthYear + (config.retirementAge || 67) : config.startYear}
      </div>
    </div>
  )
}

function AnnualIncreaseRateSlider({ value, onChange }: { value: number; onChange: (rate: number) => void }) {
  return (
    <div className="space-y-2">
      <Label>Jährliche Rentenanpassung (%)</Label>
      <div className="space-y-2">
        <Slider value={[value]} onValueChange={vals => onChange(vals[0])} min={0} max={5} step={0.1} className="mt-2" />
        <div className="flex justify-between text-sm text-gray-500">
          <span>0%</span>
          <span className="font-medium text-gray-900">{value.toFixed(1)}%</span>
          <span>5%</span>
        </div>
      </div>
    </div>
  )
}

function TaxablePercentageInfo({
  startYear,
  autoPercentage,
  isManualOverride,
  rentenfreibetrag,
}: {
  startYear: number
  autoPercentage: number
  isManualOverride: boolean
  rentenfreibetrag: number
}) {
  return (
    <div className="text-xs text-muted-foreground space-y-1">
      <div>
        {isManualOverride
          ? `Manuell überschrieben (automatisch nach § 22 EStG für ${startYear}: ${formatPercentage(autoPercentage)}%).`
          : `Automatisch nach § 22 EStG für Rentenbeginn ${startYear}: ${formatPercentage(autoPercentage)}%.`}
      </div>
      <div>
        Fester Rentenfreibetrag ab {startYear + 1}: {Math.round(rentenfreibetrag).toLocaleString('de-DE')} €/Jahr
      </div>
    </div>
  )
}

function TaxablePercentageHeader({
  isManualOverride,
  autoPercentage,
  onReset,
}: {
  isManualOverride: boolean
  autoPercentage: number
  onReset: () => void
}) {
  return (
    <div className="flex items-center justify-between">
      <Label>Steuerpflichtiger Anteil (%)</Label>
      {isManualOverride && (
        <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={onReset}>
          <RotateCcw className="h-3 w-3 mr-1" />
          Automatisch ({formatPercentage(autoPercentage)}%)
        </Button>
      )}
    </div>
  )
}

function TaxablePercentageSlider({
  config,
  onChange,
}: {
  config: IndividualStatutoryPensionConfig
  onChange: (updates: Partial<IndividualStatutoryPensionConfig>) => void
}) {
  const autoPercentage = calculateBesteuerungsanteil(config.startYear)
  const isManualOverride = Boolean(config.isTaxablePercentageManual) || config.taxablePercentage !== autoPercentage
  const grossYearAfterStart = config.monthlyAmount * 12 * (1 + config.annualIncreaseRate / 100)
  const rentenfreibetrag = calculateRentenfreibetrag(grossYearAfterStart, config.taxablePercentage)

  return (
    <div className="space-y-2">
      <TaxablePercentageHeader
        isManualOverride={isManualOverride}
        autoPercentage={autoPercentage}
        onReset={() => onChange({ taxablePercentage: autoPercentage, isTaxablePercentageManual: false })}
      />
      <div className="space-y-2">
        <Slider
          value={[config.taxablePercentage]}
          onValueChange={vals => onChange({ taxablePercentage: vals[0], isTaxablePercentageManual: true })}
          min={50}
          max={100}
          step={0.5}
          className="mt-2"
        />
        <div className="flex justify-between text-sm text-gray-500">
          <span>50%</span>
          <span className="font-medium text-gray-900">{formatPercentage(config.taxablePercentage)}%</span>
          <span>100%</span>
        </div>
      </div>
      <TaxablePercentageInfo
        startYear={config.startYear}
        autoPercentage={autoPercentage}
        isManualOverride={isManualOverride}
        rentenfreibetrag={rentenfreibetrag}
      />
    </div>
  )
}

export function PersonPensionFields({ config, onChange, birthYear }: PersonPensionFieldsProps) {
  return (
    <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <MonthlyPensionField config={config} onChange={onChange} />
        <RetirementAgeField config={config} onChange={onChange} birthYear={birthYear} />
      </div>

      <AnnualIncreaseRateSlider
        value={config.annualIncreaseRate}
        onChange={rate => onChange({ annualIncreaseRate: rate })}
      />

      <TaxablePercentageSlider config={config} onChange={onChange} />
    </div>
  )
}
