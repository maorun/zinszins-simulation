/**
 * Broker and ETF Fee Impact Calculator
 *
 * Deterministic comparison of a high-fee broker/fund setup against a low-cost
 * ETF baseline over a multi-year savings horizon. Models ongoing TER (% p.a.),
 * annual custody fees (Depotgebühr, € or %), and order execution fees
 * (Ordergebühr, € per order or % with min/max).
 */

export type CustodyFeeType = 'fixed' | 'percentage'

export interface CustodyFeeConfig {
  type: CustodyFeeType
  /** Fixed annual fee in EUR (type === 'fixed') or annual percentage in % (type === 'percentage') */
  value: number
}

export type OrderFeeType = 'fixed' | 'percentage'

export interface OrderFeeConfig {
  type: OrderFeeType
  /** Fixed fee in EUR per order (type === 'fixed') or percentage of order volume in % (type === 'percentage') */
  value: number
  /** Optional minimum fee in EUR per order (applies to percentage type) */
  minEuro?: number
  /** Optional maximum fee in EUR per order (applies to percentage type) */
  maxEuro?: number
}

export interface BrokerFeeProfile {
  name: string
  /** Ongoing Total Expense Ratio in % p.a. (e.g. 0.20 for 0.20%) */
  terPercent: number
  /** Annual custody fee (Depotgebühr) */
  custodyFee: CustodyFeeConfig
  /** Order execution fee (Ordergebühr) per investment order */
  orderFee: OrderFeeConfig
}

export interface FeeComparisonInput {
  /** Savings horizon in years (integer >= 1) */
  years: number
  /** Initial lump-sum investment in EUR (>= 0) */
  initialCapital: number
  /** Monthly savings rate in EUR (>= 0) */
  monthlySavingsRate: number
  /** Expected gross annual return in % p.a. (e.g. 7 for 7%) */
  grossReturnPercent: number
  /** High-fee broker or active fund setup */
  highFeeProfile: BrokerFeeProfile
  /** Low-cost ETF baseline setup */
  lowCostBaseline: BrokerFeeProfile
}

export interface ProfileSimulationResult {
  profileName: string
  grossTerminalWealth: number
  netTerminalWealth: number
  totalContributions: number
  totalOrderFees: number
  totalCustodyFees: number
  totalTerFees: number
  totalFeesPaid: number
  /** Total wealth lost to fees including foregone compound interest (gross - net) */
  feeDragEuro: number
  /** Fee drag as percentage of gross terminal wealth */
  feeDragPercent: number
}

export interface YearlyFeeComparisonPoint {
  year: number
  totalContributions: number
  grossWealth: number
  highFeeNetWealth: number
  lowCostNetWealth: number
  netWealthDifference: number
  highFeeCumulativeFees: number
  lowCostCumulativeFees: number
}

export interface FeeComparisonResult {
  highFee: ProfileSimulationResult
  lowCost: ProfileSimulationResult
  /** Net terminal wealth advantage of low-cost baseline over high-fee setup */
  netWealthDifferenceEuro: number
  /** Relative net wealth advantage in % compared to high-fee net terminal wealth */
  netWealthDifferencePercent: number
  /** Direct fee savings (highFee.totalFeesPaid - lowCost.totalFeesPaid) */
  feeSavingsEuro: number
  /** Reduction in total fee drag including compound interest */
  feeDragReductionEuro: number
  yearlyBreakdown: YearlyFeeComparisonPoint[]
}

interface SimulationAccumulator {
  balance: number
  totalOrderFees: number
  totalCustodyFees: number
  totalTerFees: number
  yearlyBalances: number[]
  yearlyCumulativeFees: number[]
}

/**
 * Calculate order execution fee for a single investment order.
 */
export function calculateOrderFee(orderVolume: number, config: OrderFeeConfig): number {
  if (orderVolume <= 0) {
    return 0
  }
  if (config.type === 'fixed') {
    return Math.max(0, config.value)
  }
  const rawFee = orderVolume * (Math.max(0, config.value) / 100)
  const withMin = config.minEuro !== undefined ? Math.max(config.minEuro, rawFee) : rawFee
  const withMax = config.maxEuro !== undefined ? Math.min(config.maxEuro, withMin) : withMin
  return Math.max(0, withMax)
}

/**
 * Calculate annual custody fee (Depotgebühr) based on portfolio value.
 */
export function calculateCustodyFee(portfolioValue: number, config: CustodyFeeConfig): number {
  if (portfolioValue <= 0) {
    return 0
  }
  if (config.type === 'fixed') {
    return Math.max(0, config.value)
  }
  return Math.max(0, portfolioValue * (Math.max(0, config.value) / 100))
}

