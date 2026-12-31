import { describe, it, expect } from 'vitest'
import { describeGrundfreibetrag } from './grundfreibetrag-text'
import { LATEST_TAX_YEAR } from '@domain/tax-years'

describe('describeGrundfreibetrag', () => {
  it('names the official mode and the value of the latest tax year for a couple', () => {
    const text = describeGrundfreibetrag({ grundfreibetragBetrag: 11604, grundfreibetragManuell: false, planningMode: 'couple' })

    expect(text).toContain('Offizieller Wert je Steuerjahr')
    expect(text).toContain(String(LATEST_TAX_YEAR))
    expect(text).toContain('24.696')
    expect(text).not.toContain('11.604')
  })

  it('shows the manual amount in the manual mode', () => {
    const text = describeGrundfreibetrag({ grundfreibetragBetrag: 15000, grundfreibetragManuell: true, planningMode: 'individual' })

    expect(text).toContain('15.000')
    expect(text).toContain('manueller Wert')
  })
})
