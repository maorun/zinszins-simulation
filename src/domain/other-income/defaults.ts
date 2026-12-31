/**
 * Default configurations, display names, and factory functions for other income sources
 */

import type {
  BURenteConfig,
  ElterngeldConfig,
  IncomeAmountType,
  IncomeType,
  KapitallebensversicherungConfig,
  KindergeldConfig,
  OtherIncomeSource,
  PflegezusatzversicherungConfig,
  RealEstateConfig,
  RiesterRenteConfig,
  RisikolebensversicherungConfig,
  RuerupRenteConfig,
  SurvivorPensionConfig,
  VersorgungsbezugConfig,
} from './types'

const DEFAULT_MONTHLY_AMOUNTS: Partial<Record<IncomeType, number>> = {
  rental: 1000,
  kindergeld: 250,
  elterngeld: 1200,
  bu_rente: 1500,
  ruerup_rente: 2000, // Expected monthly pension
  riester_rente: 800, // Expected monthly pension
  versorgungsbezug: 3000, // Typical monthly Beamtenpension
  survivor_pension: 1100, // 55 % of a partner pension of 2,000 EUR
  kapitallebensversicherung: 0, // Lump sum, not monthly
}

/**
 * Get default monthly amount for income type
 */
function getDefaultMonthlyAmount(type: IncomeType): number {
  return DEFAULT_MONTHLY_AMOUNTS[type] ?? 800
}

/**
 * Get default amount type for income type
 */
function getDefaultAmountType(type: IncomeType): IncomeAmountType {
  if (type === 'kindergeld') return 'net'
  if (type === 'elterngeld') return 'net'
  return 'gross'
}

/**
 * Get default inflation rate for income type
 */
function getDefaultInflationRate(type: IncomeType): number {
  if (type === 'kindergeld') return 0
  if (type === 'elterngeld') return 0 // Elterngeld is based on previous income, not adjusted for inflation
  if (type === 'bu_rente') return 0 // BU-Rente typically has fixed amounts
  if (type === 'ruerup_rente') return 1.0 // Rürup pension increase rate (handled by config)
  if (type === 'riester_rente') return 1.0 // Riester pension increase rate (handled by config)
  if (type === 'kapitallebensversicherung') return 0 // Lump sum, no inflation adjustment
  return 2.0
}

/**
 * Default tax rates in % for income types that differ from the standard rate
 */
const DEFAULT_TAX_RATE_BY_TYPE: Partial<Record<IncomeType, number>> = {
  kindergeld: 0,
  elterngeld: 0, // Elterngeld is tax-free but subject to Progressionsvorbehalt
  bu_rente: 25.0, // Individual income tax rate (typical for disability pensions)
  ruerup_rente: 25.0, // Tax rate in pension phase (typically lower in retirement)
  riester_rente: 25.0, // Tax rate in pension phase (typically lower in retirement)
  versorgungsbezug: 25.0, // Personal tax rate on the taxable part of the Versorgungsbezug
  survivor_pension: 25.0, // Personal tax rate on the taxable part of the survivor pension
  kapitallebensversicherung: 26.375, // Abgeltungsteuer (capital gains tax)
}

/**
 * Get default tax rate for income type
 */
function getDefaultTaxRate(type: IncomeType): number {
  return DEFAULT_TAX_RATE_BY_TYPE[type] ?? 30.0
}

/**
 * Get default name for income type
 */
function getDefaultNameForType(type: IncomeType): string {
  const names: Record<IncomeType, string> = {
    rental: 'Mieteinnahmen',
    pension: 'Private Rente',
    business: 'Gewerbeeinkünfte',
    investment: 'Kapitalerträge',
    kindergeld: 'Kindergeld',
    elterngeld: 'Elterngeld',
    bu_rente: 'BU-Rente',
    ruerup_rente: 'Rürup-Rente (Basis-Rente)',
    riester_rente: 'Riester-Rente',
    versorgungsbezug: 'Beamtenpension',
    survivor_pension: 'Witwenrente',
    kapitallebensversicherung: 'Kapitallebensversicherung',
    pflegezusatzversicherung: 'Pflegezusatzversicherung',
    risikolebensversicherung: 'Risikolebensversicherung',
    kinder_bildung: 'Kinder-Bildungskosten',
    depot_auf_kind: 'Depot-auf-Kind-Strategie',
    other: 'Sonstige Einkünfte',
  }
  return names[type] || 'Einkommen'
}

/**
 * Generate a unique ID for income sources
 */
function generateId(): string {
  return `income_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`
}

/**
 * Create a default other income source
 */