function getMonthlyGrossRate(grossReturnPercent: number): number {
  const annualRate = grossReturnPercent / 100
  return Math.pow(Math.max(0, 1 + annualRate), 1 / 12) - 1
}

function getMonthlyTerRate(terPercent: number): number {
  const clampedTer = Math.min(100, Math.max(0, terPercent)) / 100
  return 1 - Math.pow(1 - clampedTer, 1 / 12)
}

function simulateSingleMonth(
  acc: SimulationAccumulator,
  monthlySavingsRate: number,
  monthlyGrossRate: number,
  monthlyTerRate: number,
  orderFeeConfig: OrderFeeConfig,
): void {
  if (monthlySavingsRate > 0) {
    const rawOrderFee = calculateOrderFee(monthlySavingsRate, orderFeeConfig)
    const appliedOrderFee = Math.min(monthlySavingsRate, rawOrderFee)
    acc.totalOrderFees += appliedOrderFee
    acc.balance += monthlySavingsRate - appliedOrderFee
  }

  const grossGrowth = acc.balance * monthlyGrossRate
  const balanceAfterGrowth = acc.balance + grossGrowth
  const terFee = Math.max(0, balanceAfterGrowth * monthlyTerRate)
  acc.totalTerFees += terFee
  acc.balance = Math.max(0, balanceAfterGrowth - terFee)
}

function simulateSingleYear(
  acc: SimulationAccumulator,
  monthlySavingsRate: number,
  monthlyGrossRate: number,
  monthlyTerRate: number,
  profile: BrokerFeeProfile,
): void {
  for (let month = 0; month < 12; month++) {
    simulateSingleMonth(acc, monthlySavingsRate, monthlyGrossRate, monthlyTerRate, profile.orderFee)
  }

  const rawCustodyFee = calculateCustodyFee(acc.balance, profile.custodyFee)
  const appliedCustodyFee = Math.min(acc.balance, rawCustodyFee)
  acc.totalCustodyFees += appliedCustodyFee
  acc.balance = Math.max(0, acc.balance - appliedCustodyFee)

  acc.yearlyBalances.push(acc.balance)
  acc.yearlyCumulativeFees.push(acc.totalOrderFees + acc.totalCustodyFees + acc.totalTerFees)
}

function createInitialAccumulator(initialCapital: number, orderFeeConfig: OrderFeeConfig): SimulationAccumulator {
  const safeInitial = Math.max(0, initialCapital)
  const rawInitialFee = safeInitial > 0 ? calculateOrderFee(safeInitial, orderFeeConfig) : 0
  const appliedInitialFee = Math.min(safeInitial, rawInitialFee)

  return {
    balance: safeInitial - appliedInitialFee,
    totalOrderFees: appliedInitialFee,
    totalCustodyFees: 0,
    totalTerFees: 0,
    yearlyBalances: [],
    yearlyCumulativeFees: [],
  }
}

function runProfileSimulation(
  years: number,
  initialCapital: number,
  monthlySavingsRate: number,
  grossReturnPercent: number,
  profile: BrokerFeeProfile,
): { acc: SimulationAccumulator; totalContributions: number } {
  const safeYears = Math.max(1, Math.floor(years))
  const safeInitial = Math.max(0, initialCapital)
  const safeMonthly = Math.max(0, monthlySavingsRate)
  const monthlyGrossRate = getMonthlyGrossRate(grossReturnPercent)
  const monthlyTerRate = getMonthlyTerRate(profile.terPercent)

  const acc = createInitialAccumulator(safeInitial, profile.orderFee)
  for (let year = 0; year < safeYears; year++) {
    simulateSingleYear(acc, safeMonthly, monthlyGrossRate, monthlyTerRate, profile)
  }

  const totalContributions = safeInitial + safeMonthly * 12 * safeYears
  return { acc, totalContributions }
}

function buildProfileResult(
  profileName: string,
  grossTerminalWealth: number,
  totalContributions: number,
  acc: SimulationAccumulator,
): ProfileSimulationResult {
  const netTerminalWealth = acc.balance
  const totalFeesPaid = acc.totalOrderFees + acc.totalCustodyFees + acc.totalTerFees
  const feeDragEuro = Math.max(0, grossTerminalWealth - netTerminalWealth)
  const feeDragPercent = grossTerminalWealth > 0 ? (feeDragEuro / grossTerminalWealth) * 100 : 0

  return {
    profileName,
    grossTerminalWealth,
    netTerminalWealth,
    totalContributions,
    totalOrderFees: acc.totalOrderFees,
    totalCustodyFees: acc.totalCustodyFees,
    totalTerFees: acc.totalTerFees,
    totalFeesPaid,
    feeDragEuro,
    feeDragPercent,
  }
}

