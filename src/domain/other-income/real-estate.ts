/**
 * Real estate (rental income) calculation utilities
 */

import type { OtherIncomeYearResult, RealEstateConfig } from './types'

export function calculateRealEstateIncome(
  config: RealEstateConfig,
  grossAnnualAmount: number,
  yearsFromStart: number,
): { netIncome: number; details: OtherIncomeYearResult['realEstateDetails'] } {
  const vacancyLoss = grossAnnualAmount * (config.vacancyRatePercent / 100)
  const incomeAfterVacancy = grossAnnualAmount - vacancyLoss
  const maintenanceCosts = grossAnnualAmount * (config.maintenanceCostPercent / 100)
  const annualMortgagePayment = config.monthlyMortgagePayment * 12
  const netRentalIncome = incomeAfterVacancy - maintenanceCosts - annualMortgagePayment

  const appreciationFactor = Math.pow(1 + config.propertyAppreciationRate / 100, yearsFromStart)
  const currentPropertyValue = config.propertyValue * appreciationFactor
  const previousValue =
    yearsFromStart > 0
      ? config.propertyValue * Math.pow(1 + config.propertyAppreciationRate / 100, yearsFromStart - 1)
      : config.propertyValue
  const annualAppreciation = config.includeAppreciation ? currentPropertyValue - previousValue : 0

  return {
    netIncome: Math.max(0, netRentalIncome),
    details: {
      maintenanceCosts,
      vacancyLoss,
      propertyValue: currentPropertyValue,
      annualAppreciation,
      netRentalIncome: Math.max(0, netRentalIncome),
    },
  }
}
