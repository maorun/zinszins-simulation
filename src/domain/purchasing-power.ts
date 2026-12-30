export interface PurchasingPowerTimelineInput {
  startingCapital: number
  monthlySavings: number
  annualSavings?: number
  annualReturnRatePercent: number
  inflationRatePercent: number
  horizonYears: number
}

export interface PurchasingPowerYearEntry {
  year: number
  nominalCapital: number
  realPurchasingPower: number
  cumulativeLossEuro: number
  cumulativeLossPercent: number
  inflationFactor: number
  totalContributions: number
}

export interface PurchasingPowerTimelineResult {
  entries: PurchasingPowerYearEntry[]
  milestones: PurchasingPowerYearEntry[]
  finalNominalCapital: number
  finalRealPurchasingPower: number
  finalLossEuro: number
  finalLossPercent: number
  totalContributions: number
}

function createYearEntry(
  year: number,
  nominalCapital: number,
  inflationRate: number,
  totalContributions: number,
): PurchasingPowerYearEntry {
  const inflationFactor = Math.pow(1 + inflationRate, year)
  const realPurchasingPower = inflationFactor > 0 ? nominalCapital / inflationFactor : nominalCapital
  const cumulativeLossEuro = nominalCapital - realPurchasingPower
  const cumulativeLossPercent = nominalCapital > 0 ? (cumulativeLossEuro / nominalCapital) * 100 : 0

  return {
    year,
    nominalCapital,
    realPurchasingPower,
    cumulativeLossEuro,
    cumulativeLossPercent,
    inflationFactor,
    totalContributions,
  }
}

function isMilestoneYear(year: number, totalYears: number): boolean {
  return (year <= 40 && year % 10 === 0) || year === totalYears
}

export function calculatePurchasingPowerTimeline(
  input: PurchasingPowerTimelineInput,
): PurchasingPowerTimelineResult {
  const years = Math.max(0, Math.floor(input.horizonYears))
  const annualContribution = Math.max(0, input.monthlySavings) * 12 + Math.max(0, input.annualSavings ?? 0)
  const annualReturnRate = input.annualReturnRatePercent / 100
  const inflationRate = input.inflationRatePercent / 100

  let nominalCapital = Math.max(0, input.startingCapital)
  let totalContributions = nominalCapital
  const entries: PurchasingPowerYearEntry[] = []

  for (let year = 1; year <= years; year++) {
    nominalCapital = nominalCapital * (1 + annualReturnRate) + annualContribution
    totalContributions += annualContribution
    entries.push(createYearEntry(year, nominalCapital, inflationRate, totalContributions))
  }

  const milestones = entries.filter(entry => isMilestoneYear(entry.year, years))
  const lastEntry = entries[entries.length - 1]

  return {
    entries,
    milestones,
    finalNominalCapital: lastEntry ? lastEntry.nominalCapital : nominalCapital,
    finalRealPurchasingPower: lastEntry ? lastEntry.realPurchasingPower : nominalCapital,
    finalLossEuro: lastEntry ? lastEntry.cumulativeLossEuro : 0,
    finalLossPercent: lastEntry ? lastEntry.cumulativeLossPercent : 0,
    totalContributions,
  }
}
