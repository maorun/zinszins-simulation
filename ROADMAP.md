# Roadmap

This file lists the open work for zinszins-simulation, a German compound-interest and tax calculator (React, TypeScript, Vite).
The app calculates savings plans, German capital gains tax and withdrawal plans. The list uses priorities. Priority 1 is the highest priority.
Do the work in priority order, unless the maintainer gives a different order.

Rules for this file:

- Write in ASD-STE100 Simplified Technical English.
- Add one entry for each open item. Do not give an entry a status. Each entry in this file is open.
- Remove an entry in the pull request that completes it. Describe the finished feature in `README.md` and `FEATURES.md`.
- Each entry names the code location, the goal and the acceptance test.
- Each entry has an `Area` line with its tags. Write each tag in lowercase, and use a hyphen inside a tag, for example `tech-debt`. Separate the tags with a comma. Give each entry 2 to 4 tags. Write this line also for each new entry that you add or generate.
- Use a tag that another entry in this file already uses. Add a new tag only for a subject that no tag covers. The Roadmap panel reads this line and filters the list by tag.
- Each entry has a `Rank` line with the model, the total score, the four single scores and the effort size. See "Rules for ranking".
- Put each entry in the priority that matches its total score. Order the entries inside a priority by total score, highest first. For equal scores, put the smaller effort first. Put a dependency above the entry that needs it.
- Priority 1 is the exception. It holds faults that give a wrong calculation result and has no score band.
- Do not propose a feature that `FEATURES.md` lists under "Explizit NICHT zu entwickelnde Features". This includes foreign tax systems, user accounts, cloud storage, PWA functions and machine learning.
- The entries "Architecture step 1" to "Architecture step 11" form one chain. Do them in the step order. Read `docs/ARCHITECTURE.md` before each step.
- Do not record review findings in this file. Name them in the review report and in the pull request description.

## Priority 1: Faults that give a wrong result

## Priority 2

### Add Wohnungsbauprämie (§ 2 WoPG) bonus calculation

- **Area:** feature, tax, savings-plan, ui
- **Rank:** Feature model. Total 30/40 (use 8, tax 8, harmony 6, safety 8). Effort S. Estimate.
- **Code location:** `src/domain/wohnungsbaupraemie.ts`, `src/features/savings-plan/`
- **Goal:** Calculate the deterministic German housing-savings bonus (10% up to 700 EUR single / 1,400 EUR married, income limits 35,000 / 70,000 EUR taxable income) and integrate the result into a hideable `HideableSection` card.
- **Acceptance test:** Unit tests verify bonus amounts, income-limit cutoffs, and single vs. joint filing; component tests verify card rendering and hiding.

### Add PKV Altersrückstellungen and Beitragsentlastungstarif comparison

- **Area:** feature, tax, insurance, retirement
- **Rank:** Feature model. Total 29/40 (use 8, tax 7, harmony 6, safety 8). Effort M. Estimate.
- **Code location:** `src/domain/health-care-insurance/pkv-entlastung.ts`, `src/features/insurance/`
- **Goal:** Compare a private health-insurance contribution-relief tariff (§ 10 Abs. 1 Nr. 3 EStG tax-deductible share and employer match) against investing the same net premium in an ETF inside a hideable card.
- **Acceptance test:** Unit tests verify tax deductibility, employer-subsidy cap, and net breakeven age; component tests verify card interaction and hiding.

### Add ETF replication and tracking-difference net return calculator

- **Area:** feature, calculation, savings-plan, ui
- **Rank:** Feature model. Total 28/40 (use 8, tax 5, harmony 7, safety 8). Effort S. Estimate.
- **Code location:** `src/domain/etf-tracking-difference.ts`, `src/features/return-config/`
- **Goal:** Calculate the deterministic net-return difference between TER and actual tracking difference (including 30% Teilfreistellung for equity ETFs) in a hideable `HideableSection` card.
- **Acceptance test:** Unit tests verify TER vs. tracking-difference compounding over 10–40 years; component tests verify input updates and hiding.

### Add statutory pension deferral bonus (0.5% per month) and Flexirente model