function createZeroFeeProfile(): BrokerFeeProfile {
  return {
    name: 'Brutto (ohne Gebühren)',
    terPercent: 0,
    custodyFee: { type: 'fixed', value: 0 },
    orderFee: { type: 'fixed', value: 0 },
  }
}

function buildYearlyBreakdown(
  years: number,
  initialCapital: number,
  monthlySavingsRate: number,
  grossAcc: SimulationAccumulator,
  highFeeAcc: SimulationAccumulator,
  lowCostAcc: SimulationAccumulator,
): YearlyFeeComparisonPoint[] {
  const safeYears = Math.max(1, Math.floor(years))
  const safeInitial = Math.max(0, initialCapital)
  const safeMonthly = Math.max(0, monthlySavingsRate)
  const points: YearlyFeeComparisonPoint[] = []

  for (let idx = 0; idx < safeYears; idx++) {
    const highNet = highFeeAcc.yearlyBalances[idx]
    const lowNet = lowCostAcc.yearlyBalances[idx]
    points.push({
      year: idx + 1,
      totalContributions: safeInitial + safeMonthly * 12 * (idx + 1),
      grossWealth: grossAcc.yearlyBalances[idx],
      highFeeNetWealth: highNet,
      lowCostNetWealth: lowNet,
      netWealthDifference: lowNet - highNet,
      highFeeCumulativeFees: highFeeAcc.yearlyCumulativeFees[idx],
      lowCostCumulativeFees: lowCostAcc.yearlyCumulativeFees[idx],
    })
  }

  return points
}

/**
 * Compare a high-fee broker/fund setup against a low-cost ETF baseline.
 */
export function compareBrokerFees(input: FeeComparisonInput): FeeComparisonResult {
  const { years, initialCapital, monthlySavingsRate, grossReturnPercent } = input
  const grossSim = runProfileSimulation(years, initialCapital, monthlySavingsRate, grossReturnPercent, createZeroFeeProfile())
  const highFeeSim = runProfileSimulation(years, initialCapital, monthlySavingsRate, grossReturnPercent, input.highFeeProfile)
  const lowCostSim = runProfileSimulation(years, initialCapital, monthlySavingsRate, grossReturnPercent, input.lowCostBaseline)

  const grossWealth = grossSim.acc.balance
  const highFee = buildProfileResult(input.highFeeProfile.name, grossWealth, highFeeSim.totalContributions, highFeeSim.acc)
  const lowCost = buildProfileResult(input.lowCostBaseline.name, grossWealth, lowCostSim.totalContributions, lowCostSim.acc)

  const netWealthDifferenceEuro = lowCost.netTerminalWealth - highFee.netTerminalWealth
  const netWealthDifferencePercent =
    highFee.netTerminalWealth > 0 ? (netWealthDifferenceEuro / highFee.netTerminalWealth) * 100 : 0

  return {
    highFee,
    lowCost,
    netWealthDifferenceEuro,
    netWealthDifferencePercent,
    feeSavingsEuro: highFee.totalFeesPaid - lowCost.totalFeesPaid,
    feeDragReductionEuro: highFee.feeDragEuro - lowCost.feeDragEuro,
    yearlyBreakdown: buildYearlyBreakdown(
      years,
      initialCapital,
      monthlySavingsRate,
      grossSim.acc,
      highFeeSim.acc,
      lowCostSim.acc,
    ),
  }
}

/**
 * Default configuration comparing a traditional bank/active fund vs. low-cost ETF neobroker.
 */
export function getDefaultFeeComparisonInput(): FeeComparisonInput {
  return {
    years: 20,
    initialCapital: 10000,
    monthlySavingsRate: 500,
    grossReturnPercent: 7,
    highFeeProfile: {
      name: 'Filialbank / Aktiver Fonds',
      terPercent: 1.5,
      custodyFee: { type: 'percentage', value: 0.25 },
      orderFee: { type: 'percentage', value: 1.5, minEuro: 4.9, maxEuro: 49.9 },
    },
    lowCostBaseline: {
      name: 'Günstiger ETF-Sparplan',
      terPercent: 0.2,
      custodyFee: { type: 'fixed', value: 0 },
      orderFee: { type: 'fixed', value: 0 },
    },
  }
}
