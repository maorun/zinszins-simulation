export const COMPANY_CAR_RATES = {
  combustionBaseRate: 0.01,
  combustionCommuteRate: 0.0003,
  evBaseRate: 0.0025,
  evCommuteRate: 0.000075,
} as const

export interface CompanyCarEtfInput {
  grossListPrice: number
  commuteDistanceKm: number
  marginalTaxAndSocialRatePercent: number
  annualEtfReturnPercent: number
  investmentYears: number
}

export interface CompanyCarEtfResult {
  combustionMonthlyTaxableBenefit: number
  evMonthlyTaxableBenefit: number
  monthlyTaxableBenefitDifference: number
  monthlyNetSalarySavings: number
  annualNetSalarySavings: number
  totalMonths: number
  totalContributed: number
  totalInvestmentGain: number
  etfEndBalance: number
}

export function createDefaultCompanyCarEtfInput(): CompanyCarEtfInput {
  return {
    grossListPrice: 55_000,
    commuteDistanceKm: 20,
    marginalTaxAndSocialRatePercent: 42,
    annualEtfReturnPercent: 7,
    investmentYears: 10,
  }
}

export function calculateCompanyCarEtf(input: CompanyCarEtfInput): CompanyCarEtfResult {
  const grossListPrice = Math.max(0, input.grossListPrice)
  const commuteDistanceKm = Math.max(0, input.commuteDistanceKm)
  const marginalRate = Math.min(60, Math.max(0, input.marginalTaxAndSocialRatePercent)) / 100
  const annualReturn = Math.max(0, input.annualEtfReturnPercent) / 100
  const totalMonths = Math.max(1, Math.round(input.investmentYears * 12))

  const combustionMonthlyTaxableBenefit =
    grossListPrice * (COMPANY_CAR_RATES.combustionBaseRate + COMPANY_CAR_RATES.combustionCommuteRate * commuteDistanceKm)
  const evMonthlyTaxableBenefit =
    grossListPrice * (COMPANY_CAR_RATES.evBaseRate + COMPANY_CAR_RATES.evCommuteRate * commuteDistanceKm)

  const monthlyTaxableBenefitDifference = Math.max(0, combustionMonthlyTaxableBenefit - evMonthlyTaxableBenefit)
  const monthlyNetSalarySavings = monthlyTaxableBenefitDifference * marginalRate
  const annualNetSalarySavings = monthlyNetSalarySavings * 12

  const monthlyReturn = annualReturn > 0 ? Math.pow(1 + annualReturn, 1 / 12) - 1 : 0
  const totalContributed = monthlyNetSalarySavings * totalMonths
  const etfEndBalance =
    monthlyReturn === 0
      ? totalContributed
      : monthlyNetSalarySavings * ((Math.pow(1 + monthlyReturn, totalMonths) - 1) / monthlyReturn)
  const totalInvestmentGain = Math.max(0, etfEndBalance - totalContributed)

  return {
    combustionMonthlyTaxableBenefit,
    evMonthlyTaxableBenefit,
    monthlyTaxableBenefitDifference,
    monthlyNetSalarySavings,
    annualNetSalarySavings,
    totalMonths,
    totalContributed,
    totalInvestmentGain,
    etfEndBalance,
  }
}
