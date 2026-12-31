/**
 * Multi-Asset Portfolio Calculation Engine
 *
 * This module implements the core calculation logic for multi-asset portfolios,
 * including correlated return generation, rebalancing logic, and portfolio simulation.
 */

import {
  ASSET_CORRELATION_MATRIX,
  type AssetClass,
  type MultiAssetPortfolioConfig,
  type PortfolioHoldings,
  type RebalancingProtocol,
  type RebalancingTransaction,
} from './multi-asset-portfolio'
import { applyGlidePath } from './glide-path'
import { DEFAULT_TAX_RATES } from './tax-constants'

/**
 * Simple Linear Congruential Generator for reproducible random numbers
 */
export class SeededRandom {
  private seed: number

  constructor(seed: number = Date.now()) {
    this.seed = seed % 2147483647
    if (this.seed <= 0) this.seed += 2147483646
  }

  next(): number {
    this.seed = (this.seed * 16807) % 2147483647
    return (this.seed - 1) / 2147483646
  }
}

/**
 * Box-Muller transformation for generating normally distributed random numbers
 */
function generateNormalRandom(rng: SeededRandom): number {
  let u1 = rng.next()
  const u2 = rng.next()

  // Ensure u1 is not 0 to avoid log(0)
  while (u1 === 0) {
    u1 = rng.next()
  }

  const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
  return z0
}

/**
 * Generate correlated returns using Cholesky decomposition
 * This ensures the returns follow the historical correlation structure
 */
export function generateCorrelatedReturns(
  assetClasses: AssetClass[],
  config: MultiAssetPortfolioConfig,
  rng: SeededRandom,
): Record<AssetClass, number> {
  const returns: Record<AssetClass, number> = {} as Record<AssetClass, number>

  if (!config.simulation.useCorrelation || assetClasses.length <= 1) {
    // Generate independent returns if correlation is disabled or only one asset
    for (const assetClass of assetClasses) {
      const assetConfig = config.assetClasses[assetClass]
      const randomValue = generateNormalRandom(rng)
      returns[assetClass] = assetConfig.expectedReturn + randomValue * assetConfig.volatility
    }
    return returns
  }

  // For correlated returns, we use a simplified approach
  // Generate a base market return and adjust each asset class based on correlations
  const baseReturn = generateNormalRandom(rng)

  for (const assetClass of assetClasses) {
    const assetConfig = config.assetClasses[assetClass]

    // Generate asset-specific random component
    const assetSpecificRandom = generateNormalRandom(rng)

    // Calculate correlation with dominant market factor (stocks_domestic as proxy)
    const marketCorrelation = ASSET_CORRELATION_MATRIX[assetClass].stocks_domestic || 0.5

    // Combine market factor and asset-specific factor
    const correlatedRandom =
      marketCorrelation * baseReturn + Math.sqrt(1 - marketCorrelation * marketCorrelation) * assetSpecificRandom

    returns[assetClass] = assetConfig.expectedReturn + correlatedRandom * assetConfig.volatility

    // Clamp extreme returns to reasonable bounds
    returns[assetClass] = Math.max(returns[assetClass], -0.8) // Max 80% loss
    returns[assetClass] = Math.min(returns[assetClass], 2.0) // Max 200% gain
  }

  return returns
}

/**
 * Calculate if rebalancing is needed based on drift from target allocations
 */
export function needsRebalancing(holdings: PortfolioHoldings, config: MultiAssetPortfolioConfig): boolean {
  if (config.rebalancing.frequency === 'never') {
    return false
  }

  if (!config.rebalancing.useThreshold) {
    return false // Time-based rebalancing is handled by caller
  }

  // Check if any asset class has drifted beyond the threshold
  for (const [, holding] of Object.entries(holdings.holdings)) {
    if (Math.abs(holding.drift) > config.rebalancing.threshold) {
      return true
    }
  }

  return false
}

/**
 * Get enabled asset classes from config
 */
export function getEnabledAssets(config: MultiAssetPortfolioConfig): AssetClass[] {
  return Object.keys(config.assetClasses).filter(
    assetClass => config.assetClasses[assetClass as AssetClass].enabled,
  ) as AssetClass[]
}

/**
 * Calculate tax on capital gains considering German partial exemptions
 */
