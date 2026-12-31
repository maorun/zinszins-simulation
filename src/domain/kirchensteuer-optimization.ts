/**
 * Kirchensteuer-Optimierung (Church Tax Optimization)
 *
 * This module provides calculations and comparisons for church tax (Kirchensteuer)
 * on capital gains in Germany. It helps investors understand the long-term impact
 * of church tax on their investment returns and explore optimization strategies.
 *
 * Key German Tax Rules:
 * - Kirchensteuer is 8% (Bavaria, Baden-Württemberg) or 9% (other states) of income tax
 * - § 32d Abs. 1 EStG reduces the Abgeltungsteuer when church tax applies (24.45% at 9%, 24.51% at 8%)
 * - Kirchensteuer is calculated on this reduced Abgeltungsteuer, not on the full 25% flat tax
 * - Sparer-Pauschbetrag (1,000 EUR) is deducted before the tax
 * - Sperrvermerk (blocking notice) can prevent automatic church tax deduction
 * - Teilfreistellung (partial exemption) for equity funds applies before church tax
 */

import { calculateEffectiveCapitalGainsRates, type ChurchTaxRate } from './tax-rate-breakdown'

/** Default Sparer-Pauschbetrag in EUR (single person, per year) */
const DEFAULT_SPARER_PAUSCHBETRAG = 1000

/**
 * Configuration for church tax calculation
 */
export interface KirchensteuerConfig {
  kirchensteuerAktiv: boolean
  kirchensteuersatz: number // 8 or 9 (as percentage)
  /**
   * Abgeltungsteuer + Soli in percent (e.g., 26.375). Used for validation only.
   * The tax calculation uses the statutory rates of calculateEffectiveCapitalGainsRates.
   */
  kapitalertragsteuer: number
  teilfreistellungsquote: number // e.g., 30 for equity funds
  /** Sparer-Pauschbetrag in EUR per year (default: 1,000) */
  sparerPauschbetrag?: number
}

/**
 * Map the config to a statutory church tax rate.
 * An active rate other than 8 or 9 gives 0 (no church tax). Use validateKirchensteuerConfig to reject it.
 */
function toChurchTaxRate(config: KirchensteuerConfig): ChurchTaxRate {
  if (!config.kirchensteuerAktiv) {
    return 0
  }
  return config.kirchensteuersatz === 8 ? 0.08 : config.kirchensteuersatz === 9 ? 0.09 : 0
}

/**
 * Result of a single year's church tax calculation
 */
export interface YearlyKirchensteuerResult {
  jahr: number
  kapitalertrag: number // Capital gains before taxes
  teilfreigestellterErtrag: number // After partial exemption
  steuerpflichtigerErtrag: number // Taxable gains
  kapitalertragsteuerBetrag: number // Abgeltungsteuer + Soli amount
  kirchensteuerBetrag: number // Church tax amount
  gesamtsteuer: number // Total tax (Abgeltungsteuer + Kirchensteuer)
  nettoertrag: number // Net gains after all taxes
}

/**
 * Comparison result showing impact of church tax over time
 */
export interface KirchensteuerComparison {
  mitKirchensteuer: {
    gesamtsteuer: number
    nettoertrag: number
    yearlyResults: YearlyKirchensteuerResult[]
  }
  ohneKirchensteuer: {
    gesamtsteuer: number
    nettoertrag: number
    yearlyResults: YearlyKirchensteuerResult[]
  }
  mehrbelastung: number // Additional burden due to church tax
  mehrbelastungProzent: number // As percentage of total gains
}

/**
 * Sperrvermerk simulation result
 */
export interface SperrvermarkSimulation {
  automatischeAbfuehrung: {
    gesamtsteuer: number
    nettoertrag: number
  }
  mitSperrvermerk: {
    gesamtsteuer: number // Same tax liability
    nettoertrag: number // Same net after taxes
    manuelleZahlung: number // Amount to be paid manually via tax return
  }
  hinweis: string
}

/**
 * Calculate church tax on capital gains for a single year
 */
export function calculateYearlyKirchensteuer(
  jahr: number,
  kapitalertrag: number,
  config: KirchensteuerConfig,
): YearlyKirchensteuerResult {
  // Apply partial exemption (Teilfreistellung)
  const teilfreistellungsFaktor = 1 - config.teilfreistellungsquote / 100
  const teilfreigestellterErtrag = kapitalertrag * teilfreistellungsFaktor

  // Deduct the Sparer-Pauschbetrag before the tax
  const configuredPauschbetrag = config.sparerPauschbetrag
  const sparerPauschbetrag = Math.max(
    0,
    configuredPauschbetrag !== undefined && Number.isFinite(configuredPauschbetrag)
      ? configuredPauschbetrag
      : DEFAULT_SPARER_PAUSCHBETRAG,
  )
  const steuerpflichtigerErtrag = Math.max(0, teilfreigestellterErtrag - sparerPauschbetrag)

  // § 32d Abs. 1 EStG: the Abgeltungsteuer is reduced when church tax applies
  const rates = calculateEffectiveCapitalGainsRates(toChurchTaxRate(config))
  const kapitalertragsteuerBetrag =
    steuerpflichtigerErtrag * (rates.abgeltungsteuerRate + rates.solidaritaetszuschlagRate)
  const kirchensteuerBetrag = steuerpflichtigerErtrag * rates.kirchensteuerRate

  // Total tax and net gains
  const gesamtsteuer = kapitalertragsteuerBetrag + kirchensteuerBetrag
  const nettoertrag = kapitalertrag - gesamtsteuer

  return {
    jahr,
    kapitalertrag,
    teilfreigestellterErtrag,
    steuerpflichtigerErtrag,
    kapitalertragsteuerBetrag,
    kirchensteuerBetrag,
    gesamtsteuer,
    nettoertrag,
  }
}

