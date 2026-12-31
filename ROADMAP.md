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

### Exact income tax tariff for the business sale calculator

- **Rank:** Feature model. Total 31/40 (use 5, tax 10, harmony 6, safety 10). Effort S. Estimate.
- **Area:** fault, tax, calculation.
- **Code:** `src/domain/business-sale.ts` (`INCOME_TAX_BRACKETS`, `calculateIncomeTax`, `calculateTaxWithFifthRule`). Independent: changes no other file in `src/domain/`.
- **Problem:** `calculateIncomeTax` applies flat bracket rates (14 %, 24 %, 42 %, 45 %) to each bracket. It also uses the initial 2024 Grundfreibetrag of 11,604 €. The § 32a EStG tariff is a formula with a linear rising marginal rate. The result is wrong for each income, and the Fünftelregelung inherits the error.
- **Goal:** Replace the brackets with `calculateIncomeTax(taxableIncome, year)` from `@domain/income-tax-tariff`. Add a `taxYear` field to `BusinessSaleConfig`. Use `LATEST_TARIFF_YEAR` when the field is empty. Remove `INCOME_TAX_BRACKETS` and update its callers.
- **Acceptance test:** `src/domain/business-sale.test.ts` checks the tax for 20,000 €, 60,000 € and 300,000 € against `calculateIncomeTax` of `income-tax-tariff.ts`. A second test checks the Fünftelregelung result for a gain of 200,000 € and other income of 40,000 €.

### Exact tariff and Soli Freigrenze in the child depot calculator

- **Rank:** Feature model. Total 30/40 (use 5, tax 9, harmony 6, safety 10). Effort S. Estimate.
- **Area:** fault, tax, calculation.
- **Code:** `src/domain/depot-auf-kind.ts` (`CHILD_TAX_ALLOWANCES`, local `calculateIncomeTax`, local `calculateVorabpauschale`, local `calculateCapitalGainsTax`). Independent: changes no other file in `src/domain/`.
- **Problem:** The module has its own income tax approximation with flat bracket rates. It adds 5.5 % Soli to each income tax amount and ignores the Soli Freigrenze. It uses the fixed Grundfreibetrag 11,604 € for each year. The child depot result is wrong for each year after 2024.
- **Goal:** Use `calculateIncomeTax` from `@domain/income-tax-tariff` and `calculateSolidaritaetszuschlag` from `@domain/solidaritaetszuschlag` with the simulation year. Use `getGrundfreibetragForYear` from `@domain/tax-years`. Use `calculateVorabpauschale` from `@domain/steuer`. Remove the local copies.
- **Acceptance test:** `src/domain/depot-auf-kind.test.ts` checks a child income of 14,000 € in 2026 against the official tariff. It checks that the Soli is 0 € below the Freigrenze. It checks that the Grundfreibetrag of 2026 applies.

### Reduced Abgeltungsteuer rate in the church tax optimization

- **Rank:** Feature model. Total 29/40 (use 6, tax 9, harmony 5, safety 9). Effort S. Estimate.
- **Area:** fault, tax, calculation.
- **Code:** `src/domain/kirchensteuer-optimization.ts` (`calculateYearlyKirchensteuer`), `src/domain/tax-rate-breakdown.ts` (`calculateEffectiveCapitalGainsRates`, read only). Independent: changes no other file in `src/domain/`.
- **Problem:** The module adds church tax on top of the full 26.375 % rate. It calculates church tax as 25 % of the gain times the church tax rate. § 32d Abs. 1 EStG reduces the Abgeltungsteuer when church tax applies (24.45 % at 9 %). The module also ignores the Sparer-Pauschbetrag. The total tax is too high.
- **Goal:** Calculate the rates with `calculateEffectiveCapitalGainsRates`. Deduct the Sparer-Pauschbetrag before the tax. Add the field `sparerPauschbetrag` to `KirchensteuerConfig` with the default 1,000 €.
- **Acceptance test:** `src/domain/kirchensteuer-optimization.test.ts` checks a taxable gain of 10,000 € at 9 % church tax. The expected total tax is 2,799.51 € (combined rate 27.995 %). A second test checks that a gain below the Sparer-Pauschbetrag gives 0 € tax.

