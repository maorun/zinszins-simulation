import type { SimulationResult } from './simulation'
import type { DynamicSavingsRateConfig } from '@domain/dynamic-savings-rate'

export type RelationshipType =
  | 'spouse' // Ehegatte - €500,000 exemption
  | 'child' // Kind/Stiefkind - €400,000 exemption
  | 'grandchild' // Enkelkind - €200,000 exemption
  | 'parent_from_descendant' // Eltern bei Erbe von Nachkommen - €100,000 exemption
  | 'parent_other' // Eltern bei sonstigem Erbe - €20,000 exemption
  | 'sibling' // Geschwister - €20,000 exemption
  | 'other' // Sonstige - €20,000 exemption

export type ExpenseType =
  | 'car' // Autokauf
  | 'real_estate' // Immobilienkauf
  | 'education' // Bildungsausgaben
  | 'medical' // Medizinische Ausgaben
  | 'other' // Sonstige Ausgaben

export type CreditTerms = {
  interestRate: number // Annual interest rate as decimal (e.g., 0.05 for 5%)
  termYears: number // Credit term in years
  monthlyPayment?: number // Optional: calculated monthly payment
  zinsbindungYears?: number // Optional: fixed-rate period in years (Zinsbindung)
  followUpInterestRate?: number // Optional: follow-up annual interest rate as decimal after fixed-rate period
}

/**
 * Income pattern for self-employed individuals with fluctuating income
 * Allows modeling irregular income throughout the year
 */
export type IncomePattern = {
  enabled: boolean
  type: 'monthly' | 'quarterly' // Pattern frequency
  // Monthly adjustments: 12 values (one per month) as percentage multipliers
  // e.g., [1.2, 1.0, 0.8, ...] means +20%, normal, -20% for Jan, Feb, Mar
  monthlyMultipliers?: number[]
  // Quarterly adjustments: 4 values (one per quarter) as percentage multipliers
  quarterlyMultipliers?: number[]
  description?: string // User description of the pattern (e.g., "Seasonal business")
}

export type SpecialEventData = {
  // Inheritance-specific fields
  relationshipType?: RelationshipType
  grossInheritanceAmount?: number // Gross inheritance before tax

  // Expense-specific fields
  expenseType?: ExpenseType
  creditTerms?: CreditTerms

  // Care cost-specific fields
  careLevel?: 1 | 2 | 3 | 4 | 5 // German care level (Pflegegrad)
  customMonthlyCosts?: number // Custom monthly care costs
  careDurationYears?: number // Duration of care in years (0 = until end of life)
  careInflationRate?: number // Annual inflation rate for care costs

  // Business sale-specific fields
  businessSalePrice?: number // Sale price of the business
  businessBookValue?: number // Book value / acquisition costs
  sellerAge?: number // Age of seller at time of sale
  permanentlyDisabled?: boolean // Permanently disabled status
  businessSaleOtherIncome?: number // Other taxable income in sale year
  applyFifthRule?: boolean // Whether to apply Fünftelregelung

  // BU-Fall-specific fields (Berufsunfähigkeitsfall)
  buStartYear?: number // Year BU begins
  buEndYear?: number | null // Year BU ends (null = permanent/unlimited)
  monthlyBUPension?: number // Monthly BU insurance pension (€)
  monthlyIncomeReduction?: number // Monthly income lost due to BU (€)
  buBirthYear?: number // Birth year of insured person
  applyLeibrentenBesteuerung?: boolean // Apply Leibrenten taxation (§ 22 EStG)

  // General event fields
  description?: string
  taxRelevant?: boolean // Whether this event affects tax calculations
  phase?: 'sparphase' | 'entsparphase' // Which life phase this event occurs in
}

export type Sparplan = {
  id: number
  start: Date | string
  end?: Date | string | null
  einzahlung: number
  // Cost factors
  ter?: number // Total Expense Ratio (annual percentage, e.g., 0.75 for 0.75%)
  transactionCostPercent?: number // Transaction cost as percentage (e.g., 0.25 for 0.25%)
  transactionCostAbsolute?: number // Transaction cost as absolute amount (e.g., 1.5 for 1.50€)
  // Vermögenswirksame Leistungen (VL) & Arbeitnehmersparzulage (§ 13 5. VermBG)
  vlAmount?: number // Optional annual VL contribution in EUR
  vlTaxableIncome?: number // Optional taxable income (zvE) in EUR for income limit check
  vlPlanningMode?: 'individual' | 'couple' // Optional assessment mode (40,000 € single / 80,000 € couple)
  // Special events data
  eventType?: 'normal' | 'inheritance' | 'expense' | 'care_costs' | 'business_sale' | 'bu_case' // Event type classification
  specialEventData?: SpecialEventData // Additional data for special events
  // Fluctuating income pattern for self-employed
  incomePattern?: IncomePattern // Optional income pattern for irregular contributions
  // Dynamic savings rate configuration
  dynamicSavingsConfig?: DynamicSavingsRateConfig // Optional dynamic savings rate adjustments
}

export type SparplanElement =
  | {
      start: Date | string
      type: 'sparplan'
      einzahlung: number
      simulation: SimulationResult
      // Cost factors
      ter?: number
      transactionCostPercent?: number
      transactionCostAbsolute?: number
      // Special events data
      eventType?: 'normal' | 'inheritance' | 'expense' | 'care_costs' | 'business_sale' | 'bu_case'
      specialEventData?: SpecialEventData
      // Dynamic savings rate configuration
      dynamicSavingsConfig?: DynamicSavingsRateConfig
    }
  | {
      start: Date | string
      type: 'einmalzahlung'
      gewinn: number
      einzahlung: number
      simulation: SimulationResult
      // Cost factors
      ter?: number
      transactionCostPercent?: number
      transactionCostAbsolute?: number
      // Special events data
      eventType?: 'normal' | 'inheritance' | 'expense' | 'care_costs' | 'business_sale' | 'bu_case'
      specialEventData?: SpecialEventData
      // Dynamic savings rate configuration (not applicable for one-time payments)
      dynamicSavingsConfig?: DynamicSavingsRateConfig
    }