/**
 * Compare investment returns with and without church tax over multiple years
 */
export function compareKirchensteuerImpact(
  yearlyGains: Array<{ jahr: number; kapitalertrag: number }>,
  config: KirchensteuerConfig,
): KirchensteuerComparison {
  // Calculate with church tax
  const mitKirchensteuer = yearlyGains.map(({ jahr, kapitalertrag }) =>
    calculateYearlyKirchensteuer(jahr, kapitalertrag, { ...config, kirchensteuerAktiv: true }),
  )

  // Calculate without church tax
  const ohneKirchensteuer = yearlyGains.map(({ jahr, kapitalertrag }) =>
    calculateYearlyKirchensteuer(jahr, kapitalertrag, { ...config, kirchensteuerAktiv: false }),
  )

  // Sum totals
  const mitKirchensteuerTotal = mitKirchensteuer.reduce(
    (acc, year) => ({
      gesamtsteuer: acc.gesamtsteuer + year.gesamtsteuer,
      nettoertrag: acc.nettoertrag + year.nettoertrag,
    }),
    { gesamtsteuer: 0, nettoertrag: 0 },
  )

  const ohneKirchensteuerTotal = ohneKirchensteuer.reduce(
    (acc, year) => ({
      gesamtsteuer: acc.gesamtsteuer + year.gesamtsteuer,
      nettoertrag: acc.nettoertrag + year.nettoertrag,
    }),
    { gesamtsteuer: 0, nettoertrag: 0 },
  )

  // Calculate additional burden
  const mehrbelastung = mitKirchensteuerTotal.gesamtsteuer - ohneKirchensteuerTotal.gesamtsteuer
  const totalGains = yearlyGains.reduce((sum, { kapitalertrag }) => sum + kapitalertrag, 0)
  const mehrbelastungProzent = totalGains > 0 ? (mehrbelastung / totalGains) * 100 : 0

  return {
    mitKirchensteuer: {
      gesamtsteuer: mitKirchensteuerTotal.gesamtsteuer,
      nettoertrag: mitKirchensteuerTotal.nettoertrag,
      yearlyResults: mitKirchensteuer,
    },
    ohneKirchensteuer: {
      gesamtsteuer: ohneKirchensteuerTotal.gesamtsteuer,
      nettoertrag: ohneKirchensteuerTotal.nettoertrag,
      yearlyResults: ohneKirchensteuer,
    },
    mehrbelastung,
    mehrbelastungProzent,
  }
}

/**
 * Simulate the effect of using Sperrvermerk (blocking automatic church tax deduction)
 */
export function simulateSperrvermerk(
  totalKapitalertrag: number,
  config: KirchensteuerConfig,
): SperrvermarkSimulation {
  const result = calculateYearlyKirchensteuer(new Date().getFullYear(), totalKapitalertrag, config)

  return {
    automatischeAbfuehrung: {
      gesamtsteuer: result.gesamtsteuer,
      nettoertrag: result.nettoertrag,
    },
    mitSperrvermerk: {
      gesamtsteuer: result.gesamtsteuer, // Tax liability remains the same
      nettoertrag: result.nettoertrag, // Net after taxes is the same
      manuelleZahlung: result.kirchensteuerBetrag, // Amount to be paid via tax return
    },
    hinweis:
      'Ein Sperrvermerk verhindert die automatische Abführung der Kirchensteuer durch die Bank. ' +
      'Die Steuerschuld bleibt bestehen und muss über die Steuererklärung abgeführt werden. ' +
      'Dies bietet mehr Liquidität während des Jahres, ändert aber nicht die Gesamtsteuerbelastung.',
  }
}

/**
 * Calculate the effective tax rate including church tax
 */
export function calculateEffectiveTaxRate(config: KirchensteuerConfig): number {
  // Combined rate in percent per § 32d Abs. 1 EStG (27.995 % at 9 % church tax)
  return calculateEffectiveCapitalGainsRates(toChurchTaxRate(config)).combinedRate * 100
}

function isValidSparerPauschbetrag(value: number | undefined): boolean {
  return value === undefined || (Number.isFinite(value) && value >= 0)
}

/**
 * Validate church tax configuration
 */
export function validateKirchensteuerConfig(config: KirchensteuerConfig): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []

  if (config.kirchensteuersatz !== 8 && config.kirchensteuersatz !== 9) {
    errors.push('Kirchensteuersatz muss 8% (Bayern, Baden-Württemberg) oder 9% (andere Bundesländer) sein')
  }

  if (config.kapitalertragsteuer < 25 || config.kapitalertragsteuer > 30) {
    errors.push('Kapitalertragsteuer muss zwischen 25% und 30% liegen (inkl. Solidaritätszuschlag)')
  }

  if (config.teilfreistellungsquote < 0 || config.teilfreistellungsquote > 100) {
    errors.push('Teilfreistellungsquote muss zwischen 0% und 100% liegen')
  }

  if (!isValidSparerPauschbetrag(config.sparerPauschbetrag)) {
    errors.push('Sparer-Pauschbetrag muss eine Zahl größer oder gleich 0 sein')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}
