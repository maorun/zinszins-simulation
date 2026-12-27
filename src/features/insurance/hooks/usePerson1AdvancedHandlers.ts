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

function updatePerson1Config(
  formValue: WithdrawalFormValue,
  updateFormValue: (value: Partial<WithdrawalFormValue>) => void,
  updater: (
    current: CoupleHealthInsuranceConfig['person1'],
    coupleConfig: CoupleHealthInsuranceConfig,
  ) => CoupleHealthInsuranceConfig,
) {
  const coupleConfig = getCoupleConfigOrDefault(formValue)
  const defaults = createDefaultCoupleHealthInsuranceConfig()
  const currentPerson1 = coupleConfig.person1 || defaults.person1
  updateFormValue(createHealthCareConfigUpdate(formValue, { coupleConfig: updater(currentPerson1, coupleConfig) }))
}

/**
 * Custom hook for person1 withdrawal share and care insurance handlers
 */
export function usePerson1AdvancedHandlers(
  formValue: WithdrawalFormValue,
  updateFormValue: (value: Partial<WithdrawalFormValue>) => void,
) {
  const handlePerson1WithdrawalShareChange = useCallback(
    (share: number) =>
      updatePerson1Config(formValue, updateFormValue, (person1, coupleConfig) => ({
        ...coupleConfig,
        person1: { ...person1, withdrawalShare: share },
        person2: { ...(coupleConfig.person2 || createDefaultCoupleHealthInsuranceConfig().person2), withdrawalShare: 1 - share },
      })),
    [formValue, updateFormValue],
  )

  const handlePerson1AdditionalCareInsuranceForChildlessChange = useCallback(
    (enabled: boolean) =>
      updatePerson1Config(formValue, updateFormValue, (person1, coupleConfig) => ({
        ...coupleConfig,
        person1: { ...person1, additionalCareInsuranceForChildless: enabled },
      })),
    [formValue, updateFormValue],
  )

  const handlePerson1NumberOfChildrenUnder25Change = useCallback(
    (count: number) =>
      updatePerson1Config(formValue, updateFormValue, (person1, coupleConfig) => ({
        ...coupleConfig,
        person1: {
          ...person1,
          numberOfChildrenUnder25: count,
          additionalCareInsuranceForChildless: count > 0 ? false : person1.additionalCareInsuranceForChildless,
        },
      })),
    [formValue, updateFormValue],
  )

  return {
    onPerson1WithdrawalShareChange: handlePerson1WithdrawalShareChange,
    onPerson1AdditionalCareInsuranceForChildlessChange: handlePerson1AdditionalCareInsuranceForChildlessChange,
    onPerson1NumberOfChildrenUnder25Change: handlePerson1NumberOfChildrenUnder25Change,
  }
}
