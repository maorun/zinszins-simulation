import { describe, it, expect } from 'vitest'
import {
  StatutoryPensionConfig,
  CoupleStatutoryPensionConfig,
  calculateBesteuerungsanteil,
  calculateRentenfreibetrag,
  calculateStatutoryPensionForYear,
  calculateStatutoryPension,
  calculateCoupleStatutoryPension,
  createDefaultStatutoryPensionConfig,
  createDefaultCoupleStatutoryPensionConfig,
  calculatePensionStartYear,
  calculateCoupleRetirementStartYear,
  calculateRetirementStartYear,
  estimateMonthlyPensionFromTaxReturn,
  estimateTaxablePercentageFromTaxReturn,
  convertLegacyToCoupleConfig,
} from './statutory-pension'

describe('statutory-pension', () => {
  describe('createDefaultStatutoryPensionConfig', () => {
    it('should create a default configuration', () => {
      const config = createDefaultStatutoryPensionConfig()

      expect(config.enabled).toBe(true)
      expect(config.startYear).toBe(2041)
      expect(config.monthlyAmount).toBe(1500)
      expect(config.annualIncreaseRate).toBe(1.0)
      expect(config.taxablePercentage).toBe(91.5) // § 22 EStG Besteuerungsanteil for 2041
      expect(config.retirementAge).toBe(67)
    })
  })

  describe('calculateBesteuerungsanteil', () => {
    it('should return 50% for start years up to 2005', () => {
      expect(calculateBesteuerungsanteil(2000)).toBe(50)
      expect(calculateBesteuerungsanteil(2005)).toBe(50)
    })

    it('should increase by 2 percentage points per year from 2006 to 2020', () => {
      expect(calculateBesteuerungsanteil(2006)).toBe(52)
      expect(calculateBesteuerungsanteil(2015)).toBe(70)
      expect(calculateBesteuerungsanteil(2020)).toBe(80)
    })

    it('should increase by 1 percentage point per year in 2021 and 2022', () => {
      expect(calculateBesteuerungsanteil(2021)).toBe(81)
      expect(calculateBesteuerungsanteil(2022)).toBe(82)
    })

    it('should return 82.5% for start in 2023 and 83.5% for start in 2025 (Wachstumschancengesetz)', () => {
      expect(calculateBesteuerungsanteil(2023)).toBe(82.5)
      expect(calculateBesteuerungsanteil(2024)).toBe(83)
      expect(calculateBesteuerungsanteil(2025)).toBe(83.5)
      expect(calculateBesteuerungsanteil(2041)).toBe(91.5)
      expect(calculateBesteuerungsanteil(2057)).toBe(99.5)
    })

    it('should return 100% for start years 2058 and later', () => {
      expect(calculateBesteuerungsanteil(2058)).toBe(100)
      expect(calculateBesteuerungsanteil(2065)).toBe(100)
    })
  })

  describe('calculateRentenfreibetrag', () => {
    it('should calculate the fixed tax-free amount in EUR', () => {
      expect(calculateRentenfreibetrag(12000, 82.5)).toBeCloseTo(2100, 2)
      expect(calculateRentenfreibetrag(12240, 82.5)).toBeCloseTo(2142, 2)
      expect(calculateRentenfreibetrag(12000, 100)).toBe(0)
    })
  })

  describe('calculatePensionStartYear', () => {
    it('should calculate start year from birth year and retirement age', () => {
      expect(calculatePensionStartYear(1974)).toBe(2041) // 1974 + 67 = 2041
      expect(calculatePensionStartYear(1980, 65)).toBe(2045) // 1980 + 65 = 2045
    })
  })

  describe('calculateCoupleRetirementStartYear', () => {
    it('should return the earlier retirement year for couples', () => {
      // Person 1: 1974 + 67 = 2041, Person 2: 1976 + 67 = 2043
      expect(calculateCoupleRetirementStartYear(1974, 1976)).toBe(2041)

      // Person 1: 1980 + 65 = 2045, Person 2: 1978 + 67 = 2045
      expect(calculateCoupleRetirementStartYear(1980, 1978, 65, 67)).toBe(2045)

      // Person 1: 1985 + 67 = 2052, Person 2: 1982 + 65 = 2047
      expect(calculateCoupleRetirementStartYear(1985, 1982, 67, 65)).toBe(2047)
    })

    it('should handle different retirement ages for each person', () => {
      // Person 1: 1970 + 65 = 2035, Person 2: 1975 + 67 = 2042
      expect(calculateCoupleRetirementStartYear(1970, 1975, 65, 67)).toBe(2035)

      // Person 1: 1980 + 67 = 2047, Person 2: 1978 + 63 = 2041
      expect(calculateCoupleRetirementStartYear(1980, 1978, 67, 63)).toBe(2041)
    })
  })

  describe('calculateRetirementStartYear', () => {
    it('should handle individual planning mode', () => {
      expect(calculateRetirementStartYear('individual', 1974)).toBe(2041)
      expect(calculateRetirementStartYear('individual', 1980, undefined, 65)).toBe(2045)
      expect(calculateRetirementStartYear('individual')).toBe(null)
    })

    it('should handle couple planning mode', () => {
      expect(calculateRetirementStartYear('couple', 1974, 1976)).toBe(2041)
      expect(calculateRetirementStartYear('couple', 1980, 1978, 65, 67)).toBe(2045)
      expect(calculateRetirementStartYear('couple', 1974)).toBe(null) // Missing spouse birth year
      expect(calculateRetirementStartYear('couple')).toBe(null) // Missing both birth years
    })

    it('should handle custom retirement ages', () => {
      expect(calculateRetirementStartYear('individual', 1974, undefined, 65)).toBe(2039)
      expect(calculateRetirementStartYear('couple', 1974, 1976, 65, 67)).toBe(2039)
    })
  })

  describe('estimateMonthlyPensionFromTaxReturn', () => {
    it('should calculate monthly pension from annual amount', () => {
      const taxReturnData = {
        taxYear: 2023,
        annualPensionReceived: 18000,
        taxablePortion: 14400,
      }

      expect(estimateMonthlyPensionFromTaxReturn(taxReturnData)).toBe(1500)
    })
  })

  describe('estimateTaxablePercentageFromTaxReturn', () => {
    it('should calculate taxable percentage from tax return data', () => {
      const taxReturnData = {
        taxYear: 2023,
        annualPensionReceived: 18000,
        taxablePortion: 14400,
      }

      expect(estimateTaxablePercentageFromTaxReturn(taxReturnData)).toBe(80)
    })

    it('should return default percentage when annual pension is zero', () => {
      const taxReturnData = {
        taxYear: 2023,
        annualPensionReceived: 0,
        taxablePortion: 0,
      }

      expect(estimateTaxablePercentageFromTaxReturn(taxReturnData)).toBe(80)
    })
  })

  describe('calculateStatutoryPensionForYear', () => {
    const baseConfig: StatutoryPensionConfig = {
      enabled: true,
      startYear: 2041,
      monthlyAmount: 1500,
      annualIncreaseRate: 1.0,
      taxablePercentage: 80,
    }

    it('should return zero values when pension is disabled', () => {
      const config = { ...baseConfig, enabled: false }
      const result = calculateStatutoryPensionForYear(config, 2041)

      expect(result.grossAnnualAmount).toBe(0)
      expect(result.grossMonthlyAmount).toBe(0)
      expect(result.taxableAmount).toBe(0)
      expect(result.incomeTax).toBe(0)
      expect(result.netAnnualAmount).toBe(0)
    })

    it('should return zero values before start year', () => {
      const result = calculateStatutoryPensionForYear(baseConfig, 2040)

      expect(result.grossAnnualAmount).toBe(0)
      expect(result.grossMonthlyAmount).toBe(0)
      expect(result.taxableAmount).toBe(0)
      expect(result.incomeTax).toBe(0)
      expect(result.netAnnualAmount).toBe(0)
    })

    it('should calculate pension for the start year without increases', () => {
      const result = calculateStatutoryPensionForYear(baseConfig, 2041)

      expect(result.grossAnnualAmount).toBe(18000) // 1500 * 12
      expect(result.grossMonthlyAmount).toBe(1500)
      expect(result.taxableAmount).toBe(14400) // 18000 * 0.8
      expect(result.incomeTax).toBe(0) // No income tax rate provided
      expect(result.netAnnualAmount).toBe(18000)
      expect(result.adjustmentFactor).toBe(1)
    })

    it('should apply annual increases correctly with fixed Rentenfreibetrag', () => {
      const result = calculateStatutoryPensionForYear(baseConfig, 2043) // 2 years after start

      const expectedAdjustment = Math.pow(1.01, 2) // 1.01^2 = 1.0201
      const expectedMonthly = 1500 * expectedAdjustment // ~1530.15
      const expectedAnnual = expectedMonthly * 12 // ~18361.8
      // Fixed Rentenfreibetrag is determined in year after start (2042): 18000 * 1.01 * 0.2 = 3636
      const expectedRentenfreibetrag = 18000 * 1.01 * 0.2

      expect(result.grossAnnualAmount).toBeCloseTo(expectedAnnual, 2)
      expect(result.grossMonthlyAmount).toBeCloseTo(expectedMonthly, 2)
      expect(result.rentenfreibetrag).toBeCloseTo(expectedRentenfreibetrag, 2)
      expect(result.taxableAmount).toBeCloseTo(expectedAnnual - expectedRentenfreibetrag, 2)
      expect(result.adjustmentFactor).toBeCloseTo(expectedAdjustment, 4)
    })

    it('should raise the taxable part by the full 2% pension increase after Rentenfreibetrag is fixed', () => {
      const config2023: StatutoryPensionConfig = {
        enabled: true,
        startYear: 2023,
        monthlyAmount: 1000, // 12,000 EUR/year
        annualIncreaseRate: 2.0, // 2% annual increase
        taxablePercentage: calculateBesteuerungsanteil(2023), // 82.5%
      }

      const result2023 = calculateStatutoryPensionForYear(config2023, 2023)
      const result2024 = calculateStatutoryPensionForYear(config2023, 2024)
      const result2025 = calculateStatutoryPensionForYear(config2023, 2025)

      // 2023 (start year): 82.5% of 12,000 = 9,900
      expect(result2023.taxableAmount).toBeCloseTo(9900, 2)

      // 2024 (year after start): gross = 12,240, fixed Rentenfreibetrag = 12,240 * 17.5% = 2,142
      expect(result2024.grossAnnualAmount).toBeCloseTo(12240, 2)
      expect(result2024.rentenfreibetrag).toBeCloseTo(2142, 2)
      expect(result2024.taxableAmount).toBeCloseTo(10098, 2)

      // 2025 (2% increase over 2024): gross increases by 244.80 EUR, Rentenfreibetrag stays 2,142 EUR
      // Taxable amount must increase by the full 244.80 EUR
      const grossIncrease2025 = result2025.grossAnnualAmount - result2024.grossAnnualAmount
      const taxableIncrease2025 = result2025.taxableAmount - result2024.taxableAmount
      expect(result2025.rentenfreibetrag).toBeCloseTo(2142, 2)
      expect(grossIncrease2025).toBeCloseTo(244.8, 2)
      expect(taxableIncrease2025).toBeCloseTo(grossIncrease2025, 2)
    })

    it('should support manual override of taxablePercentage while keeping fixed Rentenfreibetrag', () => {
      const manualConfig: StatutoryPensionConfig = {
        enabled: true,
        startYear: 2025,
        monthlyAmount: 1000,
        annualIncreaseRate: 2.0,
        taxablePercentage: 75, // Manual override instead of 83.5%
        isTaxablePercentageManual: true,
      }

      const result2026 = calculateStatutoryPensionForYear(manualConfig, 2026)
      const result2027 = calculateStatutoryPensionForYear(manualConfig, 2027)

      expect(result2026.rentenfreibetrag).toBeCloseTo(12000 * 1.02 * 0.25, 2)
      expect(result2027.rentenfreibetrag).toBeCloseTo(result2026.rentenfreibetrag, 2)
      expect(result2027.taxableAmount - result2026.taxableAmount).toBeCloseTo(
        result2027.grossAnnualAmount - result2026.grossAnnualAmount,
        2,
      )
    })

    it('should calculate income tax correctly', () => {
      const incomeTaxRate = 25 // 25%
      const grundfreibetrag = 10000 // €10,000 basic allowance

      const result = calculateStatutoryPensionForYear(baseConfig, 2041, incomeTaxRate, grundfreibetrag)

      const taxableAmount = 14400 // 18000 * 0.8
      const taxableAboveAllowance = taxableAmount - grundfreibetrag // 14400 - 10000 = 4400
      const expectedTax = taxableAboveAllowance * 0.25 // 4400 * 0.25 = 1100

      expect(result.incomeTax).toBe(expectedTax)
      expect(result.netAnnualAmount).toBe(18000 - expectedTax) // 18000 - 1100 = 16900
    })

    it('should not apply tax when taxable amount is below grundfreibetrag', () => {
      const incomeTaxRate = 25
      const grundfreibetrag = 20000 // Higher than taxable amount

      const result = calculateStatutoryPensionForYear(baseConfig, 2041, incomeTaxRate, grundfreibetrag)

      expect(result.incomeTax).toBe(0)
      expect(result.netAnnualAmount).toBe(18000)
    })
  })

  describe('calculateStatutoryPension', () => {
    const baseConfig: StatutoryPensionConfig = {
      enabled: true,
      startYear: 2041,
      monthlyAmount: 1500,
      annualIncreaseRate: 1.0,
      taxablePercentage: 80,
    }

    it('should calculate pension for multiple years', () => {
      const result = calculateStatutoryPension(baseConfig, 2040, 2043)

      expect(Object.keys(result)).toHaveLength(4)
      expect(result[2040].grossAnnualAmount).toBe(0) // Before start year
      expect(result[2041].grossAnnualAmount).toBe(18000) // Start year
      expect(result[2042].grossAnnualAmount).toBeCloseTo(18180, 2) // 1% increase
      expect(result[2043].grossAnnualAmount).toBeCloseTo(18361.8, 2) // 2% total increase
    })

    it('should apply different grundfreibetrag per year', () => {
      const grundfreibetragPerYear = {
        2041: 10000,
        2042: 10500,
        2043: 11000,
      }
      const incomeTaxRate = 25

      const result = calculateStatutoryPension(baseConfig, 2041, 2043, incomeTaxRate, grundfreibetragPerYear)

      // 2041: taxable 14400, above allowance 4400, tax 1100
      expect(result[2041].incomeTax).toBe(1100)

      // 2042: taxable 14544, above allowance 4044, tax 1011
      expect(result[2042].incomeTax).toBeCloseTo(1011, 0)

      // 2043: gross 18361.80, fixed Rentenfreibetrag 3636, taxable 14725.80, above allowance 3725.80, tax 931.45
      expect(result[2043].incomeTax).toBeCloseTo(931.45, 2)
    })

    it('should handle disabled pension correctly', () => {
      const config = { ...baseConfig, enabled: false }
      const result = calculateStatutoryPension(config, 2041, 2043)

      Object.values(result).forEach(yearResult => {
        expect(yearResult.grossAnnualAmount).toBe(0)
        expect(yearResult.netAnnualAmount).toBe(0)
      })
    })
  })

  describe('integration with tax return data', () => {
    it('should work with complete tax return configuration', () => {
      const config: StatutoryPensionConfig = {
        enabled: true,
        startYear: 2041,
        monthlyAmount: 1600, // Will be overridden by tax return data
        annualIncreaseRate: 1.2,
        taxablePercentage: 75, // Will be overridden by tax return data
        birthYear: 1974,
        retirementAge: 67,
        taxReturnData: {
          taxYear: 2023,
          annualPensionReceived: 19200,
          taxablePortion: 15360,
        },
      }

      // Estimate values from tax return
      const estimatedMonthly = estimateMonthlyPensionFromTaxReturn(config.taxReturnData!)
      const estimatedTaxablePercentage = estimateTaxablePercentageFromTaxReturn(config.taxReturnData!)

      expect(estimatedMonthly).toBe(1600)
      expect(estimatedTaxablePercentage).toBe(80)

      // Use estimated values in calculation
      const adjustedConfig = {
        ...config,
        monthlyAmount: estimatedMonthly,
        taxablePercentage: estimatedTaxablePercentage,
      }

      const result = calculateStatutoryPensionForYear(adjustedConfig, 2041)
      expect(result.grossAnnualAmount).toBe(19200)
      expect(result.taxableAmount).toBe(15360)
    })
  })
})

