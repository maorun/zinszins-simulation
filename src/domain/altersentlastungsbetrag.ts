/**
 * Altersentlastungsbetrag according to § 24a EStG (including Wachstumschancengesetz).
 *
 * A taxpayer who has completed their 64th year of life before the beginning of the
 * calendar year (i.e. starting in the calendar year following the 64th birthday:
 * `birthYear + 65`) receives a tax deduction on positive non-pension income
 * (such as rental income, business/self-employment income, or part-time employment).
 *
 * Pension income (e.g. statutory pension, Betriebsrente, Rürup-Rente, Riester-Rente,
 * BU-Rente) and tax-free income do NOT qualify for the Altersentlastungsbetrag.
 *
 * The percentage and maximum annual deduction are determined once by the cohort year
 * (the calendar year following the 64th birthday) and remain constant for all later years.
 */

export interface AltersentlastungsbetragRate {
  /** Cohort year (the calendar year following the 64th birthday: birthYear + 65) */
  cohortYear: number
  /** Percentage rate in percent (0 to 40, e.g. 13.2 for 13.2%) */
  percentage: number
  /** Maximum annual deduction in EUR (0 to 1900) */
  maxAmount: number
}

export interface AltersentlastungsbetragResult {
  /** Whether the person is eligible in the assessment year */
  isEligible: boolean
  /** Cohort year (birthYear + 65, the year after turning 64) */
  cohortYear: number
  /** Applicable percentage rate from § 24a EStG table (0 if not eligible) */
  percentage: number
  /** Applicable maximum deduction amount in EUR (0 if not eligible) */
  maxAmount: number
  /** Eligible positive non-pension income in EUR */
  eligibleIncome: number
  /** Actual Altersentlastungsbetrag deduction in EUR */
  deduction: number
}

/**
 * Income types from `OtherIncomeSource` that are excluded from Altersentlastungsbetrag
 * (§ 24a Satz 2 EStG: pensions, Versorgungsbezüge, Leibrenten, plus tax-free/expense types).
 */
const INELIGIBLE_OTHER_INCOME_TYPES = new Set<string>([
  'pension',
  'bu_rente',
  'ruerup_rente',
  'riester_rente',
  'versorgungsbezug',
  'survivor_pension',
  'kindergeld',
  'elterngeld',
  'pflegezusatzversicherung',
  'risikolebensversicherung',
  'kinder_bildung',
  'depot_auf_kind',
  'kapitallebensversicherung',
])

/**
 * Returns whether an `OtherIncomeSource` income type is eligible for the Altersentlastungsbetrag.
 * Pension and tax-free/expense types are excluded; rental, business, investment, and other
 * (e.g. part-time work) income types are eligible.
 */
export function isAltersentlastungsbetragEligibleIncomeType(incomeType: string): boolean {
  return !INELIGIBLE_OTHER_INCOME_TYPES.has(incomeType)
}

/**
 * Returns the cohort year for the Altersentlastungsbetrag:
 * the calendar year following the year in which the person turns 64 (`birthYear + 65`).
 */
export function getAltersentlastungsbetragCohortYear(birthYear: number): number {
  return birthYear + 65
}

/**
 * Returns the § 24a EStG percentage and maximum annual deduction for a given cohort year,
 * including the Wachstumschancengesetz schedule:
 * - Up to 2005: 40.0%, max 1,900 €
 * - 2006–2020: -1.6 percentage points/year, -76 €/year (down to 16.0%, max 760 € in 2020)
 * - 2021–2022: -0.8 percentage points/year, -38 €/year (down to 14.4%, max 684 € in 2022)
 * - 2023–2057: -0.4 percentage points/year, -19 €/year (Wachstumschancengesetz)
 * - 2058+: 0.0%, max 0 €
 */
export function getAltersentlastungsbetragRate(cohortYear: number): AltersentlastungsbetragRate {
  if (cohortYear <= 2005) {
    return { cohortYear, percentage: 40.0, maxAmount: 1900 }
  }

  if (cohortYear <= 2020) {
    const yearsAfter2005 = cohortYear - 2005
    return {
      cohortYear,
      percentage: Math.round((40.0 - 1.6 * yearsAfter2005) * 10) / 10,
      maxAmount: 1900 - 76 * yearsAfter2005,
    }
  }

  if (cohortYear <= 2022) {
    const yearsAfter2020 = cohortYear - 2020
    return {
      cohortYear,
      percentage: Math.round((16.0 - 0.8 * yearsAfter2020) * 10) / 10,
      maxAmount: 760 - 38 * yearsAfter2020,
    }
  }

  if (cohortYear <= 2057) {
    const yearsAfter2022 = cohortYear - 2022
    return {
      cohortYear,
      percentage: Math.round((14.4 - 0.4 * yearsAfter2022) * 10) / 10,
      maxAmount: 684 - 19 * yearsAfter2022,
    }
  }

  return { cohortYear, percentage: 0, maxAmount: 0 }
}

/**
 * Calculates the Altersentlastungsbetrag (§ 24a EStG) for a person in a given assessment year.
 *
 * @param eligibleIncome - Positive sum of eligible non-pension income in EUR
 * @param birthYear - Birth year of the person
 * @param assessmentYear - Calendar year of tax assessment
 * @returns Detailed Altersentlastungsbetrag calculation result
 */
export function calculateAltersentlastungsbetrag(
  eligibleIncome: number,
  birthYear: number,
  assessmentYear: number,
): AltersentlastungsbetragResult {
  const cohortYear = getAltersentlastungsbetragCohortYear(birthYear)
  const positiveEligibleIncome = Math.max(0, eligibleIncome)

  if (assessmentYear < cohortYear) {
    return {
      isEligible: false,
      cohortYear,
      percentage: 0,
      maxAmount: 0,
      eligibleIncome: positiveEligibleIncome,
      deduction: 0,
    }
  }

  const rate = getAltersentlastungsbetragRate(cohortYear)
  const rawDeduction = positiveEligibleIncome * (rate.percentage / 100)
  const deduction = Math.min(rate.maxAmount, rawDeduction)

  return {
    isEligible: true,
    cohortYear,
    percentage: rate.percentage,
    maxAmount: rate.maxAmount,
    eligibleIncome: positiveEligibleIncome,
    deduction,
  }
}
