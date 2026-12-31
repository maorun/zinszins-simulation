/**
 * Types and interfaces for other income sources (Andere Einkünfte)
 * This includes rental income, pension, side business income, etc.
 */

import type { DepotAufKindConfig } from '../depot-auf-kind'
import type { AltersentlastungsbetragResult } from '../altersentlastungsbetrag'

/**
 * Type of income source
 */
export type IncomeType =
  | 'rental'
  | 'pension'
  | 'business'
  | 'investment'
  | 'kindergeld'
  | 'elterngeld'
  | 'bu_rente'
  | 'kapitallebensversicherung'
  | 'pflegezusatzversicherung'
  | 'risikolebensversicherung'
  | 'kinder_bildung'
  | 'depot_auf_kind'
  | 'ruerup_rente'
  | 'riester_rente'
  | 'versorgungsbezug'
  | 'survivor_pension'
  | 'other'

/**
 * Real estate-specific configuration for rental income
 */
export interface RealEstateConfig {
  /** Annual maintenance costs as percentage of rental income */
  maintenanceCostPercent: number

  /** Expected vacancy rate as percentage (0-100) */
  vacancyRatePercent: number

  /** Annual property value appreciation rate */
  propertyAppreciationRate: number

  /** Property purchase price (for appreciation calculation) */
  propertyValue: number

  /** Monthly mortgage payment (if financed) */
  monthlyMortgagePayment: number

  /** Whether to include property appreciation in calculations */
  includeAppreciation: boolean
}

/**
 * Kindergeld-specific configuration
 */
export interface KindergeldConfig {
  /** Number of children receiving Kindergeld */
  numberOfChildren: number

  /** Birth year of the child (used to calculate when Kindergeld ends) */
  childBirthYear: number

  /** Whether the child is in education/training (extends Kindergeld until age 25) */
  inEducation: boolean

  /** Child order number (1st, 2nd, 3rd, etc.) - affects the amount */
  childOrderNumber: number
}

/**
 * BU-Rente (Disability Insurance) specific configuration
 */
export interface BURenteConfig {
  /** Year when disability starts */
  disabilityStartYear: number

  /** Year when disability ends (null = permanent disability until retirement) */
  disabilityEndYear: number | null

  /** Birth year of the insured person (for age-based taxation) */
  birthYear: number

  /** Disability degree in percent (0-100%, for documentation purposes) */
  disabilityDegree: number

  /** Whether to apply special tax treatment for disability pensions (Leibrenten-Besteuerung) */
  applyLeibrentenBesteuerung: boolean

  /** Age when BU benefits started (used for Ertragsanteil calculation) */
  ageAtDisabilityStart: number
}

/**
 * Kapitallebensversicherung (Capital Life Insurance) specific configuration
 */
export interface KapitallebensversicherungConfig {
  /** Year when policy was taken out */
  policyStartYear: number

  /** Year when policy matures and payout occurs */
  policyMaturityYear: number

  /** Total lump sum payout amount in EUR */
  totalPayoutAmount: number

  /** Total premiums paid over the policy lifetime in EUR */
  totalPremiumsPaid: number

  /** Whether policy qualifies for Halbeinkünfteverfahren (50% tax exemption) */
  qualifiesForHalbeinkuenfte: boolean

  /** Birth year of insured person (for age-based tax calculation) */
  birthYear: number

  /** Whether to apply tax-free portion for policies held 12+ years */
  applyTaxFreePortionAfter12Years: boolean
}

/**
 * Pflegezusatzversicherung (Long-term Care Insurance) specific configuration
 */
export interface PflegezusatzversicherungConfig {
  /** Year when care need starts (when benefits begin) */
  careStartYear: number

  /** Year when care need ends (null = lifelong care need) */
  careEndYear: number | null

  /** Pflegegrad (care level) from 1 to 5 according to German law */
  pflegegrad: 1 | 2 | 3 | 4 | 5

  /** Birth year of insured person (for age-based calculations) */
  birthYear: number

  /** Monthly premium paid for the insurance in EUR */
  monthlyPremium: number

  /** Year when policy was taken out */
  policyStartYear: number

  /** Whether tax benefits apply (Basisabsicherung nach § 10 Abs. 1 Nr. 3 EStG) */
  applyTaxBenefits: boolean