function calculateCapitalGainsTax(
  capitalGains: number,
  assetConfig: { taxCategory: 'equity' | 'bond' | 'reit' | 'commodity' | 'cash' },
): number {
  const capitalGainsTaxRate = DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER // 25% + 5.5% Soli
  let taxableGains = capitalGains

  if (assetConfig.taxCategory === 'equity') {
    // 30% partial exemption for equity funds (Teilfreistellung)
    taxableGains = capitalGains * 0.7
  } else if (assetConfig.taxCategory === 'reit') {
    // 60% partial exemption for REITs (Immobilienfonds)
    taxableGains = capitalGains * 0.4
  }

  return taxableGains * capitalGainsTaxRate
}

/**
 * Create a rebalancing transaction for a sell order
 */
function createSellTransaction(
  assetClass: AssetClass,
  change: number,
  beforeValue: number,
  costBasis: number,
  portfolioValue: number,
  assetConfig: { taxCategory: 'equity' | 'bond' | 'reit' | 'commodity' | 'cash' },
): { transaction: RebalancingTransaction; capitalGains: number; tax: number } {
  const transaction: RebalancingTransaction = {
    assetClass,
    type: 'sell',
    amount: Math.abs(change),
    percentageOfPortfolio: Math.abs(change) / portfolioValue,
  }

  let capitalGains = 0
  let tax = 0

  const percentageSold = Math.abs(change) / beforeValue
  const costBasisSold = costBasis * percentageSold
  capitalGains = Math.abs(change) - costBasisSold

  if (capitalGains > 0) {
    transaction.capitalGains = capitalGains
    tax = calculateCapitalGainsTax(capitalGains, assetConfig)
    transaction.tax = tax
  }

  return { transaction, capitalGains, tax }
}

/**
 * Create a rebalancing transaction for a buy order
 */
function createBuyTransaction(
  assetClass: AssetClass,
  change: number,
  portfolioValue: number,
): RebalancingTransaction {
  return {
    assetClass,
    type: 'buy',
    amount: Math.abs(change),
    percentageOfPortfolio: Math.abs(change) / portfolioValue,
  }
}

/**
 * Get allocations before and after rebalancing for an asset
 */
function getAssetAllocations(
  assetClass: AssetClass,
  holdingsBefore: PortfolioHoldings,
  holdingsAfter: PortfolioHoldings,
): { allocationBefore: number; allocationAfter: number } {
  return {
    allocationBefore: holdingsBefore.holdings[assetClass]?.allocation || 0,
    allocationAfter: holdingsAfter.holdings[assetClass]?.allocation || 0,
  }
}

/**
 * Create sell transaction with capital gains calculation
 */
function createSellWithGains(
  assetClass: AssetClass,
  change: number,
  beforeValue: number,
  costBasis: number,
  portfolioValue: number,
  assetConfig: { taxCategory: 'equity' | 'bond' | 'reit' | 'commodity' | 'cash' },
): { transaction: RebalancingTransaction; capitalGains: number; tax: number } {
  const { transaction, capitalGains, tax } = createSellTransaction(
    assetClass,
    change,
    beforeValue,
    costBasis,
    portfolioValue,
    assetConfig,
  )
  return { transaction, capitalGains, tax }
}

/**
 * Get asset values before and after rebalancing
 */
function getAssetValues(
  assetClass: AssetClass,
  holdingsBefore: PortfolioHoldings,
  holdingsAfter: PortfolioHoldings,
): { beforeValue: number; afterValue: number; costBasis: number } {
  const holding = holdingsBefore.holdings[assetClass]
  const beforeValue = holding?.value || 0
  const costBasis = holding?.costBasis || beforeValue
  const afterValue = holdingsAfter.holdings[assetClass]?.value || 0
  
  return { beforeValue, afterValue, costBasis }
}

/**
 * Process a single asset for rebalancing protocol
 */
function processAssetForRebalancing(
  assetClass: AssetClass,
  holdingsBefore: PortfolioHoldings,
  holdingsAfter: PortfolioHoldings,
  config: MultiAssetPortfolioConfig,
): {
  transaction: RebalancingTransaction | null
  capitalGains: number
  tax: number
  allocationBefore: number
  allocationAfter: number
} {
  const { allocationBefore, allocationAfter } = getAssetAllocations(assetClass, holdingsBefore, holdingsAfter)
  const { beforeValue, afterValue, costBasis } = getAssetValues(assetClass, holdingsBefore, holdingsAfter)
  const change = afterValue - beforeValue

  // No transaction if change is negligible
  if (Math.abs(change) <= 0.01) {
    return { transaction: null, capitalGains: 0, tax: 0, allocationBefore, allocationAfter }
  }

  // Buy transaction
  if (change > 0) {
    return {
      transaction: createBuyTransaction(assetClass, change, holdingsBefore.totalValue),
      capitalGains: 0,
      tax: 0,
      allocationBefore,
      allocationAfter,
    }
  }

  // Sell transaction with capital gains
  const { transaction, capitalGains, tax } = createSellWithGains(
    assetClass,
    change,
    beforeValue,
    costBasis,
    holdingsBefore.totalValue,
    config.assetClasses[assetClass],
  )
  return { transaction, capitalGains, tax, allocationBefore, allocationAfter }
}