describe('Couple Statutory Pension Calculations', () => {
  it('should create default couple configuration', () => {
    const config = createDefaultCoupleStatutoryPensionConfig()

    expect(config.enabled).toBe(false)
    expect(config.planningMode).toBe('couple')
    expect(config.couple).toBeDefined()
    expect(config.couple!.person1.personId).toBe(1)
    expect(config.couple!.person2.personId).toBe(2)
    expect(config.couple!.person1.personName).toBe('Person 1')
    expect(config.couple!.person2.personName).toBe('Person 2')
  })

  it('should calculate couple pension with different amounts and start years', () => {
    const config: CoupleStatutoryPensionConfig = {
      enabled: true,
      planningMode: 'couple',
      couple: {
        person1: {
          ...createDefaultStatutoryPensionConfig(),
          enabled: true,
          startYear: 2041,
          monthlyAmount: 1500, // €1500/month = €18000/year
          personId: 1,
          personName: 'Person 1',
        },
        person2: {
          ...createDefaultStatutoryPensionConfig(),
          enabled: true,
          startYear: 2043, // Starts 2 years later
          monthlyAmount: 1200, // €1200/month = €14400/year
          personId: 2,
          personName: 'Person 2',
        },
      },
    }

    const result = calculateCoupleStatutoryPension(config, 2041, 2044)

    // 2041: Only person1 gets pension
    expect(result[2041].person1).toBeDefined()
    expect(result[2041].person2).toBeUndefined()
    expect(result[2041].person1!.grossAnnualAmount).toBe(18000)
    expect(result[2041].combined.grossAnnualAmount).toBe(18000)

    // 2042: Only person1 gets pension
    expect(result[2042].person1).toBeDefined()
    expect(result[2042].person2).toBeUndefined()
    expect(result[2042].combined.grossAnnualAmount).toBe(result[2042].person1!.grossAnnualAmount)

    // 2043: Both get pension
    expect(result[2043].person1).toBeDefined()
    expect(result[2043].person2).toBeDefined()
    expect(result[2043].person2!.grossAnnualAmount).toBe(14400)
    expect(result[2043].combined.grossAnnualAmount).toBe(
      result[2043].person1!.grossAnnualAmount + result[2043].person2!.grossAnnualAmount,
    )

    // 2044: Both get pension with annual increases
    expect(result[2044].person1).toBeDefined()
    expect(result[2044].person2).toBeDefined()
    expect(result[2044].combined.grossAnnualAmount).toBeGreaterThan(result[2043].combined.grossAnnualAmount)
  })

  it('should handle individual planning mode within couple config', () => {
    const config: CoupleStatutoryPensionConfig = {
      enabled: true,
      planningMode: 'individual',
      individual: {
        ...createDefaultStatutoryPensionConfig(),
        enabled: true,
        startYear: 2041,
        monthlyAmount: 1500,
      },
    }

    const result = calculateCoupleStatutoryPension(config, 2041, 2042)

    expect(result[2041].person1).toBeUndefined()
    expect(result[2041].person2).toBeUndefined()
    expect(result[2041].combined.grossAnnualAmount).toBe(18000)
  })

  it('should handle disabled couple pension', () => {
    const config: CoupleStatutoryPensionConfig = {
      enabled: false,
      planningMode: 'couple',
      couple: {
        person1: {
          ...createDefaultStatutoryPensionConfig(),
          enabled: true, // Individual configs enabled, but overall disabled
          personId: 1,
        },
        person2: {
          ...createDefaultStatutoryPensionConfig(),
          enabled: true,
          personId: 2,
        },
      },
    }

    const result = calculateCoupleStatutoryPension(config, 2041, 2042)

    expect(result[2041].person1).toBeUndefined()
    expect(result[2041].person2).toBeUndefined()
    expect(result[2041].combined.grossAnnualAmount).toBe(0)
  })

  it('should convert legacy config to couple config for individual mode', () => {
    const legacyConfig: StatutoryPensionConfig = {
      enabled: true,
      startYear: 2041,
      monthlyAmount: 1500,
      annualIncreaseRate: 1.0,
      taxablePercentage: 80,
    }

    const coupleConfig = convertLegacyToCoupleConfig(legacyConfig, 'individual')

    expect(coupleConfig.enabled).toBe(true)
    expect(coupleConfig.planningMode).toBe('individual')
    expect(coupleConfig.individual).toEqual(legacyConfig)
  })

  it('should convert legacy config to couple config for couple mode', () => {
    const legacyConfig: StatutoryPensionConfig = {
      enabled: true,
      startYear: 2041,
      monthlyAmount: 1500,
      annualIncreaseRate: 1.0,
      taxablePercentage: 80,
    }

    const coupleConfig = convertLegacyToCoupleConfig(legacyConfig, 'couple')

    expect(coupleConfig.enabled).toBe(true)
    expect(coupleConfig.planningMode).toBe('couple')
    expect(coupleConfig.couple).toBeDefined()
    expect(coupleConfig.couple!.person1.monthlyAmount).toBe(1500)
    expect(coupleConfig.couple!.person2.monthlyAmount).toBe(1500)
    expect(coupleConfig.couple!.person1.personId).toBe(1)
    expect(coupleConfig.couple!.person2.personId).toBe(2)
  })

  it('should handle null legacy config', () => {
    const coupleConfig = convertLegacyToCoupleConfig(null, 'couple')

    expect(coupleConfig.enabled).toBe(false)
    expect(coupleConfig.planningMode).toBe('couple')
    expect(coupleConfig.couple).toBeDefined()
  })
})
