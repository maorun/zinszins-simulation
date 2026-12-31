import {
  type AssetClass,
  type MultiAssetPortfolioConfig,
  type PortfolioHoldings,
  type MultiAssetYearResult,
  type MultiAssetSimulationResult,
  type RebalancingProtocol,
} from './multi-asset-portfolio'
import {
  SeededRandom,
  generateCorrelatedReturns,
  needsRebalancing,
  getEnabledAssets,
  createRebalancingProtocol,
  rebalancePortfolio,
} from './multi-asset-simulation-helpers'

function applyReturnsToHoldings(
  holdings: PortfolioHoldings,
  assetReturns: Record<AssetClass, number>,
): { newHoldings: PortfolioHoldings['holdings']; newTotalValue: number } {
  let newTotalValue = 0
  const newHoldings: Record<
    AssetClass,
    {
      value: number
      allocation: number
      targetAllocation: number
      drift: number
      costBasis?: number
    }
  > = {} as Record<
    AssetClass,
    {
      value: number
      allocation: number
      targetAllocation: number
      drift: number
      costBasis?: number
    }
  >

  // Apply returns to each holding
  for (const [assetClass, holding] of Object.entries(holdings.holdings)) {
    const assetReturn = assetReturns[assetClass as AssetClass]
    const newValue = holding.value * (1 + assetReturn)
    newTotalValue += newValue

    newHoldings[assetClass as AssetClass] = {
      value: newValue,
      allocation: 0, // Will be calculated below
      targetAllocation: holding.targetAllocation,
      drift: 0, // Will be calculated below
      costBasis: holding.costBasis, // Preserve cost basis
    }
  }

  return { newHoldings, newTotalValue }
}

/**
 * Apply returns to portfolio holdings
 */
function applyReturns(
  holdings: PortfolioHoldings,
  assetReturns: Record<AssetClass, number>,
  config: MultiAssetPortfolioConfig,
): PortfolioHoldings {
  const { newHoldings, newTotalValue } = applyReturnsToHoldings(holdings, assetReturns)

  // Calculate new allocations and drift
  calculateAllocationsAndDrift(newHoldings, newTotalValue)

  const result: PortfolioHoldings = {
    totalValue: newTotalValue,
    holdings: newHoldings,
    needsRebalancing: needsRebalancing(
      {
        totalValue: newTotalValue,
        holdings: newHoldings,
        needsRebalancing: false,
        rebalancingCost: 0,
      },
      config,
    ),
    rebalancingCost: 0,
  }

  return result
}

/**
 * Calculate new allocations and drift for holdings
 */
function calculateAllocationsAndDrift(
  holdings: Record<
    AssetClass,
    {
      value: number
      allocation: number
      targetAllocation: number
      drift: number
    }
  >,
  totalValue: number,
): void {
  for (const [, holding] of Object.entries(holdings)) {
    holding.allocation = totalValue > 0 ? holding.value / totalValue : 0
    holding.drift = holding.allocation - holding.targetAllocation
  }
}

/**
 * Distribute contribution across asset classes according to target allocations
 */
function distributeContribution(
  currentHoldings: PortfolioHoldings['holdings'],
  contribution: number,
  config: MultiAssetPortfolioConfig,
): PortfolioHoldings['holdings'] {
  const newHoldings = { ...currentHoldings }
  const enabledAssets = getEnabledAssets(config)

  for (const assetClass of enabledAssets) {
    const assetConfig = config.assetClasses[assetClass]
    const contributionForAsset = contribution * assetConfig.targetAllocation

    if (newHoldings[assetClass]) {
      const oldCostBasis = newHoldings[assetClass].costBasis || newHoldings[assetClass].value
      const oldValue = newHoldings[assetClass].value
      const newValue = oldValue + contributionForAsset
      // Update cost basis: weighted average of old and new
      const newCostBasis = oldCostBasis + contributionForAsset

      newHoldings[assetClass] = {
        ...newHoldings[assetClass],
        value: newValue,
        costBasis: newCostBasis,
      }
    } else {
      // Initialize new asset class
      newHoldings[assetClass] = {
        value: contributionForAsset,
        allocation: 0,
        targetAllocation: assetConfig.targetAllocation,
        drift: 0,
        costBasis: contributionForAsset, // Initial cost basis is the contribution
      }
    }
  }

  return newHoldings
}

/**
 * Add contributions to portfolio maintaining target allocations
 */
function addContributions(
  holdings: PortfolioHoldings,
  contribution: number,
  config: MultiAssetPortfolioConfig,
): PortfolioHoldings {
  if (contribution <= 0) {
    return holdings
  }

  const newTotalValue = holdings.totalValue + contribution
  const newHoldings = distributeContribution(holdings.holdings, contribution, config)

  // Recalculate allocations
  calculateAllocationsAndDrift(newHoldings, newTotalValue)

  return {
    totalValue: newTotalValue,
    holdings: newHoldings,
    needsRebalancing: needsRebalancing(
      {
        totalValue: newTotalValue,
        holdings: newHoldings,
        needsRebalancing: false,
        rebalancingCost: 0,
      },
      config,
    ),
    rebalancingCost: 0,
  }
}

