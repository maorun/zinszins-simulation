/**
 * Private pension calculators: Rürup-Rente (Basis-Rente) and Riester-Rente
 */

import {
  calculateRuerupTaxDeduction,
  calculateRuerupPensionTaxation,
  getRuerupDeductibilityLimits,
  getRuerupPensionTaxablePercentage,
} from '../ruerup-rente'

import {
  calculateRiesterTaxBenefit,
  calculateRiesterPensionTaxation,
  calculateRiesterAllowances,
} from '../riester-rente'

import type {
  OtherIncomeSource,
  OtherIncomeYearResult,
  RiesterRenteConfig,
  RuerupRenteConfig,
} from './types'

function calculateRuerupContributionPhase(
  config: RuerupRenteConfig,
  year: number,
  age: number,
): {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  ruerupRenteDetails: OtherIncomeYearResult['ruerupRenteDetails']
} {
  const deductionResult = calculateRuerupTaxDeduction(
    config.annualContribution,
    year,
    config.civilStatus,
    config.contributionPhaseTaxRate,
  )

  const limits = getRuerupDeductibilityLimits(year)

  return {
    grossMonthlyAmount: -config.annualContribution / 12,
    grossAnnualAmount: -config.annualContribution,
    ruerupRenteDetails: {
      age,
      isContributionPhase: true,
      isPensionPhase: false,
      annualContribution: config.annualContribution,
      taxDeduction: deductionResult.deductibleAmount,
      taxSavings: deductionResult.estimatedTaxSavings,
      deductiblePercentage: limits.deductiblePercentage,
      monthlyPension: 0,
      taxablePercentage: 0,
      taxableAmount: 0,
      incomeTax: 0,
      netAnnualPension: 0,
    },
  }
}

function calculateRuerupPensionPhase(
  config: RuerupRenteConfig,
  year: number,
  age: number,
): {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  ruerupRenteDetails: OtherIncomeYearResult['ruerupRenteDetails']
} {
  const yearsFromStart = year - config.pensionStartYear
  const inflationFactor = Math.pow(1 + config.pensionIncreaseRate, yearsFromStart)
  const adjustedMonthlyPension = config.expectedMonthlyPension * inflationFactor

  const pensionResult = calculateRuerupPensionTaxation(
    adjustedMonthlyPension,
    config.pensionStartYear,
    year,
    config.pensionIncreaseRate,
    config.pensionPhaseTaxRate,
  )

  const taxablePercentage = getRuerupPensionTaxablePercentage(config.pensionStartYear)

  return {
    grossMonthlyAmount: adjustedMonthlyPension,
    grossAnnualAmount: pensionResult.grossAnnualPension,
    ruerupRenteDetails: {
      age,
      isContributionPhase: false,
      isPensionPhase: true,
      annualContribution: 0,
      taxDeduction: 0,
      taxSavings: 0,
      deductiblePercentage: 0,
      monthlyPension: adjustedMonthlyPension,
      taxablePercentage,
      taxableAmount: pensionResult.taxableAmount,
      incomeTax: pensionResult.incomeTax,
      netAnnualPension: pensionResult.netAnnualPension,
    },
  }
}

export function applyRuerupRenteLogic(
  source: OtherIncomeSource,
  year: number,
  amounts: { grossMonthlyAmount: number; grossAnnualAmount: number },
): {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  ruerupRenteDetails?: OtherIncomeYearResult['ruerupRenteDetails']
} {
  if (source.type !== 'ruerup_rente' || !source.ruerupRenteConfig) {
    return amounts
  }

  const config = source.ruerupRenteConfig
  const age = year - config.birthYear
  const isContributionPhase = year < config.pensionStartYear
  const isPensionPhase = year >= config.pensionStartYear

  if (isContributionPhase) {
    return calculateRuerupContributionPhase(config, year, age)
  }

  if (isPensionPhase) {
    return calculateRuerupPensionPhase(config, year, age)
  }

  return { grossMonthlyAmount: 0, grossAnnualAmount: 0 }
}

function calculateRiesterContributionPhase(
  config: RiesterRenteConfig,
  year: number,
  age: number,
): {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  riesterRenteDetails: OtherIncomeYearResult['riesterRenteDetails']
} {
  const benefitResult = calculateRiesterTaxBenefit(
    config.annualContribution,
    config.annualGrossIncome,
    config.numberOfChildren,
    config.childrenBirthYears,
    year,
    config.contributionPhaseTaxRate,
  )

  const allowances = calculateRiesterAllowances(
    config.numberOfChildren,
    config.childrenBirthYears,
    year,
  )

  return {
    grossMonthlyAmount: -config.annualContribution / 12,
    grossAnnualAmount: -config.annualContribution,
    riesterRenteDetails: {
      age,
      isContributionPhase: true,
      isPensionPhase: false,
      annualContribution: config.annualContribution,
      allowances: benefitResult.allowances,
      minimumContribution: benefitResult.minimumContribution,
      meetsMinimumContribution: benefitResult.meetsMinimumContribution,
      taxDeductionAmount: benefitResult.taxDeductionAmount,
      taxSavingsFromDeduction: benefitResult.taxSavingsFromDeduction,
      totalBenefit: benefitResult.totalBenefit,
      benefitMethod: benefitResult.benefitMethod,
      childAllowanceDetails: allowances.childAllowanceDetails,
      monthlyPension: 0,
      taxablePercentage: 0,
      taxableAmount: 0,
      incomeTax: 0,
      netAnnualPension: 0,
    },
  }
}

function calculateRiesterPensionPhase(
  config: RiesterRenteConfig,
  year: number,
  age: number,
): {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  riesterRenteDetails: OtherIncomeYearResult['riesterRenteDetails']
} {
  const pensionResult = calculateRiesterPensionTaxation(
    config.expectedMonthlyPension,
    config.pensionStartYear,
    year,
    config.pensionIncreaseRate,
    config.pensionPhaseTaxRate,
  )

  return {
    grossMonthlyAmount: pensionResult.grossMonthlyPension,
    grossAnnualAmount: pensionResult.grossAnnualPension,
    riesterRenteDetails: {
      age,
      isContributionPhase: false,
      isPensionPhase: true,
      annualContribution: 0,
      allowances: 0,
      minimumContribution: 0,
      meetsMinimumContribution: true,
      taxDeductionAmount: 0,
      taxSavingsFromDeduction: 0,
      totalBenefit: 0,
      benefitMethod: 'allowances',
      childAllowanceDetails: [],
      monthlyPension: pensionResult.grossMonthlyPension,
      taxablePercentage: pensionResult.taxablePercentage,
      taxableAmount: pensionResult.taxableAmount,
      incomeTax: pensionResult.incomeTax,
      netAnnualPension: pensionResult.netAnnualPension,
    },
  }
}

export function applyRiesterRenteLogic(
  source: OtherIncomeSource,
  year: number,
  amounts: { grossMonthlyAmount: number; grossAnnualAmount: number },
): {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  riesterRenteDetails?: OtherIncomeYearResult['riesterRenteDetails']
} {
  if (source.type !== 'riester_rente' || !source.riesterRenteConfig) {
    return amounts
  }

  const config = source.riesterRenteConfig
  const age = year - config.birthYear
  const isContributionPhase = year < config.pensionStartYear
  const isPensionPhase = year >= config.pensionStartYear

  if (isContributionPhase) {
    return calculateRiesterContributionPhase(config, year, age)
  }

  if (isPensionPhase) {
    return calculateRiesterPensionPhase(config, year, age)
  }

  return { grossMonthlyAmount: 0, grossAnnualAmount: 0 }
}
