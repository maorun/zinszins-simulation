import type { ChangeEvent } from 'react'
import { type SparplanFormValue } from './SparplanEingabe.helpers'
import { SparplanFormFields } from './sparplan-forms/SparplanFormFields'
import { CostFactorFields } from './sparplan-forms/CostFactorFields'
import { ArbeitnehmersparzulageFields } from './sparplan-forms/ArbeitnehmersparzulageFields'
import { IncomePatternConfiguration } from './sparplan-forms/IncomePatternConfiguration'
import { Button } from '../../components/ui/button'
import { CardContent } from '../../components/ui/card'
import { CollapsibleContent } from '../../components/ui/collapsible'
import { CollapsibleCard, CollapsibleCardHeader } from '../../components/ui/collapsible-card'
import { type SimulationAnnualType, SimulationAnnual } from '@domain/types/simulation'

interface SparplanFormCardProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  formValues: SparplanFormValue
  simulationAnnual: SimulationAnnualType
  onFormChange: (values: SparplanFormValue) => void
  formatDateForInput: (date: Date | string | null, format: string) => string
  handleDateChange: (
    e: ChangeEvent<HTMLInputElement>,
    format: string,
    onChange: (date: Date | null) => void,
  ) => void
  handleNumberChange: (e: ChangeEvent<HTMLInputElement>, onChange: (value: string) => void) => void
  onSubmit: () => void
  isEditMode: boolean
  showCancelButton: boolean
  onCancel: () => void
}

function SparplanFormHeader() {
  return (
    <CollapsibleCardHeader
      className="pb-4"
      titleClassName="text-left text-lg"
      iconClassName="h-5 w-5"
      simplifiedPadding
    >
      💰 Sparpläne erstellen
    </CollapsibleCardHeader>
  )
}

function SparplanFormButtons({
  isEditMode,
  showCancelButton,
  onCancel,
  disabled,
}: {
  isEditMode: boolean
  showCancelButton: boolean
  onCancel?: () => void
  disabled: boolean
}) {
  return (
    <div className="mb-4 space-y-2">
      <div className="flex gap-2">
        <Button variant="default" type="submit" size="lg" disabled={disabled}>
          {isEditMode ? '✏️ Sparplan aktualisieren' : '💾 Sparplan hinzufügen'}
        </Button>
        {showCancelButton && (
          <Button onClick={onCancel} variant="outline" size="lg" type="button">
            Abbrechen
          </Button>
        )}
      </div>
    </div>
  )
}

function SparplanFormOptionalSections({
  formValues,
  simulationAnnual,
  onFormChange,
  handleNumberChange,
}: Pick<SparplanFormCardProps, 'formValues' | 'simulationAnnual' | 'onFormChange' | 'handleNumberChange'>) {
  return (
    <>
      <CostFactorFields
        values={formValues}
        onValueChange={values => onFormChange({ ...formValues, ...values })}
        handleNumberChange={handleNumberChange}
      />
      <ArbeitnehmersparzulageFields
        values={formValues}
        simulationAnnual={simulationAnnual}
        onValueChange={values => onFormChange({ ...formValues, ...values })}
        handleNumberChange={handleNumberChange}
      />
      {simulationAnnual === SimulationAnnual.monthly && (
        <div className="mb-4">
          <IncomePatternConfiguration
            incomePattern={formValues.incomePattern}
            onChange={pattern => onFormChange({ ...formValues, incomePattern: pattern })}
          />
        </div>
      )}
    </>
  )
}

/**
 * Form content for sparplan
 */
function SparplanForm({
  formValues,
  simulationAnnual,
  onFormChange,
  formatDateForInput,
  handleDateChange,
  handleNumberChange,
  onSubmit,
  isEditMode,
  showCancelButton,
  onCancel,
}: Omit<SparplanFormCardProps, 'isOpen' | 'onOpenChange'>) {
  return (
    <form
      onSubmit={e => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <SparplanFormFields
        formValues={formValues}
        simulationAnnual={simulationAnnual}
        onFormChange={onFormChange}
        formatDateForInput={formatDateForInput}
        handleDateChange={handleDateChange}
        handleNumberChange={handleNumberChange}
      />
      <SparplanFormOptionalSections
        formValues={formValues}
        simulationAnnual={simulationAnnual}
        onFormChange={onFormChange}
        handleNumberChange={handleNumberChange}
      />
      <SparplanFormButtons
        isEditMode={isEditMode}
        showCancelButton={showCancelButton}
        onCancel={onCancel}
        disabled={!formValues.start || !formValues.einzahlung}
      />
    </form>
  )
}

export function SparplanFormCard({ isOpen, onOpenChange, ...formProps }: SparplanFormCardProps) {
  return (
    <CollapsibleCard
      hideId="sparplaene-erstellen-form"
      hideTitle="Sparpläne erstellen (Formular)"
      open={isOpen}
      onOpenChange={onOpenChange}
      className="mb-6"
    >
      <SparplanFormHeader />
      <CollapsibleContent>
        <CardContent className="pt-0">
          <div className="mb-4 text-[#666] text-sm">Erstellen Sie regelmäßige Sparpläne mit Start- und Enddatum</div>
          <SparplanForm {...formProps} />
        </CardContent>
      </CollapsibleContent>
    </CollapsibleCard>
  )
}