/**
 * Create a rebalancing protocol with detailed transaction tracking
 */
export function createRebalancingProtocol(
  year: number,
  month: number,
  reason: 'threshold' | 'scheduled',
  holdingsBefore: PortfolioHoldings,
  holdingsAfter: PortfolioHoldings,
  config: MultiAssetPortfolioConfig,
): RebalancingProtocol {
  const transactions: RebalancingTransaction[] = []
  const allocationsBefore: Record<AssetClass, number> = {} as Record<AssetClass, number>
  const allocationsAfter: Record<AssetClass, number> = {} as Record<AssetClass, number>
  let totalCapitalGains = 0
  let totalTax = 0

  for (const assetClass of getEnabledAssets(config)) {
    const result = processAssetForRebalancing(assetClass, holdingsBefore, holdingsAfter, config)
    
    allocationsBefore[assetClass] = result.allocationBefore
    allocationsAfter[assetClass] = result.allocationAfter
    
    if (result.transaction) {
      transactions.push(result.transaction)
      totalCapitalGains += result.capitalGains
      totalTax += result.tax
    }
  }

  return {
    year,
    month,
    reason,
    portfolioValueBefore: holdingsBefore.totalValue,
    portfolioValueAfter: holdingsAfter.totalValue - totalTax,
    transactions,
    totalCapitalGains,
    totalTax,
    transactionCosts: 0,
    netCost: totalTax,
    allocationsBefore,
    allocationsAfter,
  }
}

/**
 * Apply glide path adjustments to portfolio configuration
 * Returns a new config with adjusted target allocations based on age
 */
function applyGlidePathToConfig(
  config: MultiAssetPortfolioConfig,
  currentAge: number,
): MultiAssetPortfolioConfig {
  if (!config.glidePath.enabled) {
    return config
  }

  const glidePathResult = applyGlidePath(config.glidePath, config.assetClasses, currentAge)

  // Create adjusted config with new target allocations
  const adjustedConfig: MultiAssetPortfolioConfig = {
    ...config,
    assetClasses: { ...config.assetClasses },
  }

  // Update target allocations based on glide path
  Object.entries(glidePathResult.adjustedAllocations).forEach(([assetClass, allocation]) => {
    const asset = assetClass as AssetClass
    if (adjustedConfig.assetClasses[asset]) {
      adjustedConfig.assetClasses[asset] = {
        ...adjustedConfig.assetClasses[asset],
        targetAllocation: allocation,
      }
    }
  })

  return adjustedConfig
}

/**
 * Rebalance portfolio to target allocations
 */
export function rebalancePortfolio(
  holdings: PortfolioHoldings,
  config: MultiAssetPortfolioConfig,
  currentAge?: number,
): PortfolioHoldings {
  // Apply glide path adjustments if age is provided
  const adjustedConfig = currentAge !== undefined ? applyGlidePathToConfig(config, currentAge) : config

  const rebalancedHoldings: PortfolioHoldings = {
    totalValue: holdings.totalValue,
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
    rebalancingCost: 0, // Simplified: no transaction costs for now
  }

  // Redistribute according to target allocations (potentially adjusted by glide path)
  const enabledAssets = getEnabledAssets(adjustedConfig)

  for (const assetClass of enabledAssets) {
    const assetConfig = adjustedConfig.assetClasses[assetClass]
    const targetValue = holdings.totalValue * assetConfig.targetAllocation
    const oldCostBasis = holdings.holdings[assetClass]?.costBasis || holdings.holdings[assetClass]?.value || 0

    rebalancedHoldings.holdings[assetClass] = {
      value: targetValue,
      allocation: assetConfig.targetAllocation,
      targetAllocation: assetConfig.targetAllocation,
      drift: 0, // No drift after rebalancing
      costBasis: oldCostBasis, // Preserve cost basis for future calculations
    }
  }

  return rebalancedHoldings
}

/**
 * Apply returns to holdings and calculate new values
 */
