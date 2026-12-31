import { describe, it, expect } from 'vitest'
import { createPlanConfig, runPlan } from './run-plan'
import { createFallbackWithdrawalConfiguration } from './withdrawal-params'
import { createDefaultMultiAssetConfig } from '@domain/multi-asset-portfolio'
import type { SimulationConfig } from '@domain/types/simulation-config'
import type { SparplanElement } from '@domain/types/sparplan'

const YEAR_TODAY = 2024

function createConfig(overrides: Partial<SimulationConfig> = {}): SimulationConfig {
  return createPlanConfig({
    startEnd: [2030, 2040],
    endOfLife: 2040,
    rendite: 5,
    steuerlast: 26.375,
    teilfreistellungsquote: 30,
    freibetragPerYear: { 2024: 2000 },
    sparplan: [{ id: 1, start: new Date('2024-01-01'), end: new Date('2029-12-31'), einzahlung: 12000 }],
    simulationAnnual: 'yearly',
    ...overrides,
  })
}

function lastEndkapital(elements: SparplanElement[], year: number): number {
  return elements.reduce((sum, element) => sum + (element.simulation?.[year]?.endkapital ?? 0), 0)
}

describe('runPlan', () => {
  describe('savings phase', () => {
    it('simulates the savings plan until the end of the savings phase', () => {
      const { savings } = runPlan(createConfig(), { yearToday: YEAR_TODAY })

      expect(savings.length).toBeGreaterThan(0)
      expect(lastEndkapital(savings, 2030)).toBeGreaterThan(0)
    })

    it('returns no withdrawal result if the configuration has no withdrawal', () => {
      expect(runPlan(createConfig(), { yearToday: YEAR_TODAY }).withdrawal).toBeNull()
    })

    it('replaces the return mode with a fixed return for renditeOverride', () => {
      const random = createConfig({ returnMode: 'random', averageReturn: 7, standardDeviation: 15, randomSeed: 1 })
      const overridden = runPlan(random, { yearToday: YEAR_TODAY, renditeOverride: 5 })
      const fixed = runPlan(createConfig({ returnMode: 'fixed' }), { yearToday: YEAR_TODAY })

      expect(lastEndkapital(overridden.savings, 2030)).toBe(lastEndkapital(fixed.savings, 2030))
    })

    it('gives the same result for the same seed', () => {
      const config = createConfig({ returnMode: 'random', averageReturn: 7, standardDeviation: 15, randomSeed: 7 })

      const first = runPlan(config, { yearToday: YEAR_TODAY })
      const second = runPlan(config, { yearToday: YEAR_TODAY })

      expect(lastEndkapital(first.savings, 2030)).toBe(lastEndkapital(second.savings, 2030))
    })

    it('reads the tax settings of the configuration', () => {
      const large = { sparplan: [{ id: 1, start: new Date('2024-01-01'), end: new Date('2029-12-31'), einzahlung: 200000 }] }
      const taxFree = runPlan(createConfig({ ...large, steuerlast: 0, freibetragPerYear: {} }), { yearToday: YEAR_TODAY })
      const taxed = runPlan(
        createConfig({ ...large, steuerlast: 40, freibetragPerYear: {}, steuerReduzierenEndkapitalSparphase: true }),
        { yearToday: YEAR_TODAY },
      )

      expect(lastEndkapital(taxed.savings, 2030)).toBeLessThan(lastEndkapital(taxFree.savings, 2030))
    })

    it('applies the inflation settings of the savings phase', () => {
      const without = runPlan(createConfig({ inflationAktivSparphase: false }), { yearToday: YEAR_TODAY })
      const withInflation = runPlan(
        createConfig({ inflationAktivSparphase: true, inflationsrateSparphase: 3.5, inflationAnwendungSparphase: 'gesamtmenge' }),
        { yearToday: YEAR_TODAY },
      )

      const entry = (elements: SparplanElement[]) => elements.find(element => element.simulation?.[2030])?.simulation?.[2030]
      expect(entry(withInflation.savings)?.endkapitalReal).not.toBe(entry(without.savings)?.endkapitalReal)
    })

    it('does not simulate again for simulatedElements', () => {
      const { savings } = runPlan(createConfig(), { yearToday: YEAR_TODAY })
      const second = runPlan(createConfig({ rendite: 20 }), { yearToday: YEAR_TODAY, simulatedElements: savings })

      expect(second.savings).toBe(savings)
    })

    it('uses the multi asset configuration for the multi asset return mode', () => {
      const multi = createConfig({ returnMode: 'multiasset', multiAssetConfig: createDefaultMultiAssetConfig() })

      const multiResult = runPlan(multi, { yearToday: YEAR_TODAY })
      const fixedResult = runPlan(createConfig(), { yearToday: YEAR_TODAY })

      expect(lastEndkapital(multiResult.savings, 2030)).not.toBe(lastEndkapital(fixedResult.savings, 2030))
    })

    it('uses the yearly returns of the variable return mode (percent)', () => {
      const returns = { 2024: 10, 2025: 10, 2026: 10, 2027: 10, 2028: 10, 2029: 10, 2030: 10 }
      const variable = runPlan(createConfig({ returnMode: 'variable', variableReturns: returns }), { yearToday: YEAR_TODAY })
      const fixed = runPlan(createConfig(), { yearToday: YEAR_TODAY })

      expect(lastEndkapital(variable.savings, 2030)).toBeGreaterThan(lastEndkapital(fixed.savings, 2030))
    })

    it('applies Black Swan returns in the variable return mode only', () => {
      const base = { returnMode: 'variable' as const, variableReturns: { 2025: 5, 2026: 5, 2027: 5, 2028: 5 } }
      const without = runPlan(createConfig(base), { yearToday: YEAR_TODAY })
      const crash = runPlan(createConfig(base), { yearToday: YEAR_TODAY, blackSwanReturns: { 2026: -0.4 } })
      const fixedCrash = runPlan(createConfig(), { yearToday: YEAR_TODAY, blackSwanReturns: { 2026: -0.4 } })
      const fixed = runPlan(createConfig(), { yearToday: YEAR_TODAY })

      expect(lastEndkapital(crash.savings, 2030)).toBeLessThan(lastEndkapital(without.savings, 2030))
      expect(lastEndkapital(fixedCrash.savings, 2030)).toBe(lastEndkapital(fixed.savings, 2030))
    })

    it('applies the return modifiers of an inflation scenario in the variable return mode', () => {
      const base = { returnMode: 'variable' as const, variableReturns: { 2025: 5, 2026: 5, 2027: 5, 2028: 5 } }
      const without = runPlan(createConfig(base), { yearToday: YEAR_TODAY })
      const modified = runPlan(createConfig(base), {
        yearToday: YEAR_TODAY,
        inflationScenarioReturnModifiers: { 2026: -0.1 },
      })

      expect(lastEndkapital(modified.savings, 2030)).toBeLessThan(lastEndkapital(without.savings, 2030))
    })

    it('uses the yearly inflation rates of an inflation scenario', () => {
      const config = createConfig({ inflationAktivSparphase: true, inflationsrateSparphase: 2, inflationAnwendungSparphase: 'gesamtmenge' })
      const without = runPlan(config, { yearToday: YEAR_TODAY })
      const scenario = runPlan(config, {
        yearToday: YEAR_TODAY,
        inflationScenarioRates: { 2025: 0.2, 2026: 0.2, 2027: 0.2, 2028: 0.2, 2029: 0.2, 2030: 0.2 },
      })

      const real = (elements: SparplanElement[]) =>
        elements.reduce((sum, element) => sum + (element.simulation?.[2030]?.endkapitalReal ?? 0), 0)
      expect(real(scenario.savings)).not.toBe(real(without.savings))
    })
  })

  describe('withdrawal phase', () => {
    const withdrawal = createFallbackWithdrawalConfiguration(5)

    it('calculates the withdrawal from the year after the savings phase until the end of life', () => {
      const { withdrawal: result } = runPlan(createConfig({ withdrawal }), { yearToday: YEAR_TODAY })

      expect(result).not.toBeNull()
      expect(Math.min(...Object.keys(result!).map(Number))).toBe(2031)
      expect(Math.max(...Object.keys(result!).map(Number))).toBe(2040)
    })

    it('takes the strategy of the withdrawal configuration', () => {
      const monthly = { ...withdrawal, formValue: { ...withdrawal.formValue, strategie: 'monatlich_fest' as const, monatlicheBetrag: 1000 } }

      const four = runPlan(createConfig({ withdrawal }), { yearToday: YEAR_TODAY }).withdrawal!
      const fixed = runPlan(createConfig({ withdrawal: monthly }), { yearToday: YEAR_TODAY }).withdrawal!

      expect(fixed[2031].entnahme).not.toBe(four[2031].entnahme)
    })

    it('applies the inflation setting of the withdrawal configuration', () => {
      const inflation = { ...withdrawal, formValue: { ...withdrawal.formValue, inflationAktiv: true, inflationsrate: 5 } }

      const flat = runPlan(createConfig({ withdrawal }), { yearToday: YEAR_TODAY }).withdrawal!
      const adjusted = runPlan(createConfig({ withdrawal: inflation }), { yearToday: YEAR_TODAY }).withdrawal!

      expect(adjusted[2040].entnahme).not.toBe(flat[2040].entnahme)
    })

    it('uses the segments for a segmented withdrawal', () => {
      const segment = {
        id: 'segment-1',
        name: 'Segment 1',
        startYear: 2031,
        endYear: 2035,
        strategy: '4prozent' as const,
        withdrawalFrequency: 'yearly' as const,
        returnConfig: { mode: 'fixed' as const, fixedRate: 0.05 },
      }
      const segmented = { ...withdrawal, useSegmentedWithdrawal: true, withdrawalSegments: [segment] }

      const result = runPlan(createConfig({ withdrawal: segmented }), { yearToday: YEAR_TODAY }).withdrawal!

      expect(Object.keys(result).map(Number)).toEqual([2031, 2032, 2033, 2034, 2035])
      expect(result[2031].entnahme).toBeGreaterThan(0)
    })

    describe('settings that change the withdrawal', () => {
      const large = { sparplan: [{ id: 1, start: new Date('2024-01-01'), end: new Date('2029-12-31'), einzahlung: 200000 }] }
      const years = (result: Record<number, { endkapital: number; bezahlteSteuer: number }>) =>
        JSON.stringify(Object.entries(result).map(([year, entry]) => [year, entry.endkapital, entry.bezahlteSteuer]))
      const base = () => runPlan(createConfig({ ...large, withdrawal }), { yearToday: YEAR_TODAY }).withdrawal!

      it('applies the Grundfreibetrag', () => {
        const active = runPlan(
          createConfig({ ...large, withdrawal, grundfreibetragAktiv: true, grundfreibetragBetrag: 11604 }),
          { yearToday: YEAR_TODAY },
        ).withdrawal!

        expect(years(active)).not.toBe(years(base()))
      })

      it('uses the official Grundfreibetrag of each year unless the manual mode is set', () => {
        const official = runPlan(
          createConfig({ ...large, withdrawal, grundfreibetragAktiv: true, grundfreibetragBetrag: 11604 }),
          { yearToday: YEAR_TODAY },
        ).withdrawal!
        const manual = runPlan(
          createConfig({
            ...large,
            withdrawal,
            grundfreibetragAktiv: true,
            grundfreibetragBetrag: 11604,
            grundfreibetragManuell: true,
          }),
          { yearToday: YEAR_TODAY },
        ).withdrawal!
        const lastYear = Math.max(...Object.keys(official).map(Number))

        expect(official[lastYear].genutzterGrundfreibetrag).toBeGreaterThan(manual[lastYear].genutzterGrundfreibetrag ?? 0)
      })

      it('falls back to the official Grundfreibetrag when the manual mode has no amount', () => {
        const official = runPlan(createConfig({ ...large, withdrawal, grundfreibetragAktiv: true }), {
          yearToday: YEAR_TODAY,
        }).withdrawal!
        const manualWithoutAmount = runPlan(
          createConfig({ ...large, withdrawal, grundfreibetragAktiv: true, grundfreibetragManuell: true }),
          { yearToday: YEAR_TODAY },
        ).withdrawal!

        expect(years(manualWithoutAmount)).toBe(years(official))
      })

      it('applies the Günstigerprüfung', () => {
        const active = runPlan(
          createConfig({ ...large, withdrawal, guenstigerPruefungAktiv: true, personalTaxRate: 10 }),
          { yearToday: YEAR_TODAY },
        ).withdrawal!

        expect(years(active)).not.toBe(years(base()))
      })

      it('applies the tax setting of the withdrawal phase', () => {
        const notReduced = runPlan(
          createConfig({ ...large, withdrawal, steuerReduzierenEndkapitalEntspharphase: false }),
          { yearToday: YEAR_TODAY },
        ).withdrawal!
        const reduced = runPlan(
          createConfig({ ...large, withdrawal, steuerReduzierenEndkapitalEntspharphase: true }),
          { yearToday: YEAR_TODAY },
        ).withdrawal!

        expect(years(notReduced)).not.toBe(years(reduced))
        expect(years(reduced)).toBe(years(base()))
      })

      it('applies the tax rate in percent', () => {
        const low = runPlan(createConfig({ ...large, withdrawal, steuerlast: 5, freibetragPerYear: {} }), { yearToday: YEAR_TODAY }).withdrawal!
        const high = runPlan(createConfig({ ...large, withdrawal, steuerlast: 45, freibetragPerYear: {} }), { yearToday: YEAR_TODAY }).withdrawal!

        expect(high[2040].endkapital).toBeLessThan(low[2040].endkapital)
      })

      it('applies the statutory pension', () => {
        const pension = {
          enabled: true,
          startYear: 2033,
          monthlyAmount: 1500,
          annualIncreaseRate: 1,
          taxablePercentage: 80,
          retirementAge: 67,
        }
        const withPension = runPlan(createConfig({ ...large, withdrawal, statutoryPensionConfig: pension }), { yearToday: YEAR_TODAY }).withdrawal!

        expect(base()[2034].statutoryPension).toBeUndefined()
        expect(withPension[2034].statutoryPension?.grossAnnualAmount).toBeGreaterThan(0)
        expect(withPension[2032].statutoryPension).toBeUndefined()
      })

      it('gives the couple pension configuration priority over the single configuration', () => {
        const single = { enabled: true, startYear: 2033, monthlyAmount: 1500, annualIncreaseRate: 1, taxablePercentage: 80, retirementAge: 67 }
        const couple = { enabled: false, planningMode: 'couple' as const }
        const withSingle = runPlan(createConfig({ ...large, withdrawal, statutoryPensionConfig: single }), { yearToday: YEAR_TODAY }).withdrawal!
        const withCouple = runPlan(
          createConfig({ ...large, withdrawal, statutoryPensionConfig: single, coupleStatutoryPensionConfig: couple as never }),
          { yearToday: YEAR_TODAY },
        ).withdrawal!

        expect(withSingle[2034].statutoryPension?.grossAnnualAmount).toBeGreaterThan(0)
        expect(withCouple[2034].statutoryPension).toBeUndefined()
      })
    })
  })

  describe('church tax in the Günstigerprüfung of the savings phase', () => {
    const savingsTax = (kirchensteuerAktiv: boolean, kirchensteuersatz = 9): number => {
      const config = createConfig({
        startEnd: [2026, 2040],
        rendite: 7,
        freibetragPerYear: { 2024: 0 },
        guenstigerPruefungAktiv: true,
        kirchensteuerAktiv,
        kirchensteuersatz,
        sparplan: [{ id: 1, start: new Date('2024-01-01'), end: new Date('2024-12-31'), einzahlung: 2000000 }],
      })
      const { savings } = runPlan(config, { yearToday: 2024 })
      return savings.reduce((sum, element) => sum + (element.simulation?.[2026]?.bezahlteSteuer ?? 0), 0)
    }

    it('passes the church tax setting to the savings phase', () => {
      expect(savingsTax(true)).toBeGreaterThan(savingsTax(false))
    })

    it('passes the church tax rate to the savings phase', () => {
      expect(savingsTax(true, 8)).toBeGreaterThan(savingsTax(false))
      expect(savingsTax(true, 9)).toBeGreaterThan(savingsTax(true, 8))
    })
  })

  describe('createPlanConfig', () => {
    it('keeps the given settings and sets the rest neutral', () => {
      const config = createPlanConfig({ startEnd: [2030, 2040], steuerlast: 10 })

      expect(config.steuerlast).toBe(10)
      expect(config.rendite).toBe(0)
      expect(config.sparplan).toEqual([])
      expect(config.withdrawal).toBeUndefined()
    })
  })
})
