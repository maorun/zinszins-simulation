import { useCallback } from 'react'
import {
  createDefaultCoupleHealthInsuranceConfig,
  type CoupleHealthInsuranceConfig,
} from '@domain/health-care-insurance'
import type { WithdrawalFormValue } from '~/infrastructure/storage/config-storage'
import { createHealthCareConfigUpdate } from './health-care-config-helpers'

/**
 * Helper to get or create couple config with defaults
 */
function getCoupleConfigOrDefault(formValue: WithdrawalFormValue): CoupleHealthInsuranceConfig {
  return formValue.healthCareInsuranceConfig?.coupleConfig || createDefaultCoupleHealthInsuranceConfig()
}

function updatePerson2Config(
  formValue: WithdrawalFormValue,
  updateFormValue: (value: Partial<WithdrawalFormValue>) => void,
  updater: (
    current: CoupleHealthInsuranceConfig['person2'],
    coupleConfig: CoupleHealthInsuranceConfig,
  ) => CoupleHealthInsuranceConfig,
) {
  const coupleConfig = getCoupleConfigOrDefault(formValue)
  const defaults = createDefaultCoupleHealthInsuranceConfig()
  const currentPerson2 = coupleConfig.person2 || defaults.person2
  updateFormValue(createHealthCareConfigUpdate(formValue, { coupleConfig: updater(currentPerson2, coupleConfig) }))
}

/**
 * Custom hook for person2 withdrawal share and care insurance handlers
 */
export function usePerson2AdvancedHandlers(
  formValue: WithdrawalFormValue,
  updateFormValue: (value: Partial<WithdrawalFormValue>) => void,
) {
  const handlePerson2WithdrawalShareChange = useCallback(
    (share: number) =>
      updatePerson2Config(formValue, updateFormValue, (person2, coupleConfig) => ({
        ...coupleConfig,
        person1: { ...(coupleConfig.person1 || createDefaultCoupleHealthInsuranceConfig().person1), withdrawalShare: 1 - share },
        person2: { ...person2, withdrawalShare: share },
      })),
    [formValue, updateFormValue],
  )

  const handlePerson2AdditionalCareInsuranceForChildlessChange = useCallback(
    (enabled: boolean) =>
      updatePerson2Config(formValue, updateFormValue, (person2, coupleConfig) => ({
        ...coupleConfig,
        person2: { ...person2, additionalCareInsuranceForChildless: enabled },
      })),
    [formValue, updateFormValue],
  )

  const handlePerson2NumberOfChildrenUnder25Change = useCallback(
    (count: number) =>
      updatePerson2Config(formValue, updateFormValue, (person2, coupleConfig) => ({
        ...coupleConfig,
        person2: {
          ...person2,
          numberOfChildrenUnder25: count,
          additionalCareInsuranceForChildless: count > 0 ? false : person2.additionalCareInsuranceForChildless,
        },
      })),
    [formValue, updateFormValue],
  )

  return {
    onPerson2WithdrawalShareChange: handlePerson2WithdrawalShareChange,
    onPerson2AdditionalCareInsuranceForChildlessChange: handlePerson2AdditionalCareInsuranceForChildlessChange,
    onPerson2NumberOfChildrenUnder25Change: handlePerson2NumberOfChildrenUnder25Change,
  }
}