- **Area:** feature, retirement, tax, calculation
- **Rank:** Feature model. Total 28/40 (use 8, tax 6, harmony 7, safety 7). Effort M. Estimate.
- **Code location:** `src/domain/statutory-pension.ts`, `src/features/pension/`
- **Goal:** Model deferring statutory pension start past standard retirement age (+0.5% per month under § 77 SGB VI) and Flexirente partial-pension options with German § 22 EStG taxation in a hideable card.
- **Acceptance test:** Unit tests verify deferral bonus factors, partial-pension shares, and net income; component tests verify UI controls and hiding.

### Add Riester early-cancellation clawback calculator (§ 93 EStG)

- **Area:** feature, tax, retirement, ui
- **Rank:** Feature model. Total 27/40 (use 7, tax 8, harmony 6, safety 6). Effort M. Estimate.
- **Code location:** `src/domain/riester-clawback.ts`, `src/features/pension/`
- **Goal:** Calculate the deterministic repayment of Riester allowances and tax savings on harmful early termination (§ 93 EStG) plus taxation of remaining gains in a hideable `HideableSection` card.
- **Acceptance test:** Unit tests verify Zulagen clawback, tax-advantage clawback, and net surrender payout; component tests verify rendering and hiding.

### Add 10-year real-estate speculation-period calculator (§ 23 EStG)

- **Area:** feature, tax, real-estate, ui
- **Rank:** Feature model. Total 27/40 (use 7, tax 8, harmony 6, safety 6). Effort M. Estimate.
- **Code location:** `src/domain/immobilien-speculation.ts`, `src/features/real-estate/`
- **Goal:** Compare selling a rented German property before vs. after the 10-year speculation period (§ 23 EStG), including AfA depreciation recapture and § 32a EStG marginal tax, in a hideable card.
- **Acceptance test:** Unit tests verify taxable gain before year 10, tax-free sale from year 10, and AfA recapture; component tests verify card hiding.

### Add bAV employer-subsidy breakeven calculator (§ 1a BetrAVG)

- **Area:** feature, tax, retirement, comparison
- **Rank:** Feature model. Total 26/40 (use 8, tax 7, harmony 6, safety 5). Effort M. Estimate.
- **Code location:** `src/domain/bav-breakeven.ts`, `src/features/comparison/`
- **Goal:** Calculate the minimum employer match (%) needed for corporate pension Entgeltumwandlung to beat a private ETF, accounting for statutory pension reduction, retirement GKV/PV contributions, and income tax, in a hideable card.
- **Acceptance test:** Unit tests verify breakeven employer-match percentages across tax brackets; component tests verify comparison output and hiding.

### Add Ehegattensplitting vs. Einzelveranlagung tax comparison

- **Area:** feature, tax, calculation, ui
- **Rank:** Feature model. Total 26/40 (use 7, tax 8, harmony 5, safety 6). Effort M. Estimate.
- **Code location:** `src/domain/splitting-comparison.ts`, `src/features/tax/`
- **Goal:** Compare German joint assessment (§ 32a Abs. 5 EStG splitting tariff) against individual assessment across mixed salary, pension, and capital-income scenarios in a hideable `HideableSection` card.
- **Acceptance test:** Unit tests verify splitting advantage for unequal incomes and zero advantage for equal incomes; component tests verify rendering and hiding.

## Priority 3

### Add voluntary pension top-up deduction-offset calculator (§ 187a SGB VI)

- **Area:** feature, retirement, tax, ui
- **Rank:** Feature model. Total 25/40 (use 7, tax 6, harmony 6, safety 6). Effort M. Estimate.
- **Code location:** `src/domain/pension-deduction-offset.ts`, `src/features/pension/`
- **Goal:** Calculate voluntary statutory pension buy-in amounts from age 50 (§ 187a SGB VI) to offset early-retirement deductions (0.3% per month), including Altersvorsorgeaufwendungen tax deduction, in a hideable card.
- **Acceptance test:** Unit tests verify buy-in cost, tax deduction, and net IRR vs. ETF; component tests verify card controls and hiding.

### Add deductible child-care cashflow & savings-boost calculator