  /** Maximum annual tax-deductible amount for care insurance premiums */
  maxAnnualTaxDeduction: number
}

/**
 * Risikolebensversicherung (Term Life Insurance) specific configuration
 */
export interface RisikolebensversicherungConfig {
  /** Coverage amount in EUR */
  coverageAmount: number

  /** Coverage type: level (constant) or decreasing */
  coverageType: 'level' | 'decreasing'

  /** For decreasing coverage: annual reduction rate in percent */
  annualDecreasePercent: number

  /** Birth year of insured person */
  birthYear: number

  /** Gender of insured person (affects mortality rates) */
  gender: 'male' | 'female'

  /** Health status of insured person */
  healthStatus: 'excellent' | 'good' | 'average' | 'fair' | 'poor'

  /** Smoking status of insured person */
  smokingStatus: 'non-smoker' | 'smoker' | 'former-smoker'
}

/**
 * Kinder-Bildung (Children's Education) specific configuration
 * This represents education costs as negative income (expenses)
 */
export interface KinderBildungConfig {
  /** Child's name for identification */
  childName: string

  /** Birth year of the child */
  birthYear: number

  /** Education path type */
  educationPath: 'regelweg' | 'ausbildung' | 'individuell'

  /** Individual education phase configurations */
  phases: Array<{
    /** Education phase type */
    phase: 'kita' | 'grundschule' | 'weiterfuehrend' | 'ausbildung' | 'studium' | 'sonstiges'
    /** Monthly costs in EUR */
    monthlyCost: number
    /** Starting year for this phase */
    startYear: number
    /** Ending year for this phase (inclusive) */
    endYear: number
    /** Annual inflation rate for costs (default: 2%) */
    inflationRate: number
    /** Whether costs are tax-deductible */
    taxDeductible: boolean
    /** Maximum annual tax deduction amount in EUR */
    maxAnnualTaxDeduction: number
  }>

  /** BAföG configuration (only applicable for university studies) */
  bafoegConfig?: {
    /** Whether BAföG is enabled for this child */
    enabled: boolean
    /** Monthly BAföG amount in EUR */
    monthlyAmount: number
    /** Starting year for BAföG */
    startYear: number
    /** Ending year for BAföG */
    endYear: number
    /** Whether living with parents (affects BAföG amount) */
    livingWithParents: boolean
    /** Parental income in EUR (affects eligibility and amount) */
    parentalIncome: number
    /** Number of siblings in education (affects BAföG calculation) */
    siblingsInEducation: number
    /** Whether student has own income */
    hasOwnIncome: boolean
    /** Student's own annual income in EUR */
    ownIncome: number
    /** BAföG eligibility status */
    eligibility: 'eligible' | 'partial' | 'ineligible'
    /** Percentage of BAföG that must be repaid (50% as grant, 50% as loan) */
    repaymentRate: number
  }

  /** Whether to account for Kindergeld (this is already handled separately) */
  includeKindergeld: boolean

  /** Notes or special considerations */
  notes?: string
}

/**
 * Elterngeld (Parental Allowance) specific configuration
 * Implements German Elterngeld calculations according to BEEG (Bundeselterngeld- und Elternzeitgesetz)
 */
export interface ElterngeldConfig {
  /** Previous monthly net income before parental leave (used for Elterngeld calculation) */
  previousMonthlyNetIncome: number

  /** Birth year of the child (for documentation and Kindergeld coordination) */
  childBirthYear: number

  /** Birth month of the child (1-12, determines when Elterngeld starts) */
  childBirthMonth: number

  /** Number of months of Elterngeld to receive (max 12 for Basiselterngeld, max 24 for ElterngeldPlus) */
  durationMonths: number

  /** Whether using ElterngeldPlus (50% amount but double duration) */
  useElterngeldPlus: boolean

  /** Whether partner also takes Elterngeld (enables Partnerschaftsbonus) */
  partnerParticipation: boolean

  /** Additional months from Partnerschaftsbonus (0, 2, or 4 months) */
  partnerschaftsBonusMonths: number

  /** Whether this person is working part-time during Elterngeld (affects ElterngeldPlus calculation) */
  workingPartTime: boolean

