import { useCallback } from 'react'
import {
  createDefaultHealthCareInsuranceConfig,
  type StatutoryHealthInsuranceStatus,
} from '@domain/health-care-insurance'
import type { WithdrawalFormValue } from '~/infrastructure/storage/config-storage'

function useHealthCareConfigFieldSetter<K extends keyof ReturnType<typeof createDefaultHealthCareInsuranceConfig>>(
  formValue: WithdrawalFormValue,
  updateFormValue: (value: Partial<WithdrawalFormValue>) => void,
  field: K,
) {
  return useCallback(
    (value: ReturnType<typeof createDefaultHealthCareInsuranceConfig>[K]) => {
      updateFormValue({
        healthCareInsuranceConfig: {
          ...(formValue.healthCareInsuranceConfig || createDefaultHealthCareInsuranceConfig()),
          [field]: value,
        },
      })
    },
    [formValue.healthCareInsuranceConfig, updateFormValue, field],
  )
}

/**
 * Custom hook for base health care insurance configuration handlers
 * Handles: enabled, insurance type, statutory status, and employer contribution settings
 */
export function useBaseHealthCareHandlers(
  formValue: WithdrawalFormValue,
  updateFormValue: (value: Partial<WithdrawalFormValue>) => void,
) {
  const onEnabledChange = useHealthCareConfigFieldSetter(formValue, updateFormValue, 'enabled')
  const onInsuranceTypeChange = useHealthCareConfigFieldSetter(formValue, updateFormValue, 'insuranceType')
  const onStatutoryStatusChange = useHealthCareConfigFieldSetter(formValue, updateFormValue, 'statutoryStatus')
  const onIncludeEmployerContributionChange = useHealthCareConfigFieldSetter(
    formValue,
    updateFormValue,
    'includeEmployerContribution',
  )

  return {
    onEnabledChange,
    onInsuranceTypeChange,
    onStatutoryStatusChange: onStatutoryStatusChange as (status: StatutoryHealthInsuranceStatus) => void,
    onIncludeEmployerContributionChange,
  }
}