- **Area:** feature, tax, savings-plan, ui
- **Rank:** Feature model. Total 24/40 (use 6, tax 7, harmony 5, safety 6). Effort S. Estimate.
- **Code location:** `src/domain/childcare-tax-relief.ts`, `src/features/tax/`
- **Goal:** Calculate annual German income-tax relief from child-care costs (80% deductible up to 4,800 EUR per child under § 10 Abs. 1 Nr. 5 EStG from 2025) and project its compounding if invested into an ETF in a hideable card.
- **Acceptance test:** Unit tests verify cap at 4,800 EUR per child and tax savings across brackets; component tests verify rendering and hiding.

### Add Familienheim inheritance-tax exemption checker (§ 13 ErbStG)

- **Area:** feature, tax, real-estate, ui
- **Rank:** Feature model. Total 24/40 (use 6, tax 7, harmony 5, safety 6). Effort S. Estimate.
- **Code location:** `src/domain/familienheim-exemption.ts`, `src/features/real-estate/`
- **Goal:** Provide a deterministic German inheritance-tax exemption checker for owner-occupied family homes (§ 13 Abs. 1 Nr. 4b/4c ErbStG: spouse full exemption, children up to 200 sqm, 10-year occupancy rule) in a hideable card.
- **Acceptance test:** Unit tests verify spouse vs. child exemptions, >200 sqm pro-rata taxation, and 10-year clawback; component tests verify hiding.

### Reduce Lizard complexity and file size in core domain modules

- **Area:** tech-debt, domain, refactoring
- **Rank:** Maintenance model. Total 24/40 (reach 7, safety 6, speed 6, unblocks 5). Effort M. Estimate.
- **Code location:** `src/domain/multi-asset-calculations.ts`, `src/domain/withdrawal/strategies.ts`, `src/domain/withdrawal/types.ts`, `src/domain/steuer.ts`
- **Goal:** Split oversized domain files (>500 NLOC) into focused submodules and replace functions with >8 parameters with typed parameter objects so Codacy Lizard warnings drop to zero in `src/domain/`.
- **Acceptance test:** All existing domain tests pass and Codacy Lizard reports no file-NLOC or parameter-count warnings for the refactored files.

### Clean up Stylelint !important and CSS notation warnings in index.css

- **Area:** tech-debt, ui, styling
- **Rank:** Maintenance model. Total 23/40 (reach 5, safety 6, speed 7, unblocks 5). Effort S. Estimate.
- **Code location:** `src/index.css`
- **Goal:** Replace the three `!important` declarations and update `alpha-value-notation` in `src/index.css` using proper CSS specificity so Stylelint reports zero warnings.
- **Acceptance test:** `npm run lint` and `npm run build` pass, and visual/print/reduced-motion behavior remains unchanged.

### Add year-end unused Sparer-Pauschbetrag step-up calculator

- **Area:** feature, tax, withdrawal, ui
- **Rank:** Feature model. Total 23/40 (use 7, tax 6, harmony 5, safety 5). Effort S. Estimate.
- **Code location:** `src/domain/freibetrag-step-up.ts`, `src/features/tax/`
- **Goal:** Compute the exact unused annual Sparer-Pauschbetrag (1,000 EUR single / 2,000 EUR married) and deterministic ETF sale amount (accounting for 30% Teilfreistellung) to step up cost basis before December 31 in a hideable card.
- **Acceptance test:** Unit tests verify unused allowance calculation and required gross sale amount; component tests verify rendering and hiding.

### Add Riester keep vs. paid-up vs. cancel-to-ETF comparison

- **Area:** feature, retirement, comparison, ui
- **Rank:** Feature model. Total 23/40 (use 7, tax 6, harmony 5, safety 5). Effort M. Estimate.
- **Code location:** `src/domain/riester-exit-comparison.ts`, `src/features/comparison/`
- **Goal:** Compare keeping a Riester contract, setting it paid-up (beitragsfrei), or cancelling it (§ 93 EStG clawback) and investing the net proceeds plus freed contributions into an ETF inside a hideable card.
- **Acceptance test:** Unit tests verify all three deterministic paths over 5–30 years; component tests verify comparison table and hiding.

