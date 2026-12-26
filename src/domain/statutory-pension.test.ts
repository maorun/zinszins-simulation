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
  applyPensionWerbungskostenPauschbetrag,
} from './statutory-pension'
import { calculateBetriebsrentePensionTaxation } from './betriebsrente'
import { calculateEMRenteForYear, createDefaultEMRenteConfig } from './em-rente'
import { PENSION_WERBUNGSKOSTEN_PAUSCHBETRAG } from './tax-constants'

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
      expect(result.werbungskostenPauschbetrag).toBe(102)
      expect(result.taxableAmount).toBe(14298) // 18000 * 0.8 - 102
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
      expect(result.taxableAmount).toBeCloseTo(expectedAnnual - expectedRentenfreibetrag - 102, 2)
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

      // 2023 (start year): 82.5% of 12,000 = 9,900 - 102 = 9,798
      expect(result2023.taxableAmount).toBeCloseTo(9798, 2)

      // 2024 (year after start): gross = 12,240, fixed Rentenfreibetrag = 12,240 * 17.5% = 2,142
      expect(result2024.grossAnnualAmount).toBeCloseTo(12240, 2)
      expect(result2024.rentenfreibetrag).toBeCloseTo(2142, 2)
      expect(result2024.taxableAmount).toBeCloseTo(9996, 2) // 10098 - 102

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

      const taxableAmount = 14298 // 18000 * 0.8 - 102 Werbungskosten-Pauschbetrag
      const taxableAboveAllowance = taxableAmount - grundfreibetrag // 14298 - 10000 = 4298
      const expectedTax = taxableAboveAllowance * 0.25 // 4298 * 0.25 = 1074.5

      expect(result.incomeTax).toBe(expectedTax)
      expect(result.netAnnualAmount).toBe(18000 - expectedTax) // 18000 - 1074.5 = 16925.5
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

      // 2041: taxable 14298 (14400 - 102), above allowance 4298, tax 1074.5
      expect(result[2041].incomeTax).toBe(1074.5)

      // 2042: gross 18180, Rentenfreibetrag 3636, raw taxable 14544 - 102 = 14442, above allowance 3942, tax 985.5
      expect(result[2042].incomeTax).toBeCloseTo(985.5, 2)

      // 2043: gross 18361.80, fixed Rentenfreibetrag 3636, taxable 14725.80 - 102 = 14623.80, above allowance 3623.80, tax 905.95
      expect(result[2043].incomeTax).toBeCloseTo(905.95, 2)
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
      expect(result.taxableAmount).toBe(15258) // 15360 - 102 Werbungskosten-Pauschbetrag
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

