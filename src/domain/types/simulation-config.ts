import { z } from 'zod'
import type { BasiszinsConfiguration } from './basiszins'
import type { Sparplan } from './sparplan'
import type { WithdrawalConfiguration } from './withdrawal'
import type { StatutoryPensionConfig, CoupleStatutoryPensionConfig } from '@domain/statutory-pension'
import type { OtherIncomeConfiguration } from '@domain/other-income'
import type { CareCostConfiguration } from '@domain/care-cost-simulation'
import type { FinancialGoal } from '@domain/financial-goals'
import type { EmergencyFundConfig } from '@domain/emergency-fund'
import type { MultiAssetPortfolioConfig } from '@domain/multi-asset-portfolio'
import type { AssetClass } from '@domain/asset-class'
import type { TermLifeInsuranceConfig } from '@domain/term-life-insurance'
import type { CareInsuranceConfig } from '@domain/care-insurance'
import type { AlimonyConfig } from '@domain/alimony'
import type { EMRenteConfig } from '@domain/em-rente'
import type { BankAccount } from '@domain/freistellungsauftrag-optimization'

/**
 * Check for a plain object. Nested domain structures keep their TypeScript type
 * and get a shallow runtime check here. Their own modules own the deep rules.
 */
const object = <T>() => z.custom<T>((value) => typeof value === 'object' && value !== null && !Array.isArray(value))
const array = <T>() => z.custom<T[]>((value) => Array.isArray(value))
/** Object with year keys. JSON stores the keys as strings. */
const yearRecord = <T>(isValue: (value: unknown) => boolean) =>
  z.custom<Record<number, T>>(
    (value) =>
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value) &&
      Object.entries(value).every(([key, entry]) => /^-?\d+$/.test(key) && isValue(entry)),
  )

const number = z.number()
const lifeExpectancyTable = z.enum(['german_2020_22', 'german_male_2020_22', 'german_female_2020_22', 'custom'])
const gender = z.enum(['male', 'female'])

/**
 * The one description of the simulation configuration.
 * `SimulationConfig` is derived from it. Add a new setting here only.
 */
export const SimulationConfigSchema = z.object({
  rendite: number,
  steuerlast: number,
  teilfreistellungsquote: number,
  freibetragPerYear: yearRecord<number>((entry) => typeof entry === 'number'),
  basiszinsConfiguration: yearRecord<BasiszinsConfiguration[number]>(
    (entry) => typeof entry === 'object' && entry !== null,
  ).optional(),
  // Legacy single setting, migrated to the two phase-specific settings
  steuerReduzierenEndkapital: z.boolean().optional(),
  steuerReduzierenEndkapitalSparphase: z.boolean().optional(),
  steuerReduzierenEndkapitalEntspharphase: z.boolean().optional(),
  grundfreibetragAktiv: z.boolean().optional(),
  grundfreibetragBetrag: number.optional(),
  // true: use `grundfreibetragBetrag` in each year. false or missing: official value of each tax year.
  grundfreibetragManuell: z.boolean().optional(),
  personalTaxRate: number.optional(),
  guenstigerPruefungAktiv: z.boolean().optional(),
  kirchensteuerAktiv: z.boolean().optional(),
  kirchensteuersatz: number.optional(),
  assetClass: z.custom<AssetClass>((value) => typeof value === 'string').optional(),
  customTeilfreistellungsquote: number.optional(),
  freistellungsauftragAccounts: array<BankAccount>().optional(),
  returnMode: z.enum(['fixed', 'random', 'variable', 'historical', 'multiasset']),
  averageReturn: number,
  standardDeviation: number,
  randomSeed: number.optional(),
  variableReturns: yearRecord<number>((entry) => typeof entry === 'number'),
  historicalIndex: z.string().optional(),
  multiAssetConfig: object<MultiAssetPortfolioConfig>().optional(),
  withdrawalMultiAssetConfig: object<MultiAssetPortfolioConfig>().optional(),
  inflationAktivSparphase: z.boolean().optional(),
  inflationsrateSparphase: number.optional(),
  inflationAnwendungSparphase: z.enum(['sparplan', 'gesamtmenge']).optional(),
  startEnd: z.tuple([number, number]),
  sparplan: array<Sparplan>(),
  simulationAnnual: z.enum(['yearly', 'monthly']),
  endOfLife: number.optional(),
  lifeExpectancyTable: lifeExpectancyTable.optional(),
  customLifeExpectancy: number.optional(),
  planningMode: z.enum(['individual', 'couple']).optional(),
  gender: gender.optional(),
  spouse: z.object({ birthYear: number.optional(), gender }).optional(),
  birthYear: number.optional(),
  expectedLifespan: number.optional(),
  useAutomaticCalculation: z.boolean().optional(),
  withdrawal: object<WithdrawalConfiguration>().optional(),
  statutoryPensionConfig: object<StatutoryPensionConfig>().optional(),
  coupleStatutoryPensionConfig: object<CoupleStatutoryPensionConfig>().optional(),
  otherIncome: object<OtherIncomeConfiguration>().optional(),
  careCostConfiguration: object<CareCostConfiguration>().optional(),
  financialGoals: array<FinancialGoal>().optional(),
  emergencyFundConfig: object<EmergencyFundConfig>().optional(),
  termLifeInsuranceConfig: object<TermLifeInsuranceConfig>().optional(),
  careInsuranceConfig: object<CareInsuranceConfig>().optional(),
  alimonyConfig: object<AlimonyConfig>().optional(),
  emRenteConfig: object<EMRenteConfig>().optional(),
})

export type SimulationConfig = z.infer<typeof SimulationConfigSchema>

const MAX_REPAIR_PASSES = 3

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Replace the fields named by the issues with their default value.
 * An optional field without a default value is removed.
 * Adds each repaired field name to `repaired`.
 * Returns false if an issue has no field name.
 */
function repairFields(
  candidate: Record<string, unknown>,
  issues: ReadonlyArray<{ path: PropertyKey[] }>,
  defaults: Record<string, unknown>,
  repaired: Set<string>,
): boolean {
  for (const issue of issues) {
    const key = issue.path[0]
    if (typeof key !== 'string') {
      return false
    }
    repaired.add(key)
    if (!Object.hasOwn(defaults, key) || defaults[key] === undefined) {
      delete candidate[key]
    } else {
      candidate[key] = defaults[key]
    }
  }
  return true
}

/**
 * Validate loaded data with `safeParse`. Replace each field that fails
 * validation (missing or wrong type) with its value from `defaults`.
 * An optional field without a default value is removed.
 * Unknown keys stay unchanged. Returns null if the data is not an object.
 * Calls `onRepair` with the names of the replaced fields.
 * Nested domain structures (for example `sparplan` or `withdrawal`) get a shallow check only.
 */
export function parseSimulationConfig(
  raw: unknown,
  defaults: SimulationConfig,
  onRepair?: (fields: string[]) => void,
): SimulationConfig | null {
  if (!isPlainObject(raw)) {
    return null
  }
  const candidate: Record<string, unknown> = { ...raw }
  const repaired = new Set<string>()

  for (let pass = 0; pass < MAX_REPAIR_PASSES; pass++) {
    const result = SimulationConfigSchema.safeParse(candidate)
    if (result.success) {
      if (repaired.size > 0) {
        onRepair?.([...repaired])
      }
      return candidate as SimulationConfig
    }
    if (!repairFields(candidate, result.error.issues, defaults as Record<string, unknown>, repaired)) {
      return null
    }
  }
  return null
}
