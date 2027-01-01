export type KirchensteuerStateCode =
  | 'bw'
  | 'by'
  | 'be'
  | 'hh'
  | 'he'
  | 'nw'
  | 'sl'
  | 'sn'

export interface KirchensteuerStateRule {
  code: KirchensteuerStateCode
  label: string
  kirchensteuerRatePercent: 8 | 9
  kappungRatePercent: number | null
}

export const KIRCHENSTEUER_STATE_RULES: Record<KirchensteuerStateCode, KirchensteuerStateRule> = {
  bw: { code: 'bw', label: 'Baden-Württemberg (8 %, Kappung 2,75 %)', kirchensteuerRatePercent: 8, kappungRatePercent: 2.75 },
  be: { code: 'be', label: 'Berlin (9 %, Kappung 3,0 %)', kirchensteuerRatePercent: 9, kappungRatePercent: 3.0 },
  hh: { code: 'hh', label: 'Hamburg (9 %, Kappung 3,0 %)', kirchensteuerRatePercent: 9, kappungRatePercent: 3.0 },
  nw: { code: 'nw', label: 'Nordrhein-Westfalen (9 %, Kappung 3,5 %)', kirchensteuerRatePercent: 9, kappungRatePercent: 3.5 },
  he: { code: 'he', label: 'Hessen (9 %, Kappung 3,5 %)', kirchensteuerRatePercent: 9, kappungRatePercent: 3.5 },
  sn: { code: 'sn', label: 'Sachsen (9 %, Kappung 3,5 %)', kirchensteuerRatePercent: 9, kappungRatePercent: 3.5 },
  sl: { code: 'sl', label: 'Saarland (9 %, Kappung 4,0 %)', kirchensteuerRatePercent: 9, kappungRatePercent: 4.0 },
  by: { code: 'by', label: 'Bayern (8 %, keine Kappung)', kirchensteuerRatePercent: 8, kappungRatePercent: null },
}

export interface KirchensteuerKappungInput {
  stateCode: KirchensteuerStateCode
  taxableIncome: number
  incomeTax: number
}

export interface KirchensteuerKappungResult {
  stateLabel: string
  kirchensteuerRatePercent: 8 | 9
  kappungRatePercent: number | null
  uncappedKirchensteuer: number
  cappedLimit: number | null
  effectiveKirchensteuer: number
  kappungApplied: boolean
  kappungSavings: number
  effectiveRateOnIncomePercent: number
}

export function createDefaultKirchensteuerKappungInput(): KirchensteuerKappungInput {
  return {
    stateCode: 'nw',
    taxableIncome: 300_000,
    incomeTax: 120_000,
  }
}

export function calculateKirchensteuerKappung(
  input: KirchensteuerKappungInput,
): KirchensteuerKappungResult {
  const rule = KIRCHENSTEUER_STATE_RULES[input.stateCode]
  const taxableIncome = Math.max(0, input.taxableIncome)
  const incomeTax = Math.max(0, input.incomeTax)

  const uncappedKirchensteuer = incomeTax * (rule.kirchensteuerRatePercent / 100)
  const cappedLimit = rule.kappungRatePercent !== null ? taxableIncome * (rule.kappungRatePercent / 100) : null

  const effectiveKirchensteuer =
    cappedLimit !== null ? Math.min(uncappedKirchensteuer, cappedLimit) : uncappedKirchensteuer
  const kappungApplied = cappedLimit !== null && uncappedKirchensteuer > cappedLimit
  const kappungSavings = Math.max(0, uncappedKirchensteuer - effectiveKirchensteuer)
  const effectiveRateOnIncomePercent = taxableIncome > 0 ? (effectiveKirchensteuer / taxableIncome) * 100 : 0

  return {
    stateLabel: rule.label,
    kirchensteuerRatePercent: rule.kirchensteuerRatePercent,
    kappungRatePercent: rule.kappungRatePercent,
    uncappedKirchensteuer,
    cappedLimit,
    effectiveKirchensteuer,
    kappungApplied,
    kappungSavings,
    effectiveRateOnIncomePercent,
  }
}
