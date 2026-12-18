/**
 * Official German Basiszins (base interest rate) per year for the Vorabpauschale.
 * The Bundesfinanzministerium (BMF) publishes each value in a letter.
 * This is the single source of truth. Import this table. Do not copy it.
 *
 * Source of each year: BMF letter (BMF-Schreiben on the Basiszins for the Vorabpauschale).
 * The letter dates are not verified. Check each date against the BMF website before you cite it.
 * 2018: BMF letter, date not verified
 * 2019: BMF letter, date not verified
 * 2020: BMF letter, date not verified
 * 2021: BMF letter, date not verified
 * 2022: BMF letter, date not verified
 * 2023: BMF letter, date not verified
 * 2024: BMF letter, date not verified
 * 2025: BMF letter, date not verified
 * 2026: BMF letter, date not verified
 */
export const OFFICIAL_BASISZINSEN: Readonly<Record<number, number>> = {
  2018: 0.0087, // 0.87%
  2019: 0.0087, // 0.87%
  2020: 0.007, // 0.70%
  2021: 0.007, // 0.70%
  2022: 0.018, // 1.80%
  2023: 0.0255, // 2.55%
  2024: 0.0229, // 2.29%
  2025: 0.0253, // 2.53%
  2026: 0.032, // 3.20%
}

/** Latest year with an official Basiszins value. */
export const LATEST_OFFICIAL_BASISZINS_YEAR: number = Math.max(...Object.keys(OFFICIAL_BASISZINSEN).map(Number))