/**
 * Check if rebalancing should occur based on frequency
 */
function shouldRebalanceByFrequency(
  _year: number,
  month: number,
  frequency: 'never' | 'monthly' | 'quarterly' | 'annually',
): boolean {
  switch (frequency) {
    case 'never':
      return false
    case 'monthly':
      return true // Rebalance every month
    case 'quarterly':
      return month % 3 === 0 // Rebalance in Jan, Apr, Jul, Oct
    case 'annually':
      return month === 0 // Rebalance in January
    default:
      return false
  }
}

/**
 * Initialize portfolio holdings with target allocations
 */
function initializePortfolioHoldings(
  enabledAssets: AssetClass[],
  config: MultiAssetPortfolioConfig,
  initialContribution: number,
): PortfolioHoldings {
  const holdings: PortfolioHoldings = {
    totalValue: initialContribution,
    holdings: {} as Record<
      AssetClass,
      {
        value: number
        allocation: number
        targetAllocation: number
        drift: number
        costBasis?: number
      }
    >,
    needsRebalancing: false,
    rebalancingCost: 0,
  }

  for (const assetClass of enabledAssets) {
    const assetConfig = config.assetClasses[assetClass]
    const initialValue = initialContribution * assetConfig.targetAllocation

    holdings.holdings[assetClass] = {
      value: initialValue,
      allocation: assetConfig.targetAllocation,
      targetAllocation: assetConfig.targetAllocation,
      drift: 0,
      costBasis: initialValue, // Initial cost basis equals initial value
    }
  }

  return holdings
}

/**
 * Check if rebalancing should occur
 */
function shouldPerformRebalancing(
  year: number,
  holdings: PortfolioHoldings,
  config: MultiAssetPortfolioConfig,
): boolean {
  return (
    shouldRebalanceByFrequency(year, 0, config.rebalancing.frequency) ||
    (config.rebalancing.useThreshold && holdings.needsRebalancing)
  )
}

/**
 * Perform rebalancing and create protocol
 */
function performRebalancing(
  year: number,
  holdings: PortfolioHoldings,
  config: MultiAssetPortfolioConfig,
  currentAge?: number,
): { rebalancedHoldings: PortfolioHoldings; protocol: RebalancingProtocol } {
  const rebalancedHoldings = rebalancePortfolio(holdings, config, currentAge)
  const reason = config.rebalancing.useThreshold && holdings.needsRebalancing ? 'threshold' : 'scheduled'
  const protocol = createRebalancingProtocol(year, 0, reason, holdings, rebalancedHoldings, config)

  return { rebalancedHoldings, protocol }
}

/**
 * Calculate current age from year and glide path start age/year
 * Returns undefined if glide path is disabled
 */
function calculateCurrentAge(year: number, config: MultiAssetPortfolioConfig, startYear: number): number | undefined {
  if (!config.glidePath.enabled) {
    return undefined
  }

  const yearsSinceStart = year - startYear
  return config.glidePath.startAge + yearsSinceStart
}

/**
 * Process a single year in the simulation
 */
function processSimulationYear(
  year: number,
  yearIndex: number,
  currentHoldings: PortfolioHoldings,
  contribution: number,
  enabledAssets: AssetClass[],
  config: MultiAssetPortfolioConfig,
  rng: SeededRandom,
  startYear: number,
): { yearResult: MultiAssetYearResult; endHoldings: PortfolioHoldings } {
  const startHoldings = { ...currentHoldings }
  const assetReturns = generateCorrelatedReturns(enabledAssets, config, rng)
  let endHoldings = applyReturns(currentHoldings, assetReturns, config)

  if (yearIndex > 0 && contribution > 0) {
    endHoldings = addContributions(endHoldings, contribution, config)
  }

  let rebalanced = false
  let rebalancingProtocol: RebalancingProtocol | undefined

  if (shouldPerformRebalancing(year, endHoldings, config)) {
    const currentAge = calculateCurrentAge(year, config, startYear)
    const { rebalancedHoldings, protocol } = performRebalancing(year, endHoldings, config, currentAge)
    endHoldings = rebalancedHoldings
    rebalancingProtocol = protocol
    rebalanced = true
  }

  const startValue = startHoldings.totalValue
  const endValue = endHoldings.totalValue - (yearIndex > 0 ? contribution : 0)
  const totalReturn = startValue > 0 ? (endValue - startValue) / startValue : 0

  return {
    yearResult: {
      year,
      startHoldings,
      endHoldings,
      assetReturns,
      rebalanced,
      rebalancingProtocol,
      totalReturn,
      contributions: contribution,
    },
    endHoldings,
  }
}

/**
 * Calculate summary statistics from annual returns
 */
