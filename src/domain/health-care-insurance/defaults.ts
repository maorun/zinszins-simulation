import type {
  CoupleHealthInsuranceConfig,
  FamilyInsuranceThresholds,
  HealthCareInsuranceConfig,
} from './types'

/**
 * Create default family insurance thresholds for the given year
 */
export function createDefaultFamilyInsuranceThresholds(year = 2025): FamilyInsuranceThresholds {
  return {
    regularEmploymentLimit: 505, // €505/month for 2025
    miniJobLimit: 538, // €538/month for mini-jobs in 2025
    year,
  }
}

/**
 * Create default couple health insurance configuration
 */
export function createDefaultCoupleHealthInsuranceConfig(): CoupleHealthInsuranceConfig {
  return {
    strategy: 'optimize',
    familyInsuranceThresholds: createDefaultFamilyInsuranceThresholds(),
    person1: {
      name: 'Person 1',
      withdrawalShare: 0.5, // 50% of withdrawal
      otherIncomeAnnual: 0,
      additionalCareInsuranceForChildless: false,
      numberOfChildrenUnder25: 0,
    },
    person2: {
      name: 'Person 2',
      withdrawalShare: 0.5, // 50% of withdrawal
      otherIncomeAnnual: 0,
      additionalCareInsuranceForChildless: false,
      numberOfChildrenUnder25: 0,
    },
  }
}

/**
 * Create default health and care insurance configuration
 */
export function createDefaultHealthCareInsuranceConfig(): HealthCareInsuranceConfig {
  return {
    enabled: true, // Default: enabled for withdrawal simulations
    planningMode: 'individual', // Default: individual planning
    insuranceType: 'statutory', // Default: statutory insurance
    statutoryStatus: 'kvdr', // Default: KVdR / pflichtversichert (no contributions on capital income)
    includeEmployerContribution: true, // Default: include employer portion
    // Statutory insurance fixed rates (as per German law)
    statutoryHealthInsuranceRate: 14.6, // 14.6% total (7.3% employee + 7.3% employer)
    statutoryCareInsuranceRate: 3.05, // 3.05% total (1.525% employee + 1.525% employer)
    // Statutory insurance income limits (2024 values)
    statutoryMinimumIncomeBase: 13230, // Minimum assessment base (annual)
    statutoryMaximumIncomeBase: 62550, // Maximum assessment base (Beitragsbemessungsgrenze, annual)
    // Private insurance defaults
    privateHealthInsuranceMonthly: 450, // Default monthly private health insurance premium
    privateCareInsuranceMonthly: 60, // Default monthly private care insurance premium
    privateInsuranceInflationRate: 2.0, // Default 2% annual increase
    retirementStartYear: 2041,
    additionalCareInsuranceForChildless: false,
    additionalCareInsuranceAge: 23,
    numberOfChildrenUnder25: 0,
    // Couple configuration
    coupleConfig: createDefaultCoupleHealthInsuranceConfig(),
    // Backward compatibility and additional properties
    healthInsuranceRatePreRetirement: 14.6,
    healthInsuranceRateRetirement: 7.3,
    careInsuranceRatePreRetirement: 3.05,
    careInsuranceRateRetirement: 3.05,
    useFixedAmounts: false,
    healthInsuranceIncomeThreshold: 62550,
    careInsuranceIncomeThreshold: 62550,
  }
}

/**
 * Get fixed amounts display details
 */
function getFixedAmountsDisplayDetails(config: HealthCareInsuranceConfig) {
  return {
    displayText: 'Feste monatliche Beiträge',
    detailText: `Feste Beiträge: ${config.fixedHealthInsuranceMonthly || 0}€ KV, ${config.fixedCareInsuranceMonthly || 0}€ PV monatlich`,
  }
}

/**
 * Get statutory insurance display details
 */
function getStatutoryInsuranceDisplayDetails(config: HealthCareInsuranceConfig) {
  const employerText = config.includeEmployerContribution ? 'mit Arbeitgeberanteil' : 'nur Arbeitnehmeranteil'
  return {
    displayText: 'Prozentuale Beiträge basierend auf Einkommen',
    detailText: `Beitragssätze: ${config.statutoryHealthInsuranceRate}% KV, ${config.statutoryCareInsuranceRate}% PV (${employerText})`,
  }
}

/**
 * Get private insurance display details
 */
function getPrivateInsuranceDisplayDetails(config: HealthCareInsuranceConfig) {
  return {
    displayText: 'Private Krankenversicherung',
    detailText: `Monatliche Beiträge mit ${config.privateInsuranceInflationRate}% jährlicher Anpassung`,
  }
}

/**
 * Get display name for health and care insurance configuration
 */
export function getHealthCareInsuranceDisplayInfo(config: HealthCareInsuranceConfig): {
  insuranceType: 'statutory' | 'private'
  displayText: string
  detailText: string
  healthInsuranceType: 'fixed' | 'percentage'
  careInsuranceType: 'fixed' | 'percentage'
} {
  const healthInsuranceType = config.useFixedAmounts && config.fixedHealthInsuranceMonthly ? 'fixed' : 'percentage'
  const careInsuranceType = config.useFixedAmounts && config.fixedCareInsuranceMonthly ? 'fixed' : 'percentage'

  let details
  if (config.useFixedAmounts) {
    details = getFixedAmountsDisplayDetails(config)
  } else if (config.insuranceType === 'statutory') {
    details = getStatutoryInsuranceDisplayDetails(config)
  } else {
    details = getPrivateInsuranceDisplayDetails(config)
  }

  return {
    insuranceType: config.insuranceType,
    ...details,
    healthInsuranceType,
    careInsuranceType,
  }
}