### Add Pflegegrad 1-5 care-cost gap and withdrawal calculator

- **Area:** feature, insurance, withdrawal, ui
- **Rank:** Feature model. Total 22/40 (use 7, tax 3, harmony 6, safety 6). Effort M. Estimate.
- **Code location:** `src/domain/care-grade-gap.ts`, `src/features/insurance/`
- **Goal:** Model statutory German care-insurance benefits across Pflegegrade 1–5 (ambulant vs. stationär) against expected care costs and compute the required monthly portfolio withdrawal in a hideable card.
- **Acceptance test:** Unit tests verify Pflegegrad 1–5 benefit tables and monthly gap calculation; component tests verify rendering and hiding.

### Add distributing vs. accumulating ETF Vorabpauschale comparison

- **Area:** feature, tax, comparison, savings-plan
- **Rank:** Feature model. Total 22/40 (use 7, tax 6, harmony 5, safety 4). Effort M. Estimate.
- **Code location:** `src/domain/etf-distribution-comparison.ts`, `src/features/comparison/`
- **Goal:** Compare an accumulating ETF (Vorabpauschale under § 18 InvStG) against a distributing ETF (annual dividend taxation and reinvestment) over 10–40 years in a hideable `HideableSection` card.
- **Acceptance test:** Unit tests verify Sparer-Pauschbetrag usage, Basiszins Vorabpauschale, and final net wealth for both variants; component tests verify hiding.

### Add rolling-window retirement start-year sensitivity table

- **Area:** feature, withdrawal, risk, ui
- **Rank:** Feature model. Total 21/40 (use 6, tax 2, harmony 6, safety 7). Effort M. Estimate.
- **Code location:** `src/domain/rolling-retirement-windows.ts`, `src/features/withdrawal/`
- **Goal:** Compute deterministic portfolio survival and ending wealth across rolling 20- to 35-year historical return windows in `src/domain/historical-data.ts` and display them in a hideable card.
- **Acceptance test:** Unit tests verify rolling window counts, worst/median/best ending wealth, and depletion years; component tests verify hiding.

## Priority 4

### Add NV-Bescheinigung eligibility and withholding-avoidance simulator

- **Area:** feature, tax, withdrawal, ui
- **Rank:** Feature model. Total 20/40 (use 5, tax 6, harmony 4, safety 5). Effort S. Estimate.
- **Code location:** `src/domain/nv-bescheinigung.ts`, `src/features/tax/`
- **Goal:** Check deterministic eligibility for a German Nichtveranlagungs-Bescheinigung (§ 44a Abs. 2 EStG) when total income stays below Grundfreibetrag + Sparer-Pauschbetrag + Sonderausgaben-Pauschbetrag in a hideable card.
- **Acceptance test:** Unit tests verify eligibility thresholds for single and married retirees and avoided withholding tax; component tests verify hiding.

### Add parental-leave savings-pause and catch-up rate calculator

- **Area:** feature, savings-plan, planning, ui
- **Rank:** Feature model. Total 20/40 (use 6, tax 2, harmony 6, safety 6). Effort S. Estimate.
- **Code location:** `src/domain/parental-leave-catchup.ts`, `src/features/savings-plan/`
- **Goal:** Calculate the ending-capital shortfall caused by a 6- to 36-month parental-leave savings pause and compute the exact monthly catch-up rate needed afterward in a hideable card.
- **Acceptance test:** Unit tests verify shortfall and required catch-up rate across pause durations; component tests verify UI inputs and hiding.

### Add BAföG early-repayment discount vs. ETF investment comparison

- **Area:** feature, comparison, savings-plan, ui
- **Rank:** Feature model. Total 19/40 (use 5, tax 3, harmony 5, safety 6). Effort S. Estimate.
- **Code location:** `src/domain/bafoeg-repayment.ts`, `src/features/comparison/`
- **Goal:** Compare paying off BAföG debt early with the statutory lump-sum discount (§ 18 Abs. 10 BAföG) against keeping installments and investing the lump sum in an ETF in a hideable card.
- **Acceptance test:** Unit tests verify discounted payoff amount, after-tax ETF return, and net advantage; component tests verify rendering and hiding.