describe('Werbungskosten-Pauschbetrag for pensions (§ 9a Satz 1 Nr. 3 EStG)', () => {
  it('should decrease the taxable part of a statutory pension by 102 EUR', () => {
    const config: StatutoryPensionConfig = {
      enabled: true,
      startYear: 2041,
      monthlyAmount: 1500, // 18,000 EUR/year
      annualIncreaseRate: 1.0,
      taxablePercentage: 80, // 14,400 EUR before Werbungskosten-Pauschbetrag
    }

    const withDeduction = calculateStatutoryPensionForYear(config, 2041)
    const withoutDeduction = calculateStatutoryPensionForYear(config, 2041, 0, 0, 0)

    expect(withDeduction.werbungskostenPauschbetrag).toBe(PENSION_WERBUNGSKOSTEN_PAUSCHBETRAG)
    expect(withoutDeduction.taxableAmount - withDeduction.taxableAmount).toBe(102)
    expect(withDeduction.taxableAmount).toBe(14298)
  })

  it('should cap Werbungskosten-Pauschbetrag at the taxable amount so it never becomes negative', () => {
    const tinyPension: StatutoryPensionConfig = {
      enabled: true,
      startYear: 2041,
      monthlyAmount: 5, // 60 EUR/year
      annualIncreaseRate: 0,
      taxablePercentage: 80, // 48 EUR raw taxable < 102 EUR
    }

    const result = calculateStatutoryPensionForYear(tinyPension, 2041)

    expect(result.werbungskostenPauschbetrag).toBe(48)
    expect(result.taxableAmount).toBe(0)
  })

  it('should deduct 102 EUR only one time when one person has two pensions', () => {
    const statutoryConfig: StatutoryPensionConfig = {
      enabled: true,
      startYear: 2041,
      monthlyAmount: 1500, // 18,000 EUR/year -> 14,400 EUR raw taxable
      annualIncreaseRate: 0,
      taxablePercentage: 80,
    }

    // First pension uses the 102 EUR Werbungskosten-Pauschbetrag
    const statutoryResult = calculateStatutoryPensionForYear(statutoryConfig, 2041)
    const remainingPauschbetrag = PENSION_WERBUNGSKOSTEN_PAUSCHBETRAG - statutoryResult.werbungskostenPauschbetrag

    expect(remainingPauschbetrag).toBe(0)

    // Second pension (e.g. Betriebsrente) of the same person gets 0 EUR remaining deduction
    const bavResult = calculateBetriebsrentePensionTaxation(
      500, // 6,000 EUR/year
      2041,
      2041,
      0,
      0.25,
      true,
      true,
      remainingPauschbetrag,
    )

    expect(statutoryResult.taxableAmount).toBe(14298)
    expect(bavResult.werbungskostenPauschbetrag).toBe(0)
    expect(bavResult.taxableAmount).toBe(6000)
    expect(statutoryResult.taxableAmount + bavResult.taxableAmount).toBe(14400 + 6000 - 102)

    // Also verify via applyPensionWerbungskostenPauschbetrag helper with statutory + EM-Rente
    const emConfig = {
      ...createDefaultEMRenteConfig(),
      enabled: true,
      disabilityStartYear: 2041,
      birthYear: 1996,
      taxablePercentage: 80,
    }
    const emRaw = calculateEMRenteForYear(emConfig, 2041, 0, 0, 0).taxableAmount
    const combined = applyPensionWerbungskostenPauschbetrag([14400, emRaw])

    expect(combined.deductedAmount).toBe(102)
    expect(combined.totalTaxableAmount).toBeCloseTo(14400 + emRaw - 102, 6)
  })

  it('should carry over unused Werbungskosten-Pauschbetrag when first pension taxable amount is below 102 EUR', () => {
    const combined = applyPensionWerbungskostenPauschbetrag([60, 500])

    expect(combined.taxableAmounts).toEqual([0, 458])
    expect(combined.deductedAmount).toBe(102)
    expect(combined.totalTaxableAmount).toBe(458)
  })

  it('should grant 102 EUR per person in couple mode', () => {
    const config: CoupleStatutoryPensionConfig = {
      enabled: true,
      planningMode: 'couple',
      couple: {
        person1: {
          ...createDefaultStatutoryPensionConfig(),
          enabled: true,
          startYear: 2041,
          monthlyAmount: 1500, // 18,000 * 0.8 = 14,400 raw taxable
          taxablePercentage: 80,
          personId: 1,
          personName: 'Person 1',
        },
        person2: {
          ...createDefaultStatutoryPensionConfig(),
          enabled: true,
          startYear: 2041,
          monthlyAmount: 1000, // 12,000 * 0.8 = 9,600 raw taxable
          taxablePercentage: 80,
          personId: 2,
          personName: 'Person 2',
        },
      },
    }

    const result = calculateCoupleStatutoryPension(config, 2041, 2041)

    expect(result[2041].person1!.werbungskostenPauschbetrag).toBe(102)
    expect(result[2041].person1!.taxableAmount).toBe(14298)
    expect(result[2041].person2!.werbungskostenPauschbetrag).toBe(102)
    expect(result[2041].person2!.taxableAmount).toBe(9498)
    expect(result[2041].combined.taxableAmount).toBe(14298 + 9498)
  })
})