function calculateSummaryStatistics(
  finalValue: number,
  totalContributions: number,
  annualReturns: number[],
  yearsCount: number,
): { totalReturn: number; annualizedReturn: number; volatility: number } {
  const totalReturn = finalValue - totalContributions
  const annualizedReturn =
    yearsCount > 1 ? Math.pow(finalValue / totalContributions, 1 / yearsCount) - 1 : totalReturn / totalContributions

  // Calculate volatility (standard deviation of annual returns)
  const meanReturn = annualReturns.reduce((sum, ret) => sum + ret, 0) / annualReturns.length
  const variance =
    annualReturns.reduce((sum, ret) => sum + Math.pow(ret - meanReturn, 2), 0) / Math.max(1, annualReturns.length - 1)
  const volatility = Math.sqrt(variance)

  return { totalReturn, annualizedReturn, volatility }
}

/**
 * Run the portfolio simulation for all years
 */
function runPortfolioSimulation(
  years: number[],
  contributions: Record<number, number>,
  enabledAssets: AssetClass[],
  config: MultiAssetPortfolioConfig,
  initialHoldings: PortfolioHoldings,
  rng: SeededRandom,
): {
  yearResults: Record<number, MultiAssetYearResult>
  finalHoldings: PortfolioHoldings
  totalContributions: number
  annualReturns: number[]
} {
  const yearResults: Record<number, MultiAssetYearResult> = {}
  const annualReturns: number[] = []
  let currentHoldings = initialHoldings
  let totalContributions = contributions[years[0]] || 0
  const startYear = years[0]

  for (let i = 0; i < years.length; i++) {
    const year = years[i]
    const contribution = i === 0 ? totalContributions : contributions[year] || 0

    if (i > 0) {
      totalContributions += contribution
    }

    const { yearResult, endHoldings } = processSimulationYear(
      year,
      i,
      currentHoldings,
      contribution,
      enabledAssets,
      config,
      rng,
      startYear,
    )

    annualReturns.push(yearResult.totalReturn)
    yearResults[year] = yearResult
    currentHoldings = endHoldings
  }

  return {
    yearResults,
    finalHoldings: currentHoldings,
    totalContributions,
    annualReturns,
  }
}

/**
 * Create empty multi-asset simulation result
 */
function createEmptySimulationResult(): MultiAssetSimulationResult {
  return {
    yearResults: {},
    finalValue: 0,
    totalContributions: 0,
    totalReturn: 0,
    annualizedReturn: 0,
    volatility: 0,
    rebalancingProtocols: [],
  }
}

/**
 * Collect rebalancing protocols from year results
 */
function collectRebalancingProtocols(yearResults: Record<number, MultiAssetYearResult>): RebalancingProtocol[] {
  return Object.values(yearResults)
    .filter(result => result.rebalancingProtocol !== undefined)
    .map(result => result.rebalancingProtocol!)
}

/**
 * Simulate multi-asset portfolio for a range of years
 */
export function simulateMultiAssetPortfolio(
  config: MultiAssetPortfolioConfig,
  years: number[],
  contributions: Record<number, number>, // Annual contributions by year
): MultiAssetSimulationResult {
  if (!config.enabled || years.length === 0) {
    return createEmptySimulationResult()
  }

  const enabledAssets = getEnabledAssets(config)

  if (enabledAssets.length === 0) {
    throw new Error('No asset classes enabled in multi-asset portfolio')
  }

  const rng = new SeededRandom(config.simulation.seed)
  const firstContribution = contributions[years[0]] || 0
  const initialHoldings = initializePortfolioHoldings(enabledAssets, config, firstContribution)

  const { yearResults, finalHoldings, totalContributions, annualReturns } = runPortfolioSimulation(
    years,
    contributions,
    enabledAssets,
    config,
    initialHoldings,
    rng,
  )

  const finalValue = finalHoldings.totalValue
  const { totalReturn, annualizedReturn, volatility } = calculateSummaryStatistics(
    finalValue,
    totalContributions,
    annualReturns,
    years.length,
  )

  return {
    yearResults,
    finalValue,
    totalContributions,
    totalReturn,
    annualizedReturn,
    volatility,
    rebalancingProtocols: collectRebalancingProtocols(yearResults),
  }
}

/**
 * Calculate equivalent single-asset return that would produce the same result
 * This is useful for integrating with the existing simulation engine
 */
export function calculateEquivalentSingleAssetReturn(
  config: MultiAssetPortfolioConfig,
  year: number,
  seed?: number,
): number {
  if (!config.enabled) {
    return 0
  }

  const rng = new SeededRandom(seed || year * 12345)
  const enabledAssets = getEnabledAssets(config)

  if (enabledAssets.length === 0) {
    return 0
  }

  // Generate returns for each asset class
  const assetReturns = generateCorrelatedReturns(enabledAssets, config, rng)

  // Calculate weighted average return based on target allocations
  let weightedReturn = 0
  for (const assetClass of enabledAssets) {
    const assetConfig = config.assetClasses[assetClass]
    weightedReturn += assetReturns[assetClass] * assetConfig.targetAllocation
  }

  return weightedReturn
}

/**
 * Generate returns for multiple years (used by simulation engine)
 */
export function generateMultiAssetReturns(years: number[], config: MultiAssetPortfolioConfig): Record<number, number> {
  const returns: Record<number, number> = {}

  for (const year of years) {
    returns[year] = calculateEquivalentSingleAssetReturn(config, year, config.simulation.seed)
  }

  return returns
}