### Church tax setting in the Günstigerprüfung of the savings phase

- **Rank:** Feature model. Total 28/40 (use 6, tax 8, harmony 6, safety 8). Effort S. Estimate.
- **Area:** fault, tax, calculation.
- **Code:** `src/domain/simulate.ts` (Günstigerprüfung block near `KIRCHENSTEUER_AKTIV`, `SimulateOptions`), `src/domain/engine/run-plan.ts` (savings options). Independent of the other Priority 1 entries.
- **Problem:** The savings phase calls `performGuenstigerPruefung` with church tax always off. The withdrawal phase uses the church tax setting of the user. With church tax active, the savings phase shows a tax that is too low.
- **Goal:** Add `kirchensteuerAktiv` and `kirchensteuersatz` to `SimulateOptions`. Pass both values from the configuration in `runPlan`. Remove the two local constants in `simulate.ts`.
- **Acceptance test:** `src/domain/simulate.test.ts` runs one savings year with Günstigerprüfung and church tax 9 %. It expects a higher tax than the same run without church tax. Update the snapshots in `src/domain/engine/run-plan.snapshot.test.ts` only for scenarios with church tax.

### Grundfreibetrag of each tax year in the withdrawal default

- **Rank:** Feature model. Total 33/40 (use 9, tax 9, harmony 8, safety 7). Effort M. Estimate.
- **Area:** fault, tax, calculation, ui.
- **Code:** `src/state/initial-state.ts` (`grundfreibetragBetrag ?? 23208`), `src/contexts/helpers/config-loading.ts` (`?? 11604`), `src/domain/engine/withdrawal-params.ts` (`buildGrundfreibetragPerYear`), `src/domain/steuer.ts` (`GERMAN_TAX_CONSTANTS`, `getGrundfreibetragForPlanningMode`, `isStandardGrundfreibetragValue`), `src/features/tax/TaxConfiguration.tsx`, `src/features/tax/tax-config/GrundfreibetragInfo.tsx`, `src/infrastructure/storage/migrations.ts`. Do this entry after the other Priority 1 entries, because it changes `steuer.ts`.
- **Problem:** The default Grundfreibetrag is 23,208 €. This is two times the initial 2024 value. `buildGrundfreibetragPerYear` writes this one value into each withdrawal year. The value overrides the year table in `tax-years.ts`. Each withdrawal year after 2024 uses a Grundfreibetrag that is too low. The UI shows "Grundfreibetrag 2024" as the current value.
- **Goal:** Add the mode "official value per year". In this mode, `buildGrundfreibetragPerYear` uses `getGrundfreibetragForYear(year)` times the number of persons. Keep a manual value as an option. Make the official mode the default. Add a storage migration that moves the stored values 11,604 € and 23,208 € to the official mode. Keep the export `GRUNDFREIBETRAG_2024_INITIAL`.
- **Acceptance test:** `src/domain/engine/withdrawal-params.test.ts` checks that the official mode gives 2 × 12,348 € for 2026 in couple mode. `src/infrastructure/storage/migrations.test.ts` checks the migration of 23,208 €. A component test of `TaxConfiguration` checks the label of the current tax year.

## Priority 2

### Versorgungsfreibetrag for civil servant pensions

