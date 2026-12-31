import type {
  CoupleHealthCareInsuranceResult,
  CoupleHealthInsuranceConfig,
  CoupleHealthInsurancePersonResult,
  CoupleHealthInsuranceStrategy,
  CoupleHealthInsuranceYearResult,
  FamilyInsuranceThresholds,
  HealthCareInsuranceConfig,
  HealthCareInsuranceYearResult,
} from './types'
import { calculateHealthCareInsuranceForYear } from './individual'

interface PersonHealthInsuranceParams {
  config: HealthCareInsuranceConfig
  year: number
  allocatedIncome: number
  otherIncome: number
  currentAge: number
  additionalCareInsuranceForChildless: boolean
  capitalIncome?: number
  numberOfChildrenUnder25?: number
  childrenBirthYears?: number[]
}

/**
 * Calculate health insurance for one person in a couple scenario
 */
function calculatePersonHealthInsurance(params: PersonHealthInsuranceParams): HealthCareInsuranceYearResult {
  // Create individual config for this person
  const personConfig: HealthCareInsuranceConfig = {
    ...params.config,
    additionalCareInsuranceForChildless: params.additionalCareInsuranceForChildless,
    numberOfChildrenUnder25: params.numberOfChildrenUnder25 ?? 0,
    childrenBirthYears: params.childrenBirthYears,
  }

  const totalIncome = params.allocatedIncome + params.otherIncome
  return calculateHealthCareInsuranceForYear(
    personConfig,
    params.year,
    totalIncome,
    0,
    params.currentAge,
    params.capitalIncome ?? 0,
  )
}

/**
 * Check if a person qualifies for family insurance based on their income
 */
function qualifiesForFamilyInsurance(monthlyIncome: number, thresholds: FamilyInsuranceThresholds): boolean {
  // Use regular employment limit as default, mini-job limit would need specific employment type
  return monthlyIncome <= thresholds.regularEmploymentLimit
}

type CreatePersonResultParams = {
  personId: 1 | 2
  name: string
  healthInsuranceResult: HealthCareInsuranceYearResult
  allocatedIncome: number
  otherIncome: number
  totalIncome: number
  coveredByFamilyInsurance: boolean
  qualifiesForFamilyInsurance: boolean
}

function createPersonResult(params: CreatePersonResultParams): CoupleHealthInsurancePersonResult {
  return {
    personId: params.personId,
    name: params.name,
    healthInsuranceResult: params.healthInsuranceResult,
    allocatedIncome: params.allocatedIncome,
    otherIncome: params.otherIncome,
    totalIncome: params.totalIncome,
    coveredByFamilyInsurance: params.coveredByFamilyInsurance,
    qualifiesForFamilyInsurance: params.qualifiesForFamilyInsurance,
  }
}

function createZeroInsuranceResult(baseResult: HealthCareInsuranceYearResult): HealthCareInsuranceYearResult {
  return {
    ...baseResult,
    totalAnnual: 0,
    totalMonthly: 0,
    healthInsuranceAnnual: 0,
    careInsuranceAnnual: 0,
    healthInsuranceMonthly: 0,
    careInsuranceMonthly: 0,
  }
}

type FamilyInsuranceScenario = {
  primaryPerson: 1 | 2
  familyInsuredPerson: 1 | 2
  totalCost: number
  viable: boolean
}

function calculateFamilyScenarios(
  person1QualifiesForFamily: boolean,
  person2QualifiesForFamily: boolean,
  person1IndividualCost: number,
  person2IndividualCost: number,
): FamilyInsuranceScenario[] {
  const scenarios: FamilyInsuranceScenario[] = []

  if (person2QualifiesForFamily) {
    scenarios.push({
      primaryPerson: 1,
      familyInsuredPerson: 2,
      totalCost: person1IndividualCost,
      viable: true,
    })
  }

  if (person1QualifiesForFamily) {
    scenarios.push({
      primaryPerson: 2,
      familyInsuredPerson: 1,
      totalCost: person2IndividualCost,
      viable: true,
    })
  }

  return scenarios
}

function getBestFamilyOption(scenarios: FamilyInsuranceScenario[]): FamilyInsuranceScenario {
  if (scenarios.length === 0) {
    return {
      primaryPerson: 1,
      familyInsuredPerson: 2,
      totalCost: Number.MAX_VALUE,
      viable: false,
    }
  }

  return scenarios.reduce((best, current) => (current.totalCost < best.totalCost ? current : best))
}

type PersonData = {
  config: CoupleHealthInsuranceConfig['person1']
  income: number
  qualifiesForFamily: boolean
  individualResult: HealthCareInsuranceYearResult
  totalWithdrawal: number
}