### Add annuity loan vs. bullet loan with ETF repayment comparison

- **Area:** feature, real-estate, comparison, tax
- **Rank:** Feature model. Total 19/40 (use 5, tax 4, harmony 5, safety 5). Effort M. Estimate.
- **Code location:** `src/domain/bullet-vs-annuity-loan.ts`, `src/features/real-estate/`
- **Goal:** Compare a standard German Annuitätendarlehen against an interest-only loan paired with an ETF repayment plan (Tilgungsaussetzung), including Abgeltungsteuer on ETF gains, in a hideable card.
- **Acceptance test:** Unit tests verify remaining debt, after-tax ETF balance, and net wealth difference; component tests verify rendering and hiding.

### Add precious-metals spread and storage-fee drag calculator

- **Area:** feature, tax, calculation, ui
- **Rank:** Feature model. Total 18/40 (use 4, tax 4, harmony 5, safety 5). Effort S. Estimate.
- **Code location:** `src/domain/precious-metals-cost.ts`, `src/features/tax/`
- **Goal:** Extend physical gold and silver comparisons with bid/ask spread, annual custody/storage fees, and 19% VAT on silver vs. VAT-exempt investment gold (§ 25c UStG) in a hideable card.
- **Acceptance test:** Unit tests verify net return after spread, storage fees, VAT, and 1-year § 23 EStG holding period; component tests verify hiding.

### Add drift-band vs. calendar rebalancing tax-cost comparison

- **Area:** feature, portfolio, tax, comparison
- **Rank:** Feature model. Total 18/40 (use 5, tax 4, harmony 5, safety 4). Effort M. Estimate.
- **Code location:** `src/domain/rebalancing-band-comparison.ts`, `src/features/comparison/`
- **Goal:** Compare annual calendar rebalancing against relative drift-band rebalancing (e.g. 5%/25% rule) and measure deterministic Abgeltungsteuer realization drag in a hideable card.
- **Acceptance test:** Unit tests verify trade triggers, realized gains tax, and net portfolio value for both strategies; component tests verify hiding.

### Split oversized test files to meet Codacy NLOC limits

- **Area:** tech-debt, tests, refactoring
- **Rank:** Maintenance model. Total 17/40 (reach 5, safety 4, speed 5, unblocks 3). Effort M. Estimate.
- **Code location:** `src/infrastructure/export/parameter-export.test.ts`, `src/domain/depot-auf-kind.test.ts`, `src/domain/simulate.test.ts`, `src/features/withdrawal/EntnahmeSimulationDisplay.test.tsx`, `src/features/return-config/DynamicSpendingConfiguration.test.tsx`
- **Goal:** Split test files exceeding 500 NLOC and test callbacks exceeding 50 NLOC into smaller, focused test files and helper builders.
- **Acceptance test:** All split test suites pass under `npm test` and Codacy Lizard reports zero NLOC warnings for these test files.

### Add Stiftung endowment-stock 10-year tax-deduction planner (§ 10b EStG)

- **Area:** feature, tax, planning, ui
- **Rank:** Feature model. Total 16/40 (use 3, tax 6, harmony 3, safety 4). Effort M. Estimate.
- **Code location:** `src/domain/stiftung-deduction.ts`, `src/features/tax/`
- **Goal:** Model the German 1,000,000 EUR endowment-stock deduction spread over up to 10 years (§ 10b Abs. 1a EStG, doubled for married couples) and compute annual income-tax savings in a hideable card.
- **Acceptance test:** Unit tests verify 10-year allocation, single vs. married caps, and tax savings; component tests verify rendering and hiding.

## Priority 5

### Add company-car 1% vs. 0.25% EV net-savings-to-ETF calculator

- **Area:** feature, tax, savings-plan, ui
- **Rank:** Feature model. Total 15/40 (use 4, tax 4, harmony 3, safety 4). Effort S. Estimate.
- **Code location:** `src/domain/company-car-etf.ts`, `src/features/savings-plan/`
- **Goal:** Calculate monthly net-salary savings from switching a 1% combustion company car to a 0.25% electric company car (§ 6 Abs. 1 Nr. 4 EStG) and compound the savings into an ETF in a hideable card.
- **Acceptance test:** Unit tests verify taxable benefit difference, net pay delta, and compounded ETF balance; component tests verify hiding.