  /** If working part-time: monthly net income during Elterngeld period */
  partTimeMonthlyNetIncome: number

  /** Year when Elterngeld starts */
  elterngeldStartYear: number

  /** Month when Elterngeld starts (1-12) */
  elterngeldStartMonth: number
}

/**
 * Rürup-Rente (Basis-Rente) specific configuration
 * German tax-advantaged pension product for self-employed and high earners
 */
export interface RuerupRenteConfig {
  /** Annual contribution amount in EUR during accumulation phase */
  annualContribution: number

  /** Civil status affecting contribution limits (single/married) */
  civilStatus: 'single' | 'married'

  /** Year when pension payments start */
  pensionStartYear: number

  /** Expected monthly pension payment in EUR */
  expectedMonthlyPension: number

  /** Annual pension increase rate (e.g., 0.01 for 1% annual increase) */
  pensionIncreaseRate: number

  /** Personal tax rate during contribution phase (for tax savings calculation) */
  contributionPhaseTaxRate: number

  /** Expected tax rate during pension phase (typically lower in retirement) */
  pensionPhaseTaxRate: number

  /** Birth year of the insured person (for age-based taxation) */
  birthYear: number
}

/**
 * Riester-Rente specific configuration
 * German subsidized pension product with government allowances and tax deductions
 */
export interface RiesterRenteConfig {
  /** Annual gross income in EUR (for Mindesteigenbeitrag calculation) */
  annualGrossIncome: number

  /** Actual annual contribution amount in EUR */
  annualContribution: number

  /** Number of children eligible for child allowance */
  numberOfChildren: number

  /** Year of birth for each child (for age-based allowance calculation) */
  childrenBirthYears: number[]

  /** Year when pension payments start */
  pensionStartYear: number

  /** Expected monthly pension payment in EUR */
  expectedMonthlyPension: number

  /** Annual pension increase rate (e.g., 0.01 for 1% annual increase) */
  pensionIncreaseRate: number

  /** Personal tax rate during contribution phase (for Günstigerprüfung) */
  contributionPhaseTaxRate: number

  /** Expected tax rate during pension phase (typically lower in retirement) */
  pensionPhaseTaxRate: number

  /** Whether Wohn-Riester is used (home ownership option) */
  useWohnRiester: boolean

  /** Birth year of the insured person */
  birthYear: number
}

/**
 * Versorgungsbezug (Beamtenpension, § 19 Abs. 2 EStG) specific configuration
 */
export interface VersorgungsbezugConfig {
  /** Year of the first payment; fixes the Versorgungsfreibetrag and the Zuschlag for all later years */
  firstPaymentYear: number

  /**
   * Monthly pension of the first full month in EUR (basis for the Versorgungsfreibetrag).
   * If empty, the monthly amount of the income source is used.
   */
  firstYearMonthlyAmount?: number
}

/**
 * Survivor pension (Witwenrente, § 46 SGB VI) specific configuration.
 * The start year of the income source is the first year of the survivor pension.
 */
export interface SurvivorPensionConfig {
  /** Gross monthly statutory pension of the deceased partner in EUR (value in the start year) */
  partnerMonthlyPension: number

  /** Year of the first pension payment of the partner; fixes the Besteuerungsanteil of the Folgerente (§ 22 EStG) */
  partnerPensionStartYear: number

  /** Own net monthly income of the survivor in EUR (value in the start year); basis of the income offset (§ 97 SGB VI) */
  ownNetMonthlyIncome: number

  /** Number of children with a claim to the Kinderzuschlag of the Freibetrag (§ 97 Abs. 2 SGB VI) */
  numberOfChildren: number
}

/**
 * Whether the income amount is gross or net
 */
export type IncomeAmountType = 'gross' | 'net'

/**
 * Configuration for a single other income source
 */
export interface OtherIncomeSource {
  /** Unique identifier for this income source */
  id: string

  /** Display name for this income source */
  name: string

  /** Type of income */
  type: IncomeType

  /** Whether the amount is gross or net */
  amountType: IncomeAmountType

  /** Monthly amount in EUR */
  monthlyAmount: number

  /** Starting year for this income */
  startYear: number

  /** Optional ending year for this income (null = permanent) */
  endYear: number | null