type ApplyStrategyParams = {
  strategy: CoupleHealthInsuranceStrategy
  person1Data: PersonData
  person2Data: PersonData
  bestFamilyOption: FamilyInsuranceScenario
  individualTotalAnnual: number
}

function applyIndividualStrategy(params: ApplyStrategyParams) {
  const { person1Data, person2Data, individualTotalAnnual } = params

  return {
    strategyUsed: 'individual' as const,
    person1: createPersonResult({
      personId: 1,
      name: person1Data.config.name || 'Person 1',
      healthInsuranceResult: person1Data.individualResult,
      allocatedIncome: person1Data.totalWithdrawal * person1Data.config.withdrawalShare,
      otherIncome: person1Data.config.otherIncomeAnnual,
      totalIncome: person1Data.income,
      coveredByFamilyInsurance: false,
      qualifiesForFamilyInsurance: person1Data.qualifiesForFamily,
    }),
    person2: createPersonResult({
      personId: 2,
      name: person2Data.config.name || 'Person 2',
      healthInsuranceResult: person2Data.individualResult,
      allocatedIncome: person2Data.totalWithdrawal * person2Data.config.withdrawalShare,
      otherIncome: person2Data.config.otherIncomeAnnual,
      totalIncome: person2Data.income,
      coveredByFamilyInsurance: false,
      qualifiesForFamilyInsurance: person2Data.qualifiesForFamily,
    }),
    totalAnnual: individualTotalAnnual,
  }
}

/**
 * Create family strategy result with primary and covered person
 */
function createFamilyResult(person1Data: PersonData, person2Data: PersonData, primaryPerson: 1 | 2, totalCost: number) {
  const isPerson1Primary = primaryPerson === 1

  return {
    strategyUsed: 'family' as const,
    person1: createPersonResult({
      personId: 1,
      name: person1Data.config.name || 'Person 1',
      healthInsuranceResult: isPerson1Primary
        ? person1Data.individualResult
        : createZeroInsuranceResult(person1Data.individualResult),
      allocatedIncome: person1Data.totalWithdrawal * person1Data.config.withdrawalShare,
      otherIncome: person1Data.config.otherIncomeAnnual,
      totalIncome: person1Data.income,
      coveredByFamilyInsurance: !isPerson1Primary,
      qualifiesForFamilyInsurance: person1Data.qualifiesForFamily,
    }),
    person2: createPersonResult({
      personId: 2,
      name: person2Data.config.name || 'Person 2',
      healthInsuranceResult: isPerson1Primary
        ? createZeroInsuranceResult(person2Data.individualResult)
        : person2Data.individualResult,
      allocatedIncome: person2Data.totalWithdrawal * person2Data.config.withdrawalShare,
      otherIncome: person2Data.config.otherIncomeAnnual,
      totalIncome: person2Data.income,
      coveredByFamilyInsurance: isPerson1Primary,
      qualifiesForFamilyInsurance: person2Data.qualifiesForFamily,
    }),
    totalAnnual: totalCost,
  }
}

function applyFamilyStrategy(params: ApplyStrategyParams) {
  const { person1Data, person2Data, bestFamilyOption } = params
  return createFamilyResult(person1Data, person2Data, bestFamilyOption.primaryPerson, bestFamilyOption.totalCost)
}

function calculatePersonIncome(totalWithdrawal: number, withdrawalShare: number, otherIncomeAnnual: number): number {
  return totalWithdrawal * withdrawalShare + otherIncomeAnnual
}

function calculatePersonAge(birthYear: number | undefined, year: number): number {
  return birthYear ? year - birthYear : 30
}

function createPersonData(
  personConfig: CoupleHealthInsuranceConfig['person1'],
  totalWithdrawal: number,
  income: number,
  qualifiesForFamily: boolean,
  individualResult: HealthCareInsuranceYearResult,
): PersonData {
  return {
    config: personConfig,
    income,
    qualifiesForFamily,
    individualResult,
    totalWithdrawal,
  }
}

/**
 * Determine best strategy and apply it
 */
function applyBestStrategy(params: ApplyStrategyParams) {
  const { strategy, bestFamilyOption, individualTotalAnnual } = params

  if (strategy === 'individual') {
    return applyIndividualStrategy(params)
  }

  if (strategy === 'family' && bestFamilyOption.viable) {
    return applyFamilyStrategy(params)
  }

  // Auto-optimize strategy
  const bestStrategy =
    bestFamilyOption.viable && bestFamilyOption.totalCost < individualTotalAnnual ? 'family' : 'individual'

  return bestStrategy === 'family'
    ? applyFamilyStrategy({ ...params, strategy: 'family' })
    : applyIndividualStrategy({ ...params, strategy: 'individual' })
}

