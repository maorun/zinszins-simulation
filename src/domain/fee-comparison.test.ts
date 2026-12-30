import { describe, it, expect } from 'vitest'
import {
  calculateOrderFee,
  calculateCustodyFee,
  compareBrokerFees,
  getDefaultFeeComparisonInput,
  type FeeComparisonInput,
} from './fee-comparison'

describe('fee-comparison', () => {
  describe('calculateOrderFee', () => {
    it('returns 0 when order volume is zero or negative', () => {
      expect(calculateOrderFee(0, { type: 'fixed', value: 5 })).toBe(0)
      expect(calculateOrderFee(-100, { type: 'percentage', value: 1.5, minEuro: 4.9 })).toBe(0)
    })

    it('calculates fixed order fee per execution', () => {
      expect(calculateOrderFee(500, { type: 'fixed', value: 1.5 })).toBe(1.5)
      expect(calculateOrderFee(10000, { type: 'fixed', value: 0 })).toBe(0)
    })

    it('calculates percentage order fee with min and max bounds', () => {
      const config = { type: 'percentage' as const, value: 1.5, minEuro: 4.9, maxEuro: 49.9 }
      // 1.5% of 100 = 1.50 -> clamped to minEuro 4.90
      expect(calculateOrderFee(100, config)).toBeCloseTo(4.9, 2)
      // 1.5% of 500 = 7.50 -> within [4.90, 49.90]
      expect(calculateOrderFee(500, config)).toBeCloseTo(7.5, 2)
      // 1.5% of 10000 = 150 -> clamped to maxEuro 49.90
      expect(calculateOrderFee(10000, config)).toBeCloseTo(49.9, 2)
    })
  })

  describe('calculateCustodyFee', () => {
    it('returns 0 when portfolio value is zero or negative', () => {
      expect(calculateCustodyFee(0, { type: 'fixed', value: 50 })).toBe(0)
      expect(calculateCustodyFee(-1000, { type: 'percentage', value: 0.25 })).toBe(0)
    })

    it('calculates fixed and percentage annual custody fees', () => {
      expect(calculateCustodyFee(25000, { type: 'fixed', value: 45 })).toBe(45)
      expect(calculateCustodyFee(20000, { type: 'percentage', value: 0.25 })).toBeCloseTo(50, 2)
    })
  })

  describe('TER compounding', () => {
    it('matches gross wealth exactly when all fees are zero', () => {
      const input: FeeComparisonInput = {
        years: 10,
        initialCapital: 10000,
        monthlySavingsRate: 200,
        grossReturnPercent: 7,
        highFeeProfile: {
          name: 'Zero Fee A',
          terPercent: 0,
          custodyFee: { type: 'fixed', value: 0 },
          orderFee: { type: 'fixed', value: 0 },
        },
        lowCostBaseline: {
          name: 'Zero Fee B',
          terPercent: 0,
          custodyFee: { type: 'fixed', value: 0 },
          orderFee: { type: 'fixed', value: 0 },
        },
      }

      const result = compareBrokerFees(input)
      expect(result.highFee.netTerminalWealth).toBeCloseTo(result.highFee.grossTerminalWealth, 6)
      expect(result.highFee.totalFeesPaid).toBe(0)
      expect(result.highFee.feeDragEuro).toBeCloseTo(0, 6)
      expect(result.netWealthDifferenceEuro).toBeCloseTo(0, 6)
    })

    it('compounds ongoing TER accurately over 1 year and multiple years', () => {
      const input: FeeComparisonInput = {
        years: 1,
        initialCapital: 10000,
        monthlySavingsRate: 0,
        grossReturnPercent: 10,
        highFeeProfile: {
          name: 'High TER',
          terPercent: 2,
          custodyFee: { type: 'fixed', value: 0 },
          orderFee: { type: 'fixed', value: 0 },
        },
        lowCostBaseline: {
          name: 'Low TER',
          terPercent: 0.2,
          custodyFee: { type: 'fixed', value: 0 },
          orderFee: { type: 'fixed', value: 0 },
        },
      }

      const result = compareBrokerFees(input)
      // 10,000 * 1.10 = 11,000 gross
      expect(result.highFee.grossTerminalWealth).toBeCloseTo(11000, 2)
      // 10,000 * 1.10 * (1 - 0.02) = 10,780
      expect(result.highFee.netTerminalWealth).toBeCloseTo(10780, 2)
      // 10,000 * 1.10 * (1 - 0.002) = 10,978
      expect(result.lowCost.netTerminalWealth).toBeCloseTo(10978, 2)
      expect(result.highFee.feeDragEuro).toBeCloseTo(220, 2)
      expect(result.highFee.feeDragPercent).toBeCloseTo(2, 2)
    })

    it('amplifies TER fee drag over long horizons due to lost compound interest', () => {
      const input: FeeComparisonInput = {
        years: 25,
        initialCapital: 10000,
        monthlySavingsRate: 500,
        grossReturnPercent: 7,
        highFeeProfile: {
          name: '1.5% TER',
          terPercent: 1.5,
          custodyFee: { type: 'fixed', value: 0 },
          orderFee: { type: 'fixed', value: 0 },
        },
        lowCostBaseline: {
          name: '0.2% TER',
          terPercent: 0.2,
          custodyFee: { type: 'fixed', value: 0 },
          orderFee: { type: 'fixed', value: 0 },
        },
      }

      const result = compareBrokerFees(input)
      // Fee drag includes foregone compound interest, so it exceeds direct fees paid
      expect(result.highFee.feeDragEuro).toBeGreaterThan(result.highFee.totalTerFees)
      expect(result.lowCost.netTerminalWealth).toBeGreaterThan(result.highFee.netTerminalWealth)
    })
  })

  describe('Order fee and custody fee deductions', () => {
    it('deducts order fees on initial capital and monthly savings installments', () => {
      const input: FeeComparisonInput = {
        years: 2,
        initialCapital: 1000,
        monthlySavingsRate: 100,
        grossReturnPercent: 0,
        highFeeProfile: {
          name: 'Fixed Order Fee',
          terPercent: 0,
          custodyFee: { type: 'fixed', value: 0 },
          orderFee: { type: 'fixed', value: 2 },
        },
        lowCostBaseline: {
          name: 'Free Orders',
          terPercent: 0,
          custodyFee: { type: 'fixed', value: 0 },
          orderFee: { type: 'fixed', value: 0 },
        },
      }

      const result = compareBrokerFees(input)
      // 1 initial order + 24 monthly orders = 25 orders * 2 EUR = 50 EUR
      expect(result.highFee.totalOrderFees).toBeCloseTo(50, 2)
      // Total contributions = 1000 + 24 * 100 = 3400; net = 3350 at 0% return
      expect(result.highFee.netTerminalWealth).toBeCloseTo(3350, 2)
      expect(result.lowCost.netTerminalWealth).toBeCloseTo(3400, 2)
    })

    it('deducts fixed and percentage custody fees annually', () => {
      const fixedCustodyInput: FeeComparisonInput = {
        years: 3,
        initialCapital: 10000,
        monthlySavingsRate: 0,
        grossReturnPercent: 0,
        highFeeProfile: {
          name: 'Fixed Custody',
          terPercent: 0,
          custodyFee: { type: 'fixed', value: 50 },
          orderFee: { type: 'fixed', value: 0 },
        },
        lowCostBaseline: {
          name: 'Percentage Custody',
          terPercent: 0,
          custodyFee: { type: 'percentage', value: 1 },
          orderFee: { type: 'fixed', value: 0 },
        },
      }

      const result = compareBrokerFees(fixedCustodyInput)
      expect(result.highFee.totalCustodyFees).toBeCloseTo(150, 2)
      expect(result.highFee.netTerminalWealth).toBeCloseTo(9850, 2)
      // 10000 * 0.99^3 = 9702.99 -> custody fees = 297.01
      expect(result.lowCost.netTerminalWealth).toBeCloseTo(9702.99, 2)
      expect(result.lowCost.totalCustodyFees).toBeCloseTo(297.01, 2)
    })
  })

  describe('Comparison deltas and yearly breakdown', () => {
    it('computes consistent comparison deltas and yearly breakdown for default input', () => {
      const input = getDefaultFeeComparisonInput()
      const result = compareBrokerFees(input)

      expect(result.yearlyBreakdown).toHaveLength(input.years)
      expect(result.lowCost.netTerminalWealth).toBeGreaterThan(result.highFee.netTerminalWealth)
      expect(result.netWealthDifferenceEuro).toBeCloseTo(
        result.lowCost.netTerminalWealth - result.highFee.netTerminalWealth,
        6,
      )
      expect(result.feeSavingsEuro).toBeCloseTo(
        result.highFee.totalFeesPaid - result.lowCost.totalFeesPaid,
        6,
      )
      expect(result.feeDragReductionEuro).toBeCloseTo(
        result.highFee.feeDragEuro - result.lowCost.feeDragEuro,
        6,
      )

      const lastYear = result.yearlyBreakdown[result.yearlyBreakdown.length - 1]
      expect(lastYear.year).toBe(input.years)
      expect(lastYear.grossWealth).toBeCloseTo(result.highFee.grossTerminalWealth, 6)
      expect(lastYear.highFeeNetWealth).toBeCloseTo(result.highFee.netTerminalWealth, 6)
      expect(lastYear.lowCostNetWealth).toBeCloseTo(result.lowCost.netTerminalWealth, 6)
      expect(lastYear.netWealthDifference).toBeCloseTo(result.netWealthDifferenceEuro, 6)
    })
  })
})
