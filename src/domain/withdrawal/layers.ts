import type { SparplanElement } from '@domain/types/sparplan'
import { FREIBETRAG_CONSTANTS } from '@domain/tax-constants'
import { getBasiszinsForYear, calculateVorabpauschale, calculateSteuerOnVorabpauschale } from '../steuer'
import type {
  MutableLayer,
  VorabpauschaleLayersParams,
  VorabpauschaleLayersResult,
  WithdrawalStrategy,
} from './types'

export const DEFAULT_FREIBETRAG_BY_YEAR: { [year: number]: number } = {
  2023: 2000,
}

/**
 * Helper function: Calculate initial starting capital
 */
export function calculateInitialStartingCapital(elements: SparplanElement[], startYear: number): number {
  return elements.reduce((sum: number, el: SparplanElement) => {
    const simYear = el.simulation?.[startYear - 1]
    return sum + (simYear?.endkapital || 0)
  }, 0)
}

/**
 * Helper function: Initialize mutable layers from elements
 */
export function initializeMutableLayers(elements: SparplanElement[], startYear: number): MutableLayer[] {
  const mutableLayers: MutableLayer[] = JSON.parse(JSON.stringify(elements)).map((el: SparplanElement) => {
    const lastSimData = el.simulation?.[startYear - 1]
    const initialCost = el.type === 'einmalzahlung' ? el.einzahlung + (el.gewinn || 0) : el.einzahlung
    return {
      ...el,
      currentValue: lastSimData?.endkapital || 0,
      costBasis: initialCost,
      accumulatedVorabpauschale: lastSimData?.vorabpauschaleAccumulated || 0,
    }
  })
  mutableLayers.sort((a: MutableLayer, b: MutableLayer) => new Date(a.start).getTime() - new Date(b.start).getTime())
  return mutableLayers
}

/**
 * Helper function: Update final layers with simulation data
 */
export function updateFinalLayers(mutableLayers: MutableLayer[], endYear: number): MutableLayer[] {
  return mutableLayers.map((l: MutableLayer) => {
    // For finalLayers, we should set the simulation data at endYear, not the last existing year
    // This ensures proper handoff between segments
    l.simulation = l.simulation || {}
    l.simulation[endYear] = {
      ...(l.simulation[endYear] || {}),
      endkapital: l.currentValue,
      vorabpauschaleAccumulated: l.accumulatedVorabpauschale,
    }
    return l
  })
}

/**
 * Helper function: Create Vorabpauschale details object
 */
export function createVorabpauschaleDetails(
  totalVorabpauschale: number,
  vorabCalculations: Array<{
    layer: MutableLayer
    vorabpauschaleBetrag: number
    potentialTax: number
    valueBeforeWithdrawal: number
  }>,
  basiszins: number,
  totalPotentialVorabTax: number,
  returnRate: number,
  capitalAtStartOfYear: number,
) {
  if (totalVorabpauschale <= 0) return undefined

  return {
    basiszins,
    basisertrag: vorabCalculations.reduce((sum, calc) => {
      const valueBeforeWithdrawal = calc.valueBeforeWithdrawal
      return sum + valueBeforeWithdrawal * basiszins * 0.7
    }, 0),
    vorabpauschaleAmount: totalVorabpauschale,
    steuerVorFreibetrag: totalPotentialVorabTax,
    jahresgewinn: vorabCalculations.reduce((sum, calc) => {
      const valueBeforeWithdrawal = calc.valueBeforeWithdrawal
      const valueAfterGrowthBeforeWithdrawal = valueBeforeWithdrawal * (1 + returnRate)
      return sum + (valueAfterGrowthBeforeWithdrawal - valueBeforeWithdrawal)
    }, 0),
    anteilImJahr: 12,
    startkapital: capitalAtStartOfYear,
  }
}

/**
 * Helper function: Calculate Vorabpauschale for all layers before withdrawal
 */