function calculateCoupleIncomes(totalWithdrawal: number, coupleConfig: CoupleHealthInsuranceConfig) {
  const person1Income = calculatePersonIncome(
    totalWithdrawal,
    coupleConfig.person1.withdrawalShare,
    coupleConfig.person1.otherIncomeAnnual,
  )
  const person2Income = calculatePersonIncome(
    totalWithdrawal,
    coupleConfig.person2.withdrawalShare,
    coupleConfig.person2.otherIncomeAnnual,
  )
  return { person1Income, person2Income }
}

function calculateFamilyQualifications(
  person1Income: number,
  person2Income: number,
  familyInsuranceThresholds: FamilyInsuranceThresholds,
) {
  return {
    person1QualifiesForFamily: qualifiesForFamilyInsurance(person1Income / 12, familyInsuranceThresholds),
    person2QualifiesForFamily: qualifiesForFamilyInsurance(person2Income / 12, familyInsuranceThresholds),
  }
}

function calculateIndividualResults(
  config: HealthCareInsuranceConfig,
  year: number,
  totalWithdrawal: number,
  coupleConfig: CoupleHealthInsuranceConfig,
  person1Age: number,
  person2Age: number,
  capitalIncome = 0,
) {
  const person1IndividualResult = calculatePersonHealthInsurance({
    config,
    year,
    allocatedIncome: totalWithdrawal * coupleConfig.person1.withdrawalShare,
    otherIncome: coupleConfig.person1.otherIncomeAnnual,
    currentAge: person1Age,
    additionalCareInsuranceForChildless: coupleConfig.person1.additionalCareInsuranceForChildless,
    capitalIncome: capitalIncome * coupleConfig.person1.withdrawalShare,
    numberOfChildrenUnder25: coupleConfig.person1.numberOfChildrenUnder25 ?? 0,
    childrenBirthYears: coupleConfig.person1.childrenBirthYears,
  })

  const person2IndividualResult = calculatePersonHealthInsurance({
    config,
    year,
    allocatedIncome: totalWithdrawal * coupleConfig.person2.withdrawalShare,
    otherIncome: coupleConfig.person2.otherIncomeAnnual,
    currentAge: person2Age,
    additionalCareInsuranceForChildless: coupleConfig.person2.additionalCareInsuranceForChildless,
    capitalIncome: capitalIncome * coupleConfig.person2.withdrawalShare,
    numberOfChildrenUnder25: coupleConfig.person2.numberOfChildrenUnder25 ?? 0,
    childrenBirthYears: coupleConfig.person2.childrenBirthYears,
  })

  return { person1IndividualResult, person2IndividualResult }
}

function buildStrategyComparison(
  individualTotalAnnual: number,
  bestFamilyOption: ReturnType<typeof getBestFamilyOption>,
  result: ReturnType<typeof applyBestStrategy>,
) {
  return {
    individual: {
      totalAnnual: individualTotalAnnual,
      totalMonthly: individualTotalAnnual / 12,
    },
    family: {
      totalAnnual: bestFamilyOption.totalCost,
      totalMonthly: bestFamilyOption.totalCost / 12,
      primaryInsuredPerson: bestFamilyOption.primaryPerson,
    },
    optimized: {
      totalAnnual: result.totalAnnual,
      totalMonthly: result.totalAnnual / 12,
      recommendedStrategy: result.strategyUsed,
      savings: Math.max(0, individualTotalAnnual - result.totalAnnual),
    },
  }
}

function buildFamilyInsuranceDetails(
  coupleConfig: CoupleHealthInsuranceConfig,
  person1QualifiesForFamily: boolean,
  person2QualifiesForFamily: boolean,
  familyScenarios: ReturnType<typeof calculateFamilyScenarios>,
) {
  return {
    threshold: coupleConfig.familyInsuranceThresholds.regularEmploymentLimit,
    person1QualifiesForFamily,
    person2QualifiesForFamily,
    possibleFamilyInsuranceArrangements: familyScenarios,
  }
}

