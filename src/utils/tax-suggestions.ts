/**
 * Rule-based tax optimization suggestions (German tax law only).
 *
 * The function reads the Freistellungsauftrag configuration and returns a
 * deterministic list of suggestions. No machine learning is used.
 */
import { optimizeFreistellungsauftrag, type BankAccount } from '@domain/freistellungsauftrag-optimization'

export type TaxSuggestionId = 'unused-freibetrag' | 'redistribute-freistellungsauftrag'

export interface TaxSuggestion {
  id: TaxSuggestionId
  title: string
  action: string
  /** Estimated tax saving per year in € (always above 0) */
  estimatedSaving: number
}

export interface TaxSuggestionInput {
  /** Total Sparerpauschbetrag in € (1000 single, 2000 couple) */
  totalFreibetrag: number
  accounts: BankAccount[]
  /** Tax rate in percent, e.g. 26.375 */
  steuerlast: number
  /** Teilfreistellungsquote in percent, e.g. 30 */
  teilfreistellungsquote: number
}

const EPSILON = 0.005

function safe(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}

function roundCents(value: number): number {
  return Math.round(value * 100) / 100
}

function sanitizeAccounts(accounts: BankAccount[]): BankAccount[] {
  return accounts.map(a => ({
    ...a,
    expectedCapitalGains: safe(a.expectedCapitalGains),
    assignedFreibetrag: safe(a.assignedFreibetrag),
  }))
}

function formatEuro(value: number): string {
  return value.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function taxableGains(account: BankAccount, quote: number): number {
  return safe(account.expectedCapitalGains) * (1 - quote)
}

function shelteredGains(account: BankAccount, quote: number): number {
  return Math.min(safe(account.assignedFreibetrag), taxableGains(account, quote))
}

function sumBy(accounts: BankAccount[], fn: (account: BankAccount) => number): number {
  return accounts.reduce((sum, account) => sum + fn(account), 0)
}

function buildUnusedSuggestion(
  input: TaxSuggestionInput,
  rate: number,
  quote: number,
): { suggestion: TaxSuggestion | null; saving: number } {
  const assigned = sumBy(input.accounts, a => safe(a.assignedFreibetrag))
  const unassigned = Math.max(0, safe(input.totalFreibetrag) - assigned)
  const uncovered = sumBy(input.accounts, a => Math.max(0, taxableGains(a, quote) - safe(a.assignedFreibetrag)))
  const usable = Math.min(unassigned, uncovered)
  const saving = usable * rate
  if (saving <= EPSILON) return { suggestion: null, saving: 0 }
  return {
    saving,
    suggestion: {
      id: 'unused-freibetrag',
      title: 'Ungenutzten Sparerpauschbetrag zuweisen',
      action: `Weisen Sie ${formatEuro(usable)} € Freistellungsauftrag zusätzlich zu, um Steuern auf bestehende Kapitalerträge zu vermeiden.`,
      estimatedSaving: saving,
    },
  }
}

function buildRedistributeSuggestion(
  input: TaxSuggestionInput,
  rate: number,
  quote: number,
  alreadyCounted: number,
): TaxSuggestion | null {
  const current = sumBy(input.accounts, a => shelteredGains(a, quote)) * rate
  const optimal = optimizeFreistellungsauftrag(
    { totalFreibetrag: safe(input.totalFreibetrag), accounts: input.accounts },
    rate,
    quote,
  ).totalTaxSaved
  const saving = optimal - current - alreadyCounted
  if (saving <= EPSILON) return null
  return {
    id: 'redistribute-freistellungsauftrag',
    title: 'Freistellungsaufträge umverteilen',
    action:
      'Verschieben Sie Freistellungsaufträge zu den Konten mit den höchsten steuerpflichtigen Erträgen ' +
      '(Konten mit ungenutztem Auftrag verkleinern).',
    estimatedSaving: saving,
  }
}

/**
 * Returns all applicable suggestions, sorted by estimated saving (descending).
 * Returns an empty list when nothing can be saved.
 */
export function getTaxSuggestions(input: TaxSuggestionInput): TaxSuggestion[] {
  if (input.accounts.length === 0) return []
  const rate = Math.min(safe(input.steuerlast) / 100, 1)
  const quote = Math.min(safe(input.teilfreistellungsquote) / 100, 1)
  const clean: TaxSuggestionInput = { ...input, accounts: sanitizeAccounts(input.accounts) }

  const unused = buildUnusedSuggestion(clean, rate, quote)
  const redistribute = buildRedistributeSuggestion(clean, rate, quote, unused.saving)

  return [unused.suggestion, redistribute]
    .filter((s): s is TaxSuggestion => s !== null)
    .map(s => ({ ...s, estimatedSaving: roundCents(s.estimatedSaving) }))
    .filter(s => s.estimatedSaving > 0)
    .sort((a, b) => b.estimatedSaving - a.estimatedSaving)
}
