/**
 * Versorgungsfreibetrag and Zuschlag zum Versorgungsfreibetrag for civil servant
 * pensions (Beamtenpension, Versorgungsbezüge) according to § 19 Abs. 2 EStG.
 *
 * The values depend on the year of the first payment (Kohortenprinzip). After the
 * first year they stay fixed in euro: the Freibetrag is not recalculated when the
 * pension grows. The Werbungskosten-Pauschbetrag for Versorgungsbezüge
 * (§ 9a Satz 1 Nr. 1 Buchstabe b EStG) is deducted in addition.
 */

/** Werbungskosten-Pauschbetrag for Versorgungsbezüge in EUR (§ 9a Satz 1 Nr. 1b EStG) */
export const WERBUNGSKOSTEN_PAUSCHBETRAG_VERSORGUNGSBEZUG = 102

/** Row of the table in § 19 Abs. 2 EStG */
export interface VersorgungsfreibetragTableRow {
  /** Percentage of the Versorgungsbezüge (0 to 40) */
  percentage: number
  /** Maximum Versorgungsfreibetrag in EUR */
  maxAmount: number
  /** Zuschlag zum Versorgungsfreibetrag in EUR */
  zuschlag: number
}

const TABLE_FIRST_YEAR = 2005
const TABLE_LAST_YEAR = 2039

/**
 * Table of § 19 Abs. 2 EStG, one row per year of the first payment.
 * Index 0 is the row for "bis 2005", the last row is 2039. From 2040 all values are 0.
 */
const VERSORGUNGSFREIBETRAG_TABLE: readonly VersorgungsfreibetragTableRow[] = [
  { percentage: 40.0, maxAmount: 3000, zuschlag: 900 }, // bis 2005
  { percentage: 38.4, maxAmount: 2880, zuschlag: 864 }, // 2006
  { percentage: 36.8, maxAmount: 2760, zuschlag: 828 }, // 2007
  { percentage: 35.2, maxAmount: 2640, zuschlag: 792 }, // 2008
  { percentage: 33.6, maxAmount: 2520, zuschlag: 756 }, // 2009
  { percentage: 32.0, maxAmount: 2400, zuschlag: 720 }, // 2010
  { percentage: 30.4, maxAmount: 2280, zuschlag: 684 }, // 2011
  { percentage: 28.8, maxAmount: 2160, zuschlag: 648 }, // 2012
  { percentage: 27.2, maxAmount: 2040, zuschlag: 612 }, // 2013
  { percentage: 25.6, maxAmount: 1920, zuschlag: 576 }, // 2014
  { percentage: 24.0, maxAmount: 1800, zuschlag: 540 }, // 2015
  { percentage: 22.4, maxAmount: 1680, zuschlag: 504 }, // 2016
  { percentage: 20.8, maxAmount: 1560, zuschlag: 468 }, // 2017
  { percentage: 19.2, maxAmount: 1440, zuschlag: 432 }, // 2018
  { percentage: 17.6, maxAmount: 1320, zuschlag: 396 }, // 2019
  { percentage: 16.0, maxAmount: 1200, zuschlag: 360 }, // 2020
  { percentage: 15.2, maxAmount: 1140, zuschlag: 342 }, // 2021
  { percentage: 14.4, maxAmount: 1080, zuschlag: 324 }, // 2022
  { percentage: 13.6, maxAmount: 1020, zuschlag: 306 }, // 2023
  { percentage: 12.8, maxAmount: 960, zuschlag: 288 }, // 2024
  { percentage: 12.0, maxAmount: 900, zuschlag: 270 }, // 2025
  { percentage: 11.2, maxAmount: 840, zuschlag: 252 }, // 2026
  { percentage: 10.4, maxAmount: 780, zuschlag: 234 }, // 2027
  { percentage: 9.6, maxAmount: 720, zuschlag: 216 }, // 2028
  { percentage: 8.8, maxAmount: 660, zuschlag: 198 }, // 2029
  { percentage: 8.0, maxAmount: 600, zuschlag: 180 }, // 2030
  { percentage: 7.2, maxAmount: 540, zuschlag: 162 }, // 2031
  { percentage: 6.4, maxAmount: 480, zuschlag: 144 }, // 2032
  { percentage: 5.6, maxAmount: 420, zuschlag: 126 }, // 2033
  { percentage: 4.8, maxAmount: 360, zuschlag: 108 }, // 2034
  { percentage: 4.0, maxAmount: 300, zuschlag: 90 }, // 2035
  { percentage: 3.2, maxAmount: 240, zuschlag: 72 }, // 2036
  { percentage: 2.4, maxAmount: 180, zuschlag: 54 }, // 2037
  { percentage: 1.6, maxAmount: 120, zuschlag: 36 }, // 2038
  { percentage: 0.8, maxAmount: 60, zuschlag: 18 }, // 2039
]