export function createDefaultOtherIncomeSource(type: IncomeType = 'rental'): OtherIncomeSource {
  const currentYear = new Date().getFullYear()

  const source: OtherIncomeSource = {
    id: generateId(),
    name: getDefaultNameForType(type),
    type,
    amountType: getDefaultAmountType(type),
    monthlyAmount: getDefaultMonthlyAmount(type),
    startYear: currentYear,
    endYear: null, // Permanent by default
    inflationRate: getDefaultInflationRate(type),
    taxRate: getDefaultTaxRate(type),
    enabled: true,
    notes: '',
  }

  // Add default real estate configuration for rental income
  if (type === 'rental') {
    source.realEstateConfig = createDefaultRealEstateConfig()
  }

  // Add default Kindergeld configuration
  if (type === 'kindergeld') {
    source.kindergeldConfig = createDefaultKindergeldConfig()
  }

  // Add default BU-Rente configuration
  if (type === 'bu_rente') {
    source.buRenteConfig = createDefaultBURenteConfig()
  }

  // Add default Kapitallebensversicherung configuration
  if (type === 'kapitallebensversicherung') {
    source.kapitallebensversicherungConfig = createDefaultKapitallebensversicherungConfig()
  }

  addPensionConfig(source, type)

  return source
}

/**
 * Add the default configuration of private and civil servant pension types
 */
function addPensionConfig(source: OtherIncomeSource, type: IncomeType): void {
  if (type === 'ruerup_rente') {
    source.ruerupRenteConfig = createDefaultRuerupRenteConfig()
  }
  if (type === 'riester_rente') {
    source.riesterRenteConfig = createDefaultRiesterRenteConfig()
  }
  if (type === 'versorgungsbezug') {
    source.versorgungsbezugConfig = createDefaultVersorgungsbezugConfig()
  }
  if (type === 'survivor_pension') {
    source.survivorPensionConfig = createDefaultSurvivorPensionConfig()
  }
}

/**
 * Create default real estate configuration
 */
export function createDefaultRealEstateConfig(): RealEstateConfig {
  return {
    maintenanceCostPercent: 15.0, // 15% for maintenance and repairs
    vacancyRatePercent: 5.0, // 5% vacancy rate
    propertyAppreciationRate: 2.5, // 2.5% annual appreciation
    propertyValue: 300000, // 300k property value
    monthlyMortgagePayment: 0, // No mortgage by default
    includeAppreciation: false, // Don't include appreciation by default
  }
}

/**
 * Create default Kindergeld configuration
 */
export function createDefaultKindergeldConfig(): KindergeldConfig {
  const currentYear = new Date().getFullYear()

  return {
    numberOfChildren: 1,
    childBirthYear: currentYear, // Newborn by default
    inEducation: false, // Not yet in education (but will be considered when child reaches 18)
    childOrderNumber: 1, // First child by default
  }
}

/**
 * Create default Elterngeld configuration
 */
export function createDefaultElterngeldConfig(): ElterngeldConfig {
  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth() + 1 // JavaScript months are 0-indexed

  return {
    previousMonthlyNetIncome: 2000, // 2,000€ previous monthly net income
    childBirthYear: currentYear,
    childBirthMonth: currentMonth,
    durationMonths: 12, // 12 months Basiselterngeld
    useElterngeldPlus: false,
    partnerParticipation: false,
    partnerschaftsBonusMonths: 0,
    workingPartTime: false,
    partTimeMonthlyNetIncome: 0,
    elterngeldStartYear: currentYear,
    elterngeldStartMonth: currentMonth,
  }
}

/**
 * Create default BU-Rente configuration
 */
export function createDefaultBURenteConfig(): BURenteConfig {
  const currentYear = new Date().getFullYear()
  const defaultBirthYear = currentYear - 40 // 40 years old by default
  const disabilityStartYear = currentYear
  const ageAtDisabilityStart = disabilityStartYear - defaultBirthYear

  return {
    disabilityStartYear,
    disabilityEndYear: null, // Permanent disability by default
    birthYear: defaultBirthYear,
    disabilityDegree: 100, // 100% disability by default
    applyLeibrentenBesteuerung: true, // Apply special tax treatment by default
    ageAtDisabilityStart,
  }
}

/**
 * Create default Rürup-Rente configuration
 */
export function createDefaultRuerupRenteConfig(): RuerupRenteConfig {
  const currentYear = new Date().getFullYear()
  const defaultBirthYear = currentYear - 40 // 40 years old by default
  const pensionStartYear = currentYear + 27 // Retire at 67

  return {
    annualContribution: 10000, // €10,000 annual contribution
    civilStatus: 'single',
    pensionStartYear,
    expectedMonthlyPension: 2000, // €2,000 monthly pension
    pensionIncreaseRate: 0.01, // 1% annual increase
    contributionPhaseTaxRate: 0.42, // 42% tax rate during working years
    pensionPhaseTaxRate: 0.25, // 25% tax rate in retirement (typically lower)
    birthYear: defaultBirthYear,
  }
}

/**
 * Create default Versorgungsbezug (Beamtenpension) configuration
 */
export function createDefaultVersorgungsbezugConfig(): VersorgungsbezugConfig {
  return {
    firstPaymentYear: new Date().getFullYear(),
  }
}

/**
 * Create default survivor pension (Witwenrente) configuration
 */
export function createDefaultSurvivorPensionConfig(): SurvivorPensionConfig {
  const currentYear = new Date().getFullYear()
  return {
    partnerMonthlyPension: 2000,
    partnerPensionStartYear: currentYear,
    ownNetMonthlyIncome: 0,
    numberOfChildren: 0,
  }
}