  /** Annual increase rate for inflation adjustment (default: 2% inflation) */
  inflationRate: number

  /** Tax rate applied to this income (for gross amounts) */
  taxRate: number

  /** Whether this income is enabled in calculations */
  enabled: boolean

  /** Optional notes/description */
  notes?: string

  /** Real estate-specific configuration (only for rental income) */
  realEstateConfig?: RealEstateConfig

  /** Kindergeld-specific configuration (only for kindergeld income) */
  kindergeldConfig?: KindergeldConfig

  /** BU-Rente-specific configuration (only for bu_rente income) */
  buRenteConfig?: BURenteConfig

  /** Kapitallebensversicherung-specific configuration (only for kapitallebensversicherung income) */
  kapitallebensversicherungConfig?: KapitallebensversicherungConfig

  /** Pflegezusatzversicherung-specific configuration (only for pflegezusatzversicherung income) */
  pflegezusatzversicherungConfig?: PflegezusatzversicherungConfig

  /** Risikolebensversicherung-specific configuration (only for risikolebensversicherung income) */
  risikolebensversicherungConfig?: RisikolebensversicherungConfig

  /** Kinder-Bildung-specific configuration (only for kinder_bildung type) */
  kinderBildungConfig?: KinderBildungConfig

  /** Depot-auf-Kind-specific configuration (only for depot_auf_kind type) */
  depotAufKindConfig?: DepotAufKindConfig

  /** Elterngeld-specific configuration (only for elterngeld type) */
  elterngeldConfig?: ElterngeldConfig

  /** Rürup-Rente-specific configuration (only for ruerup_rente type) */
  ruerupRenteConfig?: RuerupRenteConfig

  /** Riester-Rente-specific configuration (only for riester_rente type) */
  riesterRenteConfig?: RiesterRenteConfig

  /** Versorgungsbezug-specific configuration (only for versorgungsbezug type) */
  versorgungsbezugConfig?: VersorgungsbezugConfig

  /** Survivor-pension-specific configuration (only for survivor_pension type) */
  survivorPensionConfig?: SurvivorPensionConfig
}

/**
 * Result of other income calculation for a specific year
 */
export interface OtherIncomeYearResult {
  /** Income source configuration */
  source: OtherIncomeSource

  /** Total annual amount (before taxes if gross) */
  grossAnnualAmount: number

  /** Monthly amount (before taxes if gross) */
  grossMonthlyAmount: number

  /** Tax amount (only for gross income) */
  taxAmount: number

  /** Net annual amount after taxes */
  netAnnualAmount: number

  /** Net monthly amount after taxes */
  netMonthlyAmount: number

  /** Inflation adjustment factor applied this year */
  inflationFactor: number

  /** Real estate-specific calculations (only for rental income) */
  realEstateDetails?: {
    /** Annual maintenance costs */
    maintenanceCosts: number
    /** Lost income due to vacancy */
    vacancyLoss: number
    /** Property value this year (with appreciation) */
    propertyValue: number
    /** Property appreciation this year */
    annualAppreciation: number
    /** Net rental income after all real estate costs */
    netRentalIncome: number
  }

  /** Kindergeld-specific calculations (only for kindergeld income) */
  kindergeldDetails?: {
    /** Child's age this year */
    childAge: number
    /** Whether Kindergeld is still being paid */
    isActive: boolean
    /** Reason if Kindergeld ended */
    endReason?: string
  }

  /** BU-Rente-specific calculations (only for bu_rente income) */
  buRenteDetails?: {
    /** Person's age this year */
    age: number
    /** Whether BU benefits are active */
    isActive: boolean
    /** Tax-free portion (Ertragsanteil) percentage */
    ertragsanteilPercent: number
    /** Taxable amount based on Leibrenten-Besteuerung */
    taxableAmount: number
    /** Reason if BU benefits ended */
    endReason?: string
  }

  /** Kapitallebensversicherung-specific calculations (only for kapitallebensversicherung income) */
  kapitallebensversicherungDetails?: {
    /** Person's age at payout */
    ageAtPayout: number
    /** Whether payout occurred this year */
    isPayoutYear: boolean
    /** Investment gains (payout - premiums) */
    investmentGains: number
    /** Taxable portion of the gains */
    taxableGains: number
    /** Tax exemption percentage applied */
    taxExemptionPercent: number
    /** Reason if conditions not met */
    notes?: string
  }

