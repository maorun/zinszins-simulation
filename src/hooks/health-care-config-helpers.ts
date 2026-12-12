import {
  createDefaultHealthCareInsuranceConfig,
  type HealthCareInsuranceConfig,
} from '@domain/health-care-insurance'
import type { WithdrawalFormValue } from '~/infrastructure/storage/config-storage'

/**
 * Helper to create health care insurance config update
 */
export function createHealthCareConfigUpdate(
  formValue: WithdrawalFormValue,
  updates: Partial<HealthCareInsuranceConfig>,
): Partial<WithdrawalFormValue> {
  return {
    healthCareInsuranceConfig: {
      ...(formValue.healthCareInsuranceConfig || createDefaultHealthCareInsuranceConfig()),
      ...updates,
    },
  }
}
