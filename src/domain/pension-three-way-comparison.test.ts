import { describe, it, expect } from 'vitest'
import {
  comparePensionWrappers,
  getDefaultPensionThreeWayInput,
  type PensionThreeWayInput,
} from './pension-three-way-comparison'

describe('comparePensionWrappers', () => {
  it('returns all four pension wrappers with unique ranks 1 to 4', () => {
    const result = comparePensionWrappers(getDefaultPensionThreeWayInput())

    expect(result.wrappers).toHaveLength(4)
    expect(result.wrappers.map(w => w.id)).toEqual(['riester', 'ruerup', 'bav', 'etf'])

    const ranks = result.wrappers.map(w => w.rank).sort((a, b) => a - b)
    expect(ranks).toEqual([1, 2, 3, 4])
    expect(result.byId[result.bestWrapperId].rank).toBe(1)
  })

  it('is deterministic for identical inputs', () => {
    const input = getDefaultPensionThreeWayInput()
    const first = comparePensionWrappers(input)
    const second = comparePensionWrappers(input)

    expect(first).toEqual(second)
  })

  describe('tax bracket impact on net payout and rankings', () => {
    it('favors Rürup over private ETF in high work / low retirement tax bracket', () => {
      const highBracketInput: PensionThreeWayInput = {
        ...getDefaultPensionThreeWayInput(),
        marginalTaxRateWorkPercent: 45,
        marginalTaxRateRetirementPercent: 18,
        bavEmployerMatchPercent: 15,
      }

      const result = comparePensionWrappers(highBracketInput)
      const { ruerup, etf } = result.byId

      expect(ruerup.netOutOfPocketMonthly).toBeLessThan(etf.netOutOfPocketMonthly)
      expect(ruerup.netProfit).toBeGreaterThan(etf.netProfit)
      expect(ruerup.rank).toBeLessThan(etf.rank)
    })

    it('favors private ETF over Rürup in low work / higher retirement tax bracket', () => {
      const lowBracketInput: PensionThreeWayInput = {
        ...getDefaultPensionThreeWayInput(),
        marginalTaxRateWorkPercent: 15,
        marginalTaxRateRetirementPercent: 25,
        riesterKinderzulage: 0,
        bavEmployerMatchPercent: 0,
      }

      const result = comparePensionWrappers(lowBracketInput)
      const { ruerup, etf } = result.byId

      expect(etf.netMonthlyPayout).toBeGreaterThan(ruerup.netMonthlyPayout)
      expect(etf.netProfit).toBeGreaterThan(ruerup.netProfit)
      expect(etf.rank).toBeLessThan(ruerup.rank)
    })
  })

  describe('bAV employer match impact', () => {
    it('improves bAV gross capital, net monthly payout, and rank as employer match rises', () => {
      const baseInput: PensionThreeWayInput = {
        ...getDefaultPensionThreeWayInput(),
        marginalTaxRateWorkPercent: 35,
        marginalTaxRateRetirementPercent: 22,
        riesterKinderzulage: 0,
      }

      const withoutMatch = comparePensionWrappers({ ...baseInput, bavEmployerMatchPercent: 0 })
      const with50Match = comparePensionWrappers({ ...baseInput, bavEmployerMatchPercent: 50 })
      const with100Match = comparePensionWrappers({ ...baseInput, bavEmployerMatchPercent: 100 })

      expect(with50Match.byId.bav.grossRetirementCapital).toBeGreaterThan(
        withoutMatch.byId.bav.grossRetirementCapital,
      )
      expect(with50Match.byId.bav.netMonthlyPayout).toBeGreaterThan(
        withoutMatch.byId.bav.netMonthlyPayout,
      )
      expect(with100Match.byId.bav.netProfit).toBeGreaterThan(with50Match.byId.bav.netProfit)
      expect(with100Match.byId.bav.rank).toBe(1)

      if (withoutMatch.byId.bav.breakEvenAge && with100Match.byId.bav.breakEvenAge) {
        expect(with100Match.byId.bav.breakEvenAge).toBeLessThan(withoutMatch.byId.bav.breakEvenAge)
      }
    })
  })

  describe('Riester allowance impact', () => {
    it('reduces net out-of-pocket cost and improves Riester ranking with higher Kinderzulage', () => {
      const lowTaxInput: PensionThreeWayInput = {
        ...getDefaultPensionThreeWayInput(),
        monthlyGrossContribution: 200,
        marginalTaxRateWorkPercent: 20,
        marginalTaxRateRetirementPercent: 15,
        bavEmployerMatchPercent: 15,
      }

      const noKids = comparePensionWrappers({ ...lowTaxInput, riesterKinderzulage: 0 })
      const threeKids = comparePensionWrappers({ ...lowTaxInput, riesterKinderzulage: 900 })

      expect(threeKids.byId.riester.netOutOfPocketMonthly).toBeLessThan(
        noKids.byId.riester.netOutOfPocketMonthly,
      )
      expect(threeKids.byId.riester.netProfit).toBeGreaterThan(noKids.byId.riester.netProfit)
      expect(threeKids.byId.riester.rank).toBeLessThanOrEqual(noKids.byId.riester.rank)
      expect(threeKids.byId.riester.breakEvenAge).not.toBeNull()
      expect(noKids.byId.riester.breakEvenAge).not.toBeNull()
      expect(threeKids.byId.riester.breakEvenAge!).toBeLessThan(noKids.byId.riester.breakEvenAge!)
    })
  })

  describe('edge cases', () => {
    it('handles zero monthly contribution gracefully', () => {
      const result = comparePensionWrappers({
        ...getDefaultPensionThreeWayInput(),
        monthlyGrossContribution: 0,
      })

      for (const wrapper of result.wrappers) {
        expect(wrapper.netOutOfPocketMonthly).toBe(0)
        expect(wrapper.grossRetirementCapital).toBe(0)
        expect(wrapper.netMonthlyPayout).toBe(0)
      }
    })

    it('handles zero expected return without NaN', () => {
      const result = comparePensionWrappers({
        ...getDefaultPensionThreeWayInput(),
        expectedReturnPercent: 0,
      })

      for (const wrapper of result.wrappers) {
        expect(Number.isFinite(wrapper.grossRetirementCapital)).toBe(true)
        expect(Number.isFinite(wrapper.netMonthlyPayout)).toBe(true)
      }
    })
  })
})