  /** Pflegezusatzversicherung-specific calculations (only for pflegezusatzversicherung income) */
  pflegezusatzversicherungDetails?: {
    /** Person's age this year */
    age: number
    /** Whether care benefits are active this year */
    isActive: boolean
    /** Care level (Pflegegrad) 1-5 */
    pflegegrad: 1 | 2 | 3 | 4 | 5
    /** Monthly benefit amount from insurance */
    monthlyBenefit: number
    /** Annual premiums paid (negative value as cost) */
    annualPremiumsCost: number
    /** Tax deduction benefit from premiums */
    taxDeductionBenefit: number
    /** Net benefit (benefits - premiums + tax deduction) */
    netBenefit: number
    /** Reason if benefits not active */
    endReason?: string
  }

  /** Risikolebensversicherung-specific calculations (only for risikolebensversicherung income) */
  risikolebensversicherungDetails?: {
    /** Person's age this year */
    age: number
    /** Current coverage amount (may decrease over time) */
    coverageAmount: number
    /** Annual premium paid (negative value as cost) */
    annualPremium: number
    /** Cumulative premiums paid so far */
    totalPremiumsPaid: number
    /** Death benefit amount (tax-free) */
    deathBenefitAmount: number
    /** Whether policy is active */
    isActive: boolean
  }

  /** Kinder-Bildung-specific calculations (only for kinder_bildung type) */
  kinderBildungDetails?: {
    /** Child's age this year */
    childAge: number
    /** Active education phases this year */
    activePhases: string[]
    /** Total monthly education costs before BAföG */
    totalMonthlyCost: number
    /** BAföG support received this year (if applicable) */
    bafoegSupport: number
    /** Net annual education costs (costs - BAföG) */
    netAnnualCost: number
    /** Tax deduction amount for the year */
    taxDeduction: number
  }

  /** Elterngeld-specific calculations (only for elterngeld type) */
  elterngeldDetails?: {
    /** Child's age this year (in months) */
    childAgeMonths: number
    /** Whether Elterngeld is active this year */
    isActive: boolean
    /** Monthly Elterngeld amount (before ElterngeldPlus reduction if applicable) */
    baseMonthlyAmount: number
    /** Actual monthly Elterngeld amount (after ElterngeldPlus reduction) */
    actualMonthlyAmount: number
    /** Replacement rate percentage (65-67% of previous net income) */
    replacementRatePercent: number
    /** Whether using ElterngeldPlus this year */
    usingElterngeldPlus: boolean
    /** Whether receiving Partnerschaftsbonus this year */
    receivingPartnerschaftsbonus: boolean
    /** Number of months of Elterngeld received this year */
    monthsReceivedThisYear: number
    /** Reason if Elterngeld not active or ended */
    endReason?: string
  }

  /** Rürup-Rente-specific calculations (only for ruerup_rente type) */
  ruerupRenteDetails?: {
    /** Person's age this year */
    age: number
    /** Whether in contribution phase (before pension starts) */
    isContributionPhase: boolean
    /** Whether in pension phase (pension payments active) */
    isPensionPhase: boolean
    /** Annual contribution amount (only in contribution phase) */
    annualContribution: number
    /** Tax deduction from contributions (only in contribution phase) */
    taxDeduction: number
    /** Tax savings from deduction (only in contribution phase) */
    taxSavings: number
    /** Percentage of contribution that is tax-deductible */
    deductiblePercentage: number
    /** Monthly pension payment this year (only in pension phase) */
    monthlyPension: number
    /** Percentage of pension that is taxable */
    taxablePercentage: number
    /** Taxable portion of annual pension */
    taxableAmount: number
    /** Income tax on pension */
    incomeTax: number
    /** Net annual pension after taxes */
    netAnnualPension: number
  }