function prepareStrategyData(
  coupleConfig: CoupleHealthInsuranceConfig,
  totalWithdrawal: number,
  person1Income: number,
  person2Income: number,
  person1QualifiesForFamily: boolean,
  person2QualifiesForFamily: boolean,
  person1IndividualResult: ReturnType<typeof calculatePersonHealthInsurance>,
  person2IndividualResult: ReturnType<typeof calculatePersonHealthInsurance>,
) {
  const individualTotalAnnual = person1IndividualResult.totalAnnual + person2IndividualResult.totalAnnual
  const familyScenarios = calculateFamilyScenarios(
    person1QualifiesForFamily,
    person2QualifiesForFamily,
    person1IndividualResult.totalAnnual,
    person2IndividualResult.totalAnnual,
  )
  const bestFamilyOption = getBestFamilyOption(familyScenarios)

  const person1Data = createPersonData(
    coupleConfig.person1,
    totalWithdrawal,
    person1Income,
    person1QualifiesForFamily,
    person1IndividualResult,
  )
  const person2Data = createPersonData(
    coupleConfig.person2,
    totalWithdrawal,
    person2Income,
    person2QualifiesForFamily,
    person2IndividualResult,
  )

  return { individualTotalAnnual, familyScenarios, bestFamilyOption, person1Data, person2Data }
}

function calculateCoupleInsuranceData(
  config: HealthCareInsuranceConfig,
  year: number,
  totalWithdrawal: number,
  coupleConfig: CoupleHealthInsuranceConfig,
  capitalIncome = 0,
) {
  const { person1Income, person2Income } = calculateCoupleIncomes(totalWithdrawal, coupleConfig)
  const person1Age = calculatePersonAge(coupleConfig.person1.birthYear, year)
  const person2Age = calculatePersonAge(coupleConfig.person2.birthYear, year)

  const { person1QualifiesForFamily, person2QualifiesForFamily } = calculateFamilyQualifications(
    person1Income,
    person2Income,
    coupleConfig.familyInsuranceThresholds,
  )

  const { person1IndividualResult, person2IndividualResult } = calculateIndividualResults(
    config,
    year,
    totalWithdrawal,
    coupleConfig,
    person1Age,
    person2Age,
    capitalIncome,
  )

  return {
    person1Income,
    person2Income,
    person1QualifiesForFamily,
    person2QualifiesForFamily,
    person1IndividualResult,
    person2IndividualResult,
  }
}

/**
 * Calculate optimal health insurance strategy for couples
 */
export function calculateCoupleHealthInsuranceForYear(
  config: HealthCareInsuranceConfig,
  year: number,
  withdrawalAmount: number,
  pensionAmount = 0,
  capitalIncome = 0,
): CoupleHealthInsuranceYearResult {
  if (!config.enabled || config.planningMode !== 'couple' || !config.coupleConfig) {
    throw new Error('Couple health insurance calculation requires couple planning mode and couple config')
  }

  const coupleConfig = config.coupleConfig
  const totalWithdrawal = withdrawalAmount + pensionAmount

  const insuranceData = calculateCoupleInsuranceData(config, year, totalWithdrawal, coupleConfig, capitalIncome)

  const { individualTotalAnnual, familyScenarios, bestFamilyOption, person1Data, person2Data } = prepareStrategyData(
    coupleConfig,
    totalWithdrawal,
    insuranceData.person1Income,
    insuranceData.person2Income,
    insuranceData.person1QualifiesForFamily,
    insuranceData.person2QualifiesForFamily,
    insuranceData.person1IndividualResult,
    insuranceData.person2IndividualResult,
  )

  const result = applyBestStrategy({
    strategy: coupleConfig.strategy,
    person1Data,
    person2Data,
    bestFamilyOption,
    individualTotalAnnual,
  })

  return {
    strategyUsed: result.strategyUsed,
    totalAnnual: result.totalAnnual,
    totalMonthly: result.totalAnnual / 12,
    person1: result.person1,
    person2: result.person2,
    strategyComparison: buildStrategyComparison(individualTotalAnnual, bestFamilyOption, result),
    familyInsuranceDetails: buildFamilyInsuranceDetails(
      coupleConfig,
      insuranceData.person1QualifiesForFamily,
      insuranceData.person2QualifiesForFamily,
      familyScenarios,
    ),
  }
}

/**
 * Calculate couple health insurance across multiple years
 */
export function calculateCoupleHealthCareInsurance(
  config: HealthCareInsuranceConfig,
  startYear: number,
  endYear: number,
  withdrawalAmounts: { [year: number]: number },
  pensionAmounts: { [year: number]: number } = {},
  capitalIncomes: { [year: number]: number } = {},
): CoupleHealthCareInsuranceResult {
  const result: CoupleHealthCareInsuranceResult = {}

  for (let year = startYear; year <= endYear; year++) {
    const withdrawalAmount = withdrawalAmounts[year] || 0
    const pensionAmount = pensionAmounts[year] || 0
    const capitalIncome = capitalIncomes[year] || 0

    result[year] = calculateCoupleHealthInsuranceForYear(config, year, withdrawalAmount, pensionAmount, capitalIncome)
  }

  return result
}