- **Rank:** Feature model. Total 29/40 (use 7, tax 9, harmony 6, safety 7). Effort M. Estimate.
- **Area:** feature, tax, calculation, ui.
- **Code:** new `src/domain/versorgungsfreibetrag.ts`, `src/domain/other-income/`, `src/domain/withdrawal/income-tax.ts`, `src/features/pension/`. Independent: uses no file of the Priority 1 entries except `withdrawal/income-tax.ts` (read only).
- **Problem:** The app has no input for a civil servant pension (Beamtenpension, § 19 Abs. 2 EStG). Users with a pension of this type cannot calculate the tax in the withdrawal phase.
- **Goal:** Add a pension source of the type Versorgungsbezug. Calculate the Versorgungsfreibetrag and the Zuschlag from the table of § 19 Abs. 2 EStG for the year of the first payment. Keep both values fixed in euro for later years. Deduct the Werbungskosten-Pauschbetrag of 102 €. Add the taxable amount to the income in the withdrawal phase.
- **Acceptance test:** `src/domain/versorgungsfreibetrag.test.ts` checks the Freibetrag and the Zuschlag for a first payment in 2026. It checks that the values stay fixed in 2030. A component test checks the new pension card.

## Priority 3

### Survivor pension with income offset

- **Rank:** Feature model. Total 24/40 (use 7, tax 5, harmony 6, safety 6). Effort M. Estimate.
- **Area:** feature, calculation, ui.
- **Code:** new `src/domain/survivor-pension.ts`, `src/domain/other-income/`, `src/features/pension/`. Independent of all other entries.
- **Problem:** Couples cannot plan the income after the death of one partner. The app has no widow pension (Witwenrente, § 46 SGB VI) and no income offset (§ 97 SGB VI).
- **Goal:** Add a survivor pension of 55 % of the statutory pension of the partner. Reduce the pension by 40 % of the own net income above the Freibetrag of § 97 SGB VI. Use the Besteuerungsanteil of the first pension of the partner (§ 22 EStG, Folgerente).
- **Acceptance test:** `src/domain/survivor-pension.test.ts` checks the pension with and without own income. It checks the Besteuerungsanteil of a Folgerente. A component test checks the input card.

### Central capital gains tax rate instead of literals

- **Rank:** Maintenance model. Total 22/40 (reach 8, safety 6, speed 4, unblocks 4). Effort M. Estimate.
- **Area:** tech-debt, tax, tests.
- **Code:** 23 files in `src/domain/` with the literal `0.26375`, for example `rebalancing.ts`, `selling-strategy.ts`, `segmented-withdrawal.ts`, `engine/withdrawal-params.ts`; `src/domain/tax-constants.ts` (`DEFAULT_TAX_RATES`); new `src/architecture/tax-literals.test.ts`. Do this entry after the Priority 1 entries, because some of these files overlap.
- **Problem:** 33 places in `src/domain/` repeat the rate 26.375 % as a literal. A rate change or a church tax change must edit each place. A missed place gives a wrong result.
- **Goal:** Replace each literal with `DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER`. Add a static scan test that fails when a non-test file in `src/domain/` contains `0.26375` outside `tax-constants.ts`. Strip comments before the scan.
- **Acceptance test:** The new test fails on the current code and passes after the change. `npm test` keeps the same test results and the same snapshots.

### Tax year data completeness check

- **Rank:** Maintenance model. Total 21/40 (reach 6, safety 7, speed 4, unblocks 4). Effort S. Estimate.
- **Area:** tests, tax, tech-debt.
- **Code:** `src/domain/tax-years.test.ts`, `src/domain/income-tax-tariff.ts`, `src/domain/basiszins-table.ts`, `src/domain/solidaritaetszuschlag.ts`. Independent of all other entries.
- **Problem:** The tariff, the Basiszins and the Soli thresholds are three separate tables. A new tax year can get a value in one table and miss it in another table. No test finds the gap. The functions then use the value of an older year without a warning.
- **Goal:** Add a test that checks each year from 2023 to `LATEST_TAX_YEAR` in each table. Add a test that checks the Grundfreibetrag of each tariff against `GRUNDFREIBETRAG_BY_YEAR`. Write the expected year range in the test, so that a new year needs a deliberate test change.
- **Acceptance test:** The test fails when one year is removed from one table. It passes on the current tables.

## Priority 4

## Priority 5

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
- Write unit tests for each new function and component tests for each new card.
- Run `npm run lint`, `npm run typecheck` and `npm test` before the pull request.