export function calculateVorabpauschaleForLayers(params: VorabpauschaleLayersParams): VorabpauschaleLayersResult {
  const {
    mutableLayers,
    returnRate,
    year,
    basiszinsConfiguration,
    taxRate,
    teilfreistellungsquote,
    freibetragPerYear,
  } = params

  const getFreibetrag = (yr: number): number => {
    if (freibetragPerYear && freibetragPerYear[yr] !== undefined) return freibetragPerYear[yr]
    return DEFAULT_FREIBETRAG_BY_YEAR[2023] || FREIBETRAG_CONSTANTS.INDIVIDUAL
  }

  const yearlyFreibetrag = getFreibetrag(year)
  const basiszins = getBasiszinsForYear(year, basiszinsConfiguration)
  let totalPotentialVorabTax = 0
  const vorabCalculations: Array<{
    layer: MutableLayer
    vorabpauschaleBetrag: number
    potentialTax: number
    valueBeforeWithdrawal: number
  }> = []

  mutableLayers.forEach((layer: MutableLayer) => {
    if (layer.currentValue > 0) {
      const valueBeforeWithdrawal = layer.currentValue
      const valueAfterGrowthBeforeWithdrawal = valueBeforeWithdrawal * (1 + returnRate)
      const vorabpauschaleBetrag = calculateVorabpauschale(
        valueBeforeWithdrawal,
        valueAfterGrowthBeforeWithdrawal,
        basiszins,
      )
      const potentialTax = calculateSteuerOnVorabpauschale(vorabpauschaleBetrag, taxRate, teilfreistellungsquote)
      totalPotentialVorabTax += potentialTax
      vorabCalculations.push({ layer, vorabpauschaleBetrag, potentialTax, valueBeforeWithdrawal })
    }
  })

  return { totalPotentialVorabTax, vorabCalculations, yearlyFreibetrag, basiszins }
}

/**
 * Helper function: Process withdrawal from portfolio layers
 */
export function processLayerWithdrawal(
  mutableLayers: MutableLayer[],
  effectiveWithdrawal: number,
  strategy: WithdrawalStrategy,
  bucketUsed: 'portfolio' | 'cash' | undefined,
): number {
  let amountToWithdraw = effectiveWithdrawal
  let totalRealizedGain = 0

  // For bucket strategy, only process portfolio withdrawal if using portfolio bucket
  if (strategy === 'bucket_strategie' && bucketUsed === 'cash') {
    return 0
  }

  for (const layer of mutableLayers) {
    if (amountToWithdraw <= 0 || layer.currentValue <= 0) continue

    const amountToSellFromLayer = Math.min(amountToWithdraw, layer.currentValue)
    const proportionSold = amountToSellFromLayer / layer.currentValue
    const costBasisOfSoldPart = layer.costBasis * proportionSold
    const accumulatedVorabpauschaleOfSoldPart = layer.accumulatedVorabpauschale * proportionSold

    // Calculate gain using FIFO principle - only subtract cost basis
    const gain = amountToSellFromLayer - costBasisOfSoldPart
    totalRealizedGain += gain

    // Update layer values
    layer.currentValue -= amountToSellFromLayer
    layer.costBasis -= costBasisOfSoldPart
    layer.accumulatedVorabpauschale -= accumulatedVorabpauschaleOfSoldPart
    amountToWithdraw -= amountToSellFromLayer
  }

  return totalRealizedGain
}

/**
 * Helper function: Apply portfolio growth and Vorabpauschale tax
 */
export function applyPortfolioGrowthAndVorabTax(
  vorabCalculations: Array<{
    layer: MutableLayer
    vorabpauschaleBetrag: number
    potentialTax: number
    valueBeforeWithdrawal: number
  }>,
  totalPotentialVorabTax: number,
  remainingFreibetrag: number,
  returnRate: number,
  steuerReduzierenEndkapital: boolean,
): {
  taxOnVorabpauschale: number
  freibetragUsedOnVorab: number
} {
  const taxOnVorabpauschale = Math.max(0, totalPotentialVorabTax - remainingFreibetrag)
  const freibetragUsedOnVorab = Math.min(totalPotentialVorabTax, remainingFreibetrag)

  vorabCalculations.forEach(calc => {
    const taxForLayer =
      totalPotentialVorabTax > 0 ? (calc.potentialTax / totalPotentialVorabTax) * taxOnVorabpauschale : 0
    // Apply growth to remaining value after withdrawal, then subtract vorab tax
    const valueAfterWithdrawal = calc.layer.currentValue
    const valueAfterGrowth = valueAfterWithdrawal * (1 + returnRate)
    calc.layer.currentValue = steuerReduzierenEndkapital ? valueAfterGrowth - taxForLayer : valueAfterGrowth
    calc.layer.accumulatedVorabpauschale += calc.vorabpauschaleBetrag
  })

  return { taxOnVorabpauschale, freibetragUsedOnVorab }
}

export function getTotalCapitalAtYear(elements: SparplanElement[], year: number): number {
  return elements.reduce((total: number, element: SparplanElement) => {
    const yearData = element.simulation?.[year]
    return total + (yearData?.endkapital || 0)
  }, 0)
}
