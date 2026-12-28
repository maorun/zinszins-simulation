/**
 * Shared types for calculation explanations
 */

export interface CalculationStep {
  readonly title: string
  readonly description: string
  readonly calculation: string
  readonly result: string
  readonly backgroundColor: string
  readonly borderColor: string
}

export interface CalculationExplanation {
  readonly title: string
  readonly introduction: string
  readonly steps: readonly CalculationStep[]
  readonly finalResult: {
    readonly title: string
    readonly values: ReadonlyArray<{ readonly label: string; readonly value: string }>
  }
}
