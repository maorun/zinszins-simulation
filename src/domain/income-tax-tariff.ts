/**
 * Einkommensteuertarif nach § 32a Absatz 1 EStG für jedes Veranlagungsjahr.
 *
 * Dieses Modul ist die einzige Quelle für die Einkommensteuer-Tarifformel.
 * Alle Berechnungen (Hauptberechnung, Progressionsvorbehalt, Fünftelregelung,
 * Teilzeit-Ruhestand) rufen `calculateIncomeTax` auf.
 *
 * Formeln (zu versteuerndes Einkommen x, abgerundet auf volle Euro):
 * - Zone 1: x <= Grundfreibetrag: Steuer = 0
 * - Zone 2: Steuer = (zone2Y * y + 1400) * y, mit y = (x - Grundfreibetrag) / 10000
 * - Zone 3: Steuer = (zone3Z * z + 2397) * z + zone3Base, mit z = (x - zone2Limit) / 10000
 * - Zone 4: Steuer = 0,42 * x - zone4Constant
 * - Zone 5: Steuer = 0,45 * x - zone5Constant
 * Der Steuerbetrag wird auf volle Euro abgerundet (§ 32a Absatz 1 Satz 6 EStG).
 *
 * Quelle der Koeffizienten: Gesetzestext von § 32a EStG. Die Werte haben keinen
 * Vergleich mit dem BMF-Steuerrechner. Es gibt keine BMF-Verifikation.
 */

export interface IncomeTaxTariff {
  /** Veranlagungsjahr, ab dem dieser Tarif gilt */
  year: number
  /** Grundfreibetrag (Obergrenze der Zone 1) */
  grundfreibetrag: number
  /** Obergrenze der Zone 2 */
  zone2Limit: number
  /** Obergrenze der Zone 3 */
  zone3Limit: number
  /** Obergrenze der Zone 4 (Beginn der Reichensteuer-Zone minus 1 Euro) */
  zone4Limit: number
  /** Koeffizient von y in Zone 2 */
  zone2Y: number
  /** Koeffizient von z in Zone 3 */
  zone3Z: number
  /** Konstanter Summand in Zone 3 */
  zone3Base: number
  /** Abzugsbetrag in Zone 4 */
  zone4Constant: number
  /** Abzugsbetrag in Zone 5 */
  zone5Constant: number
}

/** Tarife nach § 32a EStG, nach Veranlagungsjahr aufsteigend sortiert */
export const INCOME_TAX_TARIFFS: readonly IncomeTaxTariff[] = [
  {
    year: 2024,
    grundfreibetrag: 11784,
    zone2Limit: 17005,
    zone3Limit: 66760,
    zone4Limit: 277825,
    zone2Y: 954.8,
    zone3Z: 181.19,
    zone3Base: 991.21,
    zone4Constant: 10636.31,
    zone5Constant: 18971.06,
  },
  {
    year: 2025,
    grundfreibetrag: 12096,
    zone2Limit: 17443,
    zone3Limit: 68480,
    zone4Limit: 277825,
    zone2Y: 932.3,
    zone3Z: 176.64,
    zone3Base: 1015.13,
    zone4Constant: 10911.92,
    zone5Constant: 19246.67,
  },
  {
    year: 2026,
    grundfreibetrag: 12348,
    zone2Limit: 17799,
    zone3Limit: 69878,
    zone4Limit: 277825,
    zone2Y: 914.51,
    zone3Z: 173.1,
    zone3Base: 1034.87,
    zone4Constant: 11135.63,
    zone5Constant: 19470.38,
  },
]

/** Letztes Jahr mit eigenem Tarif. Spätere Jahre nutzen diesen Tarif. */
export const LATEST_TARIFF_YEAR = INCOME_TAX_TARIFFS[INCOME_TAX_TARIFFS.length - 1].year

/**
 * Wählt den Tarif für ein Veranlagungsjahr.
 * Jahre vor dem ersten Tarif nutzen den ersten Tarif. Spätere Jahre nutzen den letzten Tarif.
 * Jahre ohne endlichen Wert (NaN, Infinity) nutzen den letzten Tarif.
 */
export function getIncomeTaxTariff(year: number = LATEST_TARIFF_YEAR): IncomeTaxTariff {
  if (!Number.isFinite(year)) {
    return INCOME_TAX_TARIFFS[INCOME_TAX_TARIFFS.length - 1]
  }
  let selected = INCOME_TAX_TARIFFS[0]
  for (const tariff of INCOME_TAX_TARIFFS) {
    if (tariff.year <= year) {
      selected = tariff
    }
  }
  return selected
}

/**
 * Berechnet die Einkommensteuer nach § 32a Absatz 1 EStG (Grundtabelle).
 * Der Grundfreibetrag kommt nur aus dem Tarif des Jahres.
 *
 * @param taxableIncome - Zu versteuerndes Einkommen in Euro.
 *   `Infinity` gibt die Steuer der obersten Zone (`Infinity`). `NaN` und `-Infinity` geben 0.
 * @param year - Veranlagungsjahr (Standard: letztes bekanntes Jahr)
 * @returns Einkommensteuer in vollen Euro (abgerundet)
 */
export function calculateIncomeTax(taxableIncome: number, year: number = LATEST_TARIFF_YEAR): number {
  const tariff = getIncomeTaxTariff(year)
  const x = Math.floor(taxableIncome)

  if (Number.isNaN(x) || x <= tariff.grundfreibetrag) {
    return 0
  }

  let tax: number
  if (x <= tariff.zone2Limit) {
    const y = (x - tariff.grundfreibetrag) / 10000
    tax = (tariff.zone2Y * y + 1400) * y
  } else if (x <= tariff.zone3Limit) {
    const z = (x - tariff.zone2Limit) / 10000
    tax = (tariff.zone3Z * z + 2397) * z + tariff.zone3Base
  } else if (x <= tariff.zone4Limit) {
    tax = 0.42 * x - tariff.zone4Constant
  } else {
    tax = 0.45 * x - tariff.zone5Constant
  }

  return Math.floor(tax)
}
