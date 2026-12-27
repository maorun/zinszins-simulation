import { useCallback } from 'react'
import {
  createDefaultHealthCareInsuranceConfig,
  type HealthCareInsuranceConfig,
} from '@domain/health-care-insurance'
import type { WithdrawalFormValue } from '~/infrastructure/storage/config-storage'

function updateGeneralConfig(
  formValue: WithdrawalFormValue,
  updateFormValue: (value: Partial<WithdrawalFormValue>) => void,
  patch: Partial<HealthCareInsuranceConfig>,
) {
  updateFormValue({
    healthCareInsuranceConfig: {
      ...(formValue.healthCareInsuranceConfig || createDefaultHealthCareInsuranceConfig()),
      ...patch,
    },
  })
}

/**
 * Custom hook for general health insurance configuration handlers
 * Handles: retirement start year, additional care insurance for childless, age, children under 25
 */
export function useGeneralHealthCareHandlers(
  formValue: WithdrawalFormValue,
  updateFormValue: (value: Partial<WithdrawalFormValue>) => void,
) {
  const handleRetirementStartYearChange = useCallback(
    (year: number) => updateGeneralConfig(formValue, updateFormValue, { retirementStartYear: year }),
    [formValue, updateFormValue],
  )

  const handleAdditionalCareInsuranceForChildlessChange = useCallback(
    (enabled: boolean) =>
      updateGeneralConfig(formValue, updateFormValue, { additionalCareInsuranceForChildless: enabled }),
    [formValue, updateFormValue],
  )

  const handleAdditionalCareInsuranceAgeChange = useCallback(
    (age: number) => updateGeneralConfig(formValue, updateFormValue, { additionalCareInsuranceAge: age }),
    [formValue, updateFormValue],
  )

  const handleNumberOfChildrenUnder25Change = useCallback(
    (count: number) =>
      updateGeneralConfig(formValue, updateFormValue, {
        numberOfChildrenUnder25: count,
        additionalCareInsuranceForChildless:
          count > 0 ? false : formValue.healthCareInsuranceConfig?.additionalCareInsuranceForChildless || false,
      }),
    [formValue, updateFormValue],
  )

  return {
    onRetirementStartYearChange: handleRetirementStartYearChange,
    onAdditionalCareInsuranceForChildlessChange: handleAdditionalCareInsuranceForChildlessChange,
    onAdditionalCareInsuranceAgeChange: handleAdditionalCareInsuranceAgeChange,
    onNumberOfChildrenUnder25Change: handleNumberOfChildrenUnder25Change,
  }
}