const ZERO_ROW: VersorgungsfreibetragTableRow = { percentage: 0, maxAmount: 0, zuschlag: 0 }

/**
 * Returns the table row of § 19 Abs. 2 EStG for the year of the first payment.
 * Years up to 2005 use the first row. Years from 2040 have no Freibetrag.
 */
export function getVersorgungsfreibetragTableRow(firstPaymentYear: number): VersorgungsfreibetragTableRow {
  if (!Number.isFinite(firstPaymentYear)) {
    return ZERO_ROW
  }
  const year = Math.floor(firstPaymentYear)
  if (year > TABLE_LAST_YEAR) {
    return ZERO_ROW
  }
  const index = Math.max(0, year - TABLE_FIRST_YEAR)
  return { ...VERSORGUNGSFREIBETRAG_TABLE[index] }
}

export interface VersorgungsfreibetragResult extends VersorgungsfreibetragTableRow {
  /** Versorgungsfreibetrag in EUR (percentage of the first-year pension, capped at maxAmount) */
  freibetrag: number
}

/**
 * Calculates the Versorgungsfreibetrag and the Zuschlag for the year of the first payment.
 *
 * @param firstPaymentYear - Year of the first Versorgungsbezug
 * @param firstYearAnnualBezug - Twelve times the Versorgungsbezug of the first full month (EUR)
 */
export function calculateVersorgungsfreibetrag(
  firstPaymentYear: number,
  firstYearAnnualBezug: number,
): VersorgungsfreibetragResult {
  const row = getVersorgungsfreibetragTableRow(firstPaymentYear)
  if (!(firstYearAnnualBezug > 0)) {
    return { ...row, freibetrag: 0, zuschlag: 0 }
  }
  const freibetrag = Math.min((firstYearAnnualBezug * row.percentage) / 100, row.maxAmount)
  return { ...row, freibetrag }
}

export interface VersorgungsbezugTaxationParams {
  /** Year of the first payment (fixes the table row) */
  firstPaymentYear: number
  /** Twelve times the pension of the first full month (EUR); basis for the Freibetrag */
  firstYearAnnualBezug: number
  /** Annual Versorgungsbezug in the year of the calculation (EUR) */
  annualBezug: number
  /** Deduct the Werbungskosten-Pauschbetrag (default: true) */
  includeWerbungskostenPauschbetrag?: boolean
}

export interface VersorgungsbezugTaxationResult extends VersorgungsfreibetragResult {
  /** Werbungskosten-Pauschbetrag deducted in EUR */
  werbungskostenPauschbetrag: number
  /** Taxable part of the Versorgungsbezug in EUR */
  taxableAmount: number
}

/**
 * Calculates the taxable part of an annual Versorgungsbezug.
 * Freibetrag and Zuschlag stay fixed in euro for all years after the first payment.
 * The sum of all deductions never exceeds the pension of the year.
 */
export function calculateVersorgungsbezugTaxation(params: VersorgungsbezugTaxationParams): VersorgungsbezugTaxationResult {
  const { firstPaymentYear, firstYearAnnualBezug, annualBezug, includeWerbungskostenPauschbetrag = true } = params
  const base = calculateVersorgungsfreibetrag(firstPaymentYear, firstYearAnnualBezug)

  if (!(annualBezug > 0)) {
    return { ...base, freibetrag: 0, zuschlag: 0, werbungskostenPauschbetrag: 0, taxableAmount: 0 }
  }

  const freibetrag = Math.min(base.freibetrag, annualBezug)
  const zuschlag = Math.min(base.zuschlag, annualBezug - freibetrag)
  const pauschbetrag = includeWerbungskostenPauschbetrag
    ? Math.min(WERBUNGSKOSTEN_PAUSCHBETRAG_VERSORGUNGSBEZUG, annualBezug - freibetrag - zuschlag)
    : 0

  return {
    ...base,
    freibetrag,
    zuschlag,
    werbungskostenPauschbetrag: pauschbetrag,
    taxableAmount: Math.max(0, annualBezug - freibetrag - zuschlag - pauschbetrag),
  }
}