  /** Riester-Rente-specific calculations (only for riester_rente type) */
  riesterRenteDetails?: {
    /** Person's age this year */
    age: number
    /** Whether in contribution phase (before pension starts) */
    isContributionPhase: boolean
    /** Whether in pension phase (pension payments active) */
    isPensionPhase: boolean
    /** Annual contribution amount (only in contribution phase) */
    annualContribution: number
    /** Total allowances (Grundzulage + Kinderzulagen) */
    allowances: number
    /** Minimum required contribution (Mindesteigenbeitrag) */
    minimumContribution: number
    /** Whether minimum contribution requirement is met */
    meetsMinimumContribution: boolean
    /** Tax deduction amount (if Günstigerprüfung chooses tax deduction) */
    taxDeductionAmount: number
    /** Tax savings from deduction */
    taxSavingsFromDeduction: number
    /** Total benefit (allowances OR tax savings, whichever is higher) */
    totalBenefit: number
    /** Which method was chosen: 'allowances' or 'tax-deduction' */
    benefitMethod: 'allowances' | 'tax-deduction'
    /** Child allowance details */
    childAllowanceDetails: Array<{
      birthYear: number
      age: number
      allowance: number
    }>
    /** Monthly pension payment this year (only in pension phase) */
    monthlyPension: number
    /** Percentage of pension that is taxable (always 100% for Riester) */
    taxablePercentage: number
    /** Taxable portion of annual pension */
    taxableAmount: number
    /** Income tax on pension */
    incomeTax: number
    /** Net annual pension after taxes */
    netAnnualPension: number
  }

  /** Versorgungsbezug-specific calculations (only for versorgungsbezug type) */
  versorgungsbezugDetails?: {
    /** Year of the first payment (fixes the table row of § 19 Abs. 2 EStG) */
    firstPaymentYear: number
    /** Whether payments run in this year */
    isPaymentActive: boolean
    /** Percentage of the table of § 19 Abs. 2 EStG */
    percentage: number
    /** Maximum Versorgungsfreibetrag in EUR */
    maxAmount: number
    /** Versorgungsfreibetrag in EUR (fixed after the first payment year) */
    freibetrag: number
    /** Zuschlag zum Versorgungsfreibetrag in EUR (fixed after the first payment year) */
    zuschlag: number
    /** Werbungskosten-Pauschbetrag deducted in EUR */
    werbungskostenPauschbetrag: number
    /** Taxable part of the Versorgungsbezug in EUR */
    taxableAmount: number
  }

  /** Survivor-pension-specific calculations (only for survivor_pension type) */
  survivorPensionDetails?: {
    /** Gross monthly pension of the partner in EUR (inflation-adjusted for this year) */
    partnerMonthlyPension: number
    /** 55 % of the partner pension before the income offset (monthly, EUR) */
    grossBeforeOffsetMonthly: number
    /** Own net monthly income in EUR (inflation-adjusted for this year) */
    ownNetMonthlyIncome: number
    /** Freibetrag of § 97 SGB VI in this year (monthly, EUR) */
    freibetragMonthly: number
    /** Reduction by the income offset (monthly, EUR) */
    offsetMonthly: number
    /** Survivor pension after the income offset (monthly, EUR) */
    survivorPensionMonthly: number
    /** Besteuerungsanteil of the first pension of the partner in % (Folgerente, § 22 EStG) */
    besteuerungsanteil: number
    /** Fixed Rentenfreibetrag in EUR per year */
    rentenfreibetrag: number
    /** Taxable part of the survivor pension in EUR */
    taxableAmount: number
  }
}

/**
 * Complete other income calculation result across years for all sources
 */
export interface OtherIncomeResult {
  [year: number]: {
    /** Results for each income source */
    sources: OtherIncomeYearResult[]
    /** Total net annual income from all sources */
    totalNetAnnualAmount: number
    /** Total tax amount from all sources */
    totalTaxAmount: number
    /** Applied Altersentlastungsbetrag (§ 24a EStG) in EUR, if birthYear is configured */
    altersentlastungsbetrag?: number
    /** Detailed Altersentlastungsbetrag calculation result */
    altersentlastungsbetragDetails?: AltersentlastungsbetragResult
  }
}

/**
 * Configuration for all other income sources
 */
export interface OtherIncomeConfiguration {
  /** Whether other income sources are enabled */
  enabled: boolean

  /** List of configured income sources */
  sources: OtherIncomeSource[]

  /** Optional birth year of the taxpayer (used for Altersentlastungsbetrag § 24a EStG) */
  birthYear?: number
}
