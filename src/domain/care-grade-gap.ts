/**
 * German statutory long-term care insurance (Pflegeversicherung, SGB XI)
 * benefit tables (2025/2026 PUEG +4.5% rates) and monthly care-cost gap calculator.
 */

export type Pflegegrad = 1 | 2 | 3 | 4 | 5
export type CareSetting = 'ambulant_pflegegeld' | 'ambulant_sachleistung' | 'stationaer'

export interface CareBenefitRow {
  pflegegrad: Pflegegrad
  ambulantPflegegeld: number
  ambulantSachleistung: number
  stationaerLeistung: number
  entlastungsbetrag: number
}

export const PFLEGEGRAD_BENEFIT_TABLE: Record<Pflegegrad, CareBenefitRow> = {
  1: { pflegegrad: 1, ambulantPflegegeld: 0, ambulantSachleistung: 0, stationaerLeistung: 131, entlastungsbetrag: 131 },
  2: { pflegegrad: 2, ambulantPflegegeld: 347, ambulantSachleistung: 796, stationaerLeistung: 805, entlastungsbetrag: 131 },
  3: { pflegegrad: 3, ambulantPflegegeld: 599, ambulantSachleistung: 1497, stationaerLeistung: 1319, entlastungsbetrag: 131 },
  4: { pflegegrad: 4, ambulantPflegegeld: 800, ambulantSachleistung: 1859, stationaerLeistung: 1855, entlastungsbetrag: 131 },
  5: { pflegegrad: 5, ambulantPflegegeld: 990, ambulantSachleistung: 2299, stationaerLeistung: 2096, entlastungsbetrag: 131 },
}

export interface CareGradeGapInput {
  pflegegrad: Pflegegrad
  setting: CareSetting
  expectedMonthlyCareCost: number
  monthlyPensionAvailable: number
  privateCareInsuranceMonthly: number
}

export interface CareGradeGapOverviewRow {
  pflegegrad: Pflegegrad
  statutoryBenefit: number
  outOfPocketGap: number
  requiredMonthlyWithdrawal: number
}

export interface CareGradeGapResult {
  pflegegrad: Pflegegrad
  setting: CareSetting
  statutoryBenefit: number
  monthlyCareCost: number
  monthlyOutOfPocketGap: number
  requiredMonthlyPortfolioWithdrawal: number
  requiredAnnualPortfolioWithdrawal: number
  overviewAllGrades: CareGradeGapOverviewRow[]
}

export function createDefaultCareGradeGapInput(): CareGradeGapInput {
  return {
    pflegegrad: 3,
    setting: 'stationaer',
    expectedMonthlyCareCost: 3400,
    monthlyPensionAvailable: 1400,
    privateCareInsuranceMonthly: 0,
  }
}

export function getStatutoryCareBenefit(pflegegrad: Pflegegrad, setting: CareSetting): number {
  const row = PFLEGEGRAD_BENEFIT_TABLE[pflegegrad]
  if (setting === 'ambulant_pflegegeld') return row.ambulantPflegegeld
  if (setting === 'ambulant_sachleistung') return row.ambulantSachleistung
  return row.stationaerLeistung
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

export function calculateCareGradeGap(input: CareGradeGapInput): CareGradeGapResult {
  const monthlyCareCost = clampNonNegative(input.expectedMonthlyCareCost)
  const pension = clampNonNegative(input.monthlyPensionAvailable)
  const privateInsurance = clampNonNegative(input.privateCareInsuranceMonthly)

  const grades: Pflegegrad[] = [1, 2, 3, 4, 5]
  const overviewAllGrades: CareGradeGapOverviewRow[] = grades.map((grade) => {
    const benefit = getStatutoryCareBenefit(grade, input.setting)
    const outOfPocketGap = Math.max(0, monthlyCareCost - benefit - privateInsurance)
    const requiredMonthlyWithdrawal = Math.max(0, outOfPocketGap - pension)
    return {
      pflegegrad: grade,
      statutoryBenefit: benefit,
      outOfPocketGap,
      requiredMonthlyWithdrawal,
    }
  })

  const selected = overviewAllGrades.find((r) => r.pflegegrad === input.pflegegrad) ?? overviewAllGrades[0]

  return {
    pflegegrad: input.pflegegrad,
    setting: input.setting,
    statutoryBenefit: selected.statutoryBenefit,
    monthlyCareCost,
    monthlyOutOfPocketGap: selected.outOfPocketGap,
    requiredMonthlyPortfolioWithdrawal: selected.requiredMonthlyWithdrawal,
    requiredAnnualPortfolioWithdrawal: selected.requiredMonthlyWithdrawal * 12,
    overviewAllGrades,
  }
}