/**
 * Create default Riester-Rente configuration
 */
export function createDefaultRiesterRenteConfig(): RiesterRenteConfig {
  const currentYear = new Date().getFullYear()
  const defaultBirthYear = currentYear - 40 // 40 years old by default
  const pensionStartYear = currentYear + 27 // Retire at 67

  return {
    annualGrossIncome: 40000, // €40,000 annual gross income
    annualContribution: 2100, // €2,100 annual contribution (max tax-deductible)
    numberOfChildren: 0, // No children by default
    childrenBirthYears: [],
    pensionStartYear,
    expectedMonthlyPension: 800, // €800 monthly pension
    pensionIncreaseRate: 0.01, // 1% annual increase
    contributionPhaseTaxRate: 0.35, // 35% tax rate during working years
    pensionPhaseTaxRate: 0.25, // 25% tax rate in retirement (typically lower)
    useWohnRiester: false, // Regular Riester by default
    birthYear: defaultBirthYear,
  }
}

/**
 * Create default Kapitallebensversicherung configuration
 */
export function createDefaultKapitallebensversicherungConfig(): KapitallebensversicherungConfig {
  const currentYear = new Date().getFullYear()
  const defaultBirthYear = currentYear - 40 // 40 years old by default
  const policyStartYear = currentYear - 10 // Policy taken out 10 years ago
  const policyMaturityYear = currentYear + 5 // Matures in 5 years (total 15 year policy)

  return {
    policyStartYear,
    policyMaturityYear,
    totalPayoutAmount: 50000, // 50,000€ payout
    totalPremiumsPaid: 40000, // 40,000€ in premiums (10,000€ gains)
    qualifiesForHalbeinkuenfte: false, // Newer policies don't qualify
    birthYear: defaultBirthYear,
    applyTaxFreePortionAfter12Years: true, // Apply tax-free treatment if eligible
  }
}

/**
 * Create default Pflegezusatzversicherung configuration
 */
export function createDefaultPflegezusatzversicherungConfig(): PflegezusatzversicherungConfig {
  const currentYear = new Date().getFullYear()
  const defaultBirthYear = currentYear - 40 // 40 years old by default
  const policyStartYear = currentYear - 5 // Policy taken out 5 years ago
  const careStartYear = currentYear + 20 // Care need expected in 20 years (at age 60)

  return {
    careStartYear,
    careEndYear: null, // Lifelong care need
    pflegegrad: 3, // Medium care level as default
    birthYear: defaultBirthYear,
    monthlyPremium: 50, // 50€ monthly premium as default
    policyStartYear,
    applyTaxBenefits: true, // Apply tax deduction benefits by default
    maxAnnualTaxDeduction: 1900, // Current limit for private care insurance premiums (as of 2024)
  }
}

/**
 * Create default Risikolebensversicherung configuration
 */
export function createDefaultRisikolebensversicherungConfig(): RisikolebensversicherungConfig {
  const currentYear = new Date().getFullYear()
  const defaultBirthYear = currentYear - 35 // 35 years old by default

  return {
    coverageAmount: 250000, // 250,000€ typical coverage
    coverageType: 'level', // Constant coverage as default
    annualDecreasePercent: 5, // For decreasing coverage (not active by default)
    birthYear: defaultBirthYear,
    gender: 'male',
    healthStatus: 'good',
    smokingStatus: 'non-smoker',
  }
}

/**
 * Get the monthly Kindergeld amount based on German law (as of 2024)
 * @param _childOrderNumber - The order of the child (1st, 2nd, 3rd, etc.)
 * @returns Monthly Kindergeld amount in EUR
 */
export function getKindergeldAmount(_childOrderNumber: number): number {
  // As of 2024, all children receive 250€/month
  // This is a simplification - historically amounts varied by child order
  return 250
}

/**
 * Get display name for income type
 */
export function getIncomeTypeDisplayName(type: IncomeType): string {
  const names: Record<IncomeType, string> = {
    rental: 'Mieteinnahmen',
    pension: 'Rente/Pension',
    business: 'Gewerbeeinkünfte',
    investment: 'Kapitalerträge',
    kindergeld: 'Kindergeld',
    elterngeld: 'Elterngeld',
    bu_rente: 'BU-Rente',
    ruerup_rente: 'Rürup-Rente',
    riester_rente: 'Riester-Rente',
    versorgungsbezug: 'Versorgungsbezug (Beamtenpension)',
    survivor_pension: 'Hinterbliebenenrente (Witwenrente)',
    kapitallebensversicherung: 'Kapitallebensversicherung',
    pflegezusatzversicherung: 'Pflegezusatzversicherung',
    risikolebensversicherung: 'Risikolebensversicherung',
    kinder_bildung: 'Kinder-Bildungskosten',
    depot_auf_kind: 'Depot-auf-Kind-Strategie',
    other: 'Sonstige Einkünfte',
  }
  return names[type] || type
}

/**
 * Get display name for amount type
 */
export function getAmountTypeDisplayName(amountType: IncomeAmountType): string {
  return amountType === 'gross' ? 'Brutto' : 'Netto'
}
