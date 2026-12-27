import { calculateCareInsuranceChildReduction } from '@domain/health-care-insurance'
import { Input } from '../../../components/ui/input'
import { Label } from '../../../components/ui/label'
import { Slider } from '../../../components/ui/slider'
import { Switch } from '../../../components/ui/switch'

interface AdditionalCareInsuranceProps {
  additionalCareInsuranceForChildless: boolean
  additionalCareInsuranceAge: number
  numberOfChildrenUnder25?: number
  onAdditionalCareInsuranceForChildlessChange: (enabled: boolean) => void
  onAdditionalCareInsuranceAgeChange: (age: number) => void
  onNumberOfChildrenUnder25Change?: (count: number) => void
}

function formatKinderabschlagHint(childrenCount: number): string {
  const reduction = calculateCareInsuranceChildReduction(childrenCount)
  if (reduction > 0) {
    return `Kinderabschlag: −${reduction.toFixed(2).replace('.', ',')} Prozentpunkte Pflegeversicherung (§ 55 Abs. 3 SGB XI)`
  }
  return 'Ab dem 2. bis zum 5. Kind unter 25 Jahren sinkt der Beitrag um je 0,25 Prozentpunkte (max. −1,00 Prozentpunkte).'
}

export function AdditionalCareInsurance({
  additionalCareInsuranceForChildless,
  additionalCareInsuranceAge,
  numberOfChildrenUnder25 = 0,
  onAdditionalCareInsuranceForChildlessChange,
  onAdditionalCareInsuranceAgeChange,
  onNumberOfChildrenUnder25Change,
}: AdditionalCareInsuranceProps) {
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="children-under-25">Anzahl Kinder unter 25 Jahren (Kinderabschlag)</Label>
        <Input
          id="children-under-25"
          type="number"
          min={0}
          max={10}
          value={numberOfChildrenUnder25}
          onChange={e => onNumberOfChildrenUnder25Change?.(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
          className="w-28"
        />
        <div className="text-xs text-muted-foreground">{formatKinderabschlagHint(numberOfChildrenUnder25)}</div>
      </div>

      <div className="flex items-center space-x-2">
        <Switch
          checked={numberOfChildrenUnder25 === 0 && additionalCareInsuranceForChildless}
          disabled={numberOfChildrenUnder25 > 0}
          onCheckedChange={onAdditionalCareInsuranceForChildlessChange}
          id="additional-care-insurance"
        />
        <Label htmlFor="additional-care-insurance">Zusätzlicher Pflegeversicherungsbeitrag für Kinderlose</Label>
      </div>

      {numberOfChildrenUnder25 === 0 && additionalCareInsuranceForChildless && (
        <div className="ml-6 space-y-2">
          <Label htmlFor="additional-care-age">Ab Alter: {additionalCareInsuranceAge} Jahre</Label>
          <Slider
            id="additional-care-age"
            min={18}
            max={35}
            step={1}
            value={[additionalCareInsuranceAge]}
            onValueChange={([value]) => onAdditionalCareInsuranceAgeChange(value)}
            className="w-32"
          />
          <div className="text-xs text-muted-foreground">Zusätzlich 0,6% Pflegeversicherung ab diesem Alter</div>
        </div>
      )}
    </div>
  )
}