### Add foreign dividend withholding-tax credit & reclaim drag calculator

- **Area:** feature, tax, calculation, ui
- **Rank:** Feature model. Total 15/40 (use 3, tax 5, harmony 3, safety 4). Effort S. Estimate.
- **Code location:** `src/domain/foreign-withholding-drag.ts`, `src/features/tax/`
- **Goal:** Calculate deterministic German Abgeltungsteuer credit (max 15% under § 32d Abs. 5 EStG) and non-creditable excess withholding drag for foreign dividends (e.g. Switzerland 35%, France 25%, USA 15%) in a hideable card.
- **Acceptance test:** Unit tests verify creditable 15% cap, remaining German tax, and net dividend yield; component tests verify rendering and hiding.

### Add federal-state Kirchensteuer capping (Kappung) calculator

- **Area:** feature, tax, calculation, ui
- **Rank:** Feature model. Total 14/40 (use 3, tax 5, harmony 3, safety 3). Effort S. Estimate.
- **Code location:** `src/domain/kirchensteuer-kappung.ts`, `src/features/tax/`
- **Goal:** Calculate German Kirchensteuer capping (Kappungssatz 2.75%–4% of taxable income by federal state) for high-income years such as business sales or large withdrawals in a hideable card.
- **Acceptance test:** Unit tests verify uncapped vs. capped Kirchensteuer across federal states; component tests verify rendering and hiding.

### Add versioned JSON Schema validation for parameter import/export

- **Area:** tech-debt, export, tests
- **Rank:** Maintenance model. Total 13/40 (reach 4, safety 5, speed 2, unblocks 2). Effort S. Estimate.
- **Code location:** `src/infrastructure/export/parameter-schema.ts`, `src/infrastructure/export/parameter-export.ts`
- **Goal:** Add a versioned schema validator for exported and imported JSON parameter files that returns clear German field-level validation errors on malformed imports.
- **Acceptance test:** Unit tests verify valid exports pass validation and malformed or unknown-version imports return descriptive error messages.

## Rules for ranking

Rate each entry with one of two models. Each model has four criteria. Each criterion has a value from 0 to 10. The total score is the sum, with a maximum of 40.
Both models use the same scale. Therefore, one priority table applies to both models.
Effort does not add to the total. Give the effort as a size: S (one small pull request), M (one large pull request), L (several pull requests).

**Feature model.** Use it for an entry that changes the calculation or the user interface:

1. **Use:** How much does the idea help a typical user to plan the savings and the withdrawals?
2. **Tax:** How much does the idea improve the accuracy or the use of the German tax rules?
3. **Harmony:** How many existing features does the idea use or extend?
4. **Safety:** How small is the risk of a wrong result or of a privacy problem? 10 means no risk.

**Maintenance model.** Use it for an entry that changes code structure, tests or tooling. The entry has no direct effect on the calculation result:

1. **Reach:** How many modules or features gain from the change?
2. **Safety:** How many bugs or regressions does the change prevent or find?
3. **Speed:** How much does the change speed up the daily work of maintainers?
4. **Unblocks:** How many other entries need this entry or become cheaper after it?

If an entry fits neither model, add a model here first. Do not reinterpret the criteria of a model.

The mark `Estimate` means that the maintainer did not rate the entry. Replace the estimate when the maintainer rates the entry.

Put a new entry in the priority that matches its total score:

| Total score | Priority |
|---|---|
| 26 or more | 2 |
| 21 to 25 | 3 |
| 16 to 20 | 4 |
| below 16 | 5 |

Follow these rules for each new feature:

- Keep the calculation deterministic. Do not add machine learning.
- Calculate only with German tax law.
- Make each new feature card or section hideable with `HideableSection` or `ConfigurationSection`. Avoid duplicate hide buttons and test hiding.
- Write unit tests for each new function and component tests for each new card.
- Run `npm run lint`, `npm run typecheck` and `npm test` before the pull request.
