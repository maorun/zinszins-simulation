import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { OtherIncomeSourceFormEditor } from './OtherIncomeSourceFormEditor'
import { createDefaultOtherIncomeSource, type OtherIncomeSource } from '@domain/other-income'

function renderEditor(source: OtherIncomeSource, onUpdate = vi.fn()) {
  render(
    <OtherIncomeSourceFormEditor
      editingSource={source}
      isAddingNew={false}
      onUpdate={onUpdate}
      onSave={vi.fn()}
      onCancel={vi.fn()}
    />,
  )
  return onUpdate
}

describe('OtherIncomeSourceFormEditor survivor pension type switch', () => {
  it('adds the survivor pension config with the calculated monthly amount', () => {
    const rental: OtherIncomeSource = { ...createDefaultOtherIncomeSource('rental'), startYear: 2030 }
    const onUpdate = renderEditor(rental)

    fireEvent.change(screen.getByLabelText(/Art der Einkünfte/i), { target: { value: 'survivor_pension' } })

    const updated = onUpdate.mock.lastCall?.[0] as OtherIncomeSource
    expect(updated.type).toBe('survivor_pension')
    expect(updated.survivorPensionConfig).toBeDefined()
    expect(updated.amountType).toBe('gross')
    expect(updated.monthlyAmount).toBeCloseTo(1100, 2)
  })

  it('removes the survivor pension config when the type changes away', () => {
    const survivor = createDefaultOtherIncomeSource('survivor_pension')
    const onUpdate = renderEditor(survivor)

    fireEvent.change(screen.getByLabelText(/Art der Einkünfte/i), { target: { value: 'rental' } })

    const updated = onUpdate.mock.lastCall?.[0] as OtherIncomeSource
    expect(updated.type).toBe('rental')
    expect(updated.survivorPensionConfig).toBeUndefined()
  })
})
