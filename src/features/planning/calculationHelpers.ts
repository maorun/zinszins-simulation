// Helper functions to create calculation explanations for different simulation data

export type { CalculationStep, CalculationExplanation } from './calculation-helpers/types'
export {
  createInterestExplanation,
  createTaxExplanation,
  createEndkapitalExplanation,
  createInflationExplanation,
  createIncomeTaxExplanation,
  createWithdrawalInterestExplanation,
} from './calculation-helpers/savings-explanations'
export { createTaxableIncomeExplanation } from './calculation-helpers/taxable-income-explanation'
export {
  createOtherIncomeExplanation,
  createStatutoryPensionExplanation,
} from './calculation-helpers/income-and-pension-explanations'
export { createHealthCareInsuranceExplanation } from './calculation-helpers/health-care-explanation'
