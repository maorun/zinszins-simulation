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

### Official Basiszins for 2024 and later

- **Rank:** Feature model. Total 31/40 (use 7, tax 10, harmony 7, safety 7). Effort S. Estimate.
- **Area:** bug, tax, data.
- **Code:** `src/domain/steuer.ts` (`basiszinsen`, `getBasiszinsForYear`), `src/services/bundesbank-api.ts` (`getHistoricalBasiszinsFallback`), `src/contexts/helpers/default-config.ts`.
- **Problem:** The table gives 2.55 % for 2024 and 2025 and marks the values as estimates. The official Basiszins is 2.29 % for 2024 and 2.53 % for 2025. The Vorabpauschale for these years is wrong. The three files hold three separate copies of the table.
- **Goal:** Use the official values from the BMF letters for 2024, 2025 and 2026. Keep one table in `src/domain/` and import it in the other two files.
- **Acceptance test:** A test checks that `getBasiszinsForYear(2024)` returns 0.0229 and `getBasiszinsForYear(2025)` returns 0.0253. A test checks the Vorabpauschale of one fund for 2024 against a hand calculation.

### Grundfreibetrag per year in the withdrawal phase

- **Rank:** Feature model. Total 30/40 (use 8, tax 9, harmony 6, safety 7). Effort S. Estimate.
- **Area:** bug, tax, withdrawal.
- **Code:** `src/domain/withdrawal.ts` (`grundfreibetrag`, `createGrundfreibetragAccessor`, `calculateIncomeTax`), `src/domain/abfindung.ts` (line with `10908`).
- **Problem:** The table `grundfreibetrag` in `withdrawal.ts` has only the year 2023 (10,908 €). Each year without a user value uses this 2023 value. `abfindung.ts` also uses 10,908 € for all years. The income tax in the withdrawal phase is too high for 2024 and later.
- **Goal:** Add the Grundfreibetrag for 2024 (11,784 €), 2025 (12,096 €) and 2026 (12,348 €). Use the value of the latest known year for each later year.
- **Acceptance test:** A test checks that `calculateIncomeTax` for the year 2026 without a user value deducts 12,348 €. A test checks the Fünftelregelung in `abfindung.ts` for 2025 with 12,096 €.

### Exact income tax formula for Progressionsvorbehalt and Fünftelregelung

- **Rank:** Feature model. Total 28/40 (use 6, tax 10, harmony 6, safety 6). Effort M. Estimate.
- **Area:** bug, tax.
- **Code:** `src/domain/progressionsvorbehalt.ts` (`calculateGermanIncomeTax`), `src/domain/abfindung.ts`, `src/domain/part-time-retirement-work.ts`, `src/domain/tax-progression.ts`, `src/features/sonstiges/progressionsvorbehalt/taxCalculation.ts`, `src/domain/steuer.ts` (`GERMAN_TAX_BRACKETS_2024`).
- **Problem:** `calculateGermanIncomeTax` uses linear average rates for each zone. The comment calls it "an approximation". `steuer.ts` already has the exact zone formulas of § 32a EStG. Severance pay, Progressionsvorbehalt and part-time retirement give a different tax than the main tax calculation.
- **Goal:** Replace the approximation with the exact § 32a EStG formula from `steuer.ts`. Keep one income tax function for all callers.
- **Acceptance test:** A test checks the tax for 20,000 €, 60,000 € and 300,000 € against the official BMF tax calculator values. A test checks that `abfindung.ts` and `steuer.ts` give the same tax for the same income.

### Income tax tariff for each tax year

- **Rank:** Feature model. Total 27/40 (use 6, tax 9, harmony 6, safety 6). Effort M. Estimate.
- **Area:** bug, tax, data.
- **Code:** `src/domain/steuer.ts` (`GERMAN_TAX_BRACKETS_2024`, `calculateZone2Tax`, `calculateZone3Tax`).
- **Problem:** The code has the tariff of 2024 only. It applies the 2024 zone limits and coefficients to each later year. From 2025, the zone limits and coefficients of § 32a EStG are different.
- **Goal:** Store the tariff of § 32a EStG for 2024, 2025 and 2026. Select the tariff by the simulation year. Use the latest tariff for later years.
- **Acceptance test:** A test checks the tax for one income in 2024, 2025 and 2026 against the official BMF tax calculator values.

## Priority 2

### Besteuerungsanteil of the statutory pension by start year

- **Rank:** Feature model. Total 29/40 (use 7, tax 9, harmony 7, safety 6). Effort M. Estimate.
- **Area:** feature, tax, pension.
- **Code:** `src/domain/statutory-pension.ts` (`taxablePercentage`), `src/domain/em-rente.ts`, `src/features/pension/statutory-pension/PensionInputForm.tsx`.
- **Problem:** The user types the taxable percentage of the pension. The default is 80 %. The Besteuerungsanteil depends on the pension start year (§ 22 EStG). Since 2023 it increases by 0.5 percentage points each year. The Rentenfreibetrag stays a fixed amount in euros from the year after the start.
- **Goal:** Calculate the Besteuerungsanteil from the pension start year. Calculate the fixed Rentenfreibetrag in euros. Use it for all later years, also after a pension increase. Keep a manual override.
- **Acceptance test:** A test checks 82.5 % for a start in 2023 and 83.5 % for a start in 2025. A test checks that a pension increase of 2 % raises the taxable part by the full increase.

### Migrate saved Basiszins configurations to the official values

- **Rank:** Feature model. Total 26/40 (use 6, tax 8, harmony 6, safety 6). Effort S. Estimate.
- **Area:** bug, tax, data.
- **Code:** `src/contexts/helpers/config-loading.ts` (`loadBasicConfig`), `src/domain/steuer.ts` (`getBasiszinsForYear`), `src/domain/basiszins-table.ts`.
- **Problem:** `getBasiszinsForYear` prefers the value of a saved configuration over the official table. A user with a saved configuration keeps the old estimate of 2.55 % for 2024. The new official table does not reach this user.
- **Goal:** Replace each saved Basiszins entry with the source `fallback` by the value of the official table when the configuration loads. Keep each entry with the source `manual` and `api` unchanged.
- **Acceptance test:** A test loads a saved configuration with a `fallback` entry of 2.55 % for 2024 and checks that the value is 2.29 %. A test checks that a `manual` entry for 2024 stays unchanged.

## Priority 3

### Werbungskosten-Pauschbetrag for pensions

- **Rank:** Feature model. Total 25/40 (use 4, tax 7, harmony 6, safety 8). Effort S. Estimate.
- **Area:** feature, tax, pension.
- **Code:** `src/domain/statutory-pension.ts`, `src/domain/betriebsrente.ts`, `src/domain/em-rente.ts`.
- **Problem:** The pension tax calculation does not deduct the Werbungskosten-Pauschbetrag of 102 € (§ 9a Nr. 3 EStG).
- **Goal:** Deduct 102 € once per person and year from the taxable pension income.
- **Acceptance test:** A test checks that the taxable part of a statutory pension decreases by 102 €. A test checks that two pensions of one person get the deduction only one time.

### Altersentlastungsbetrag

- **Rank:** Feature model. Total 25/40 (use 5, tax 8, harmony 6, safety 6). Effort M. Estimate.
- **Area:** feature, tax, withdrawal.
- **Code:** new file `src/domain/altersentlastungsbetrag.ts`, `src/domain/other-income.ts`, `src/domain/withdrawal.ts`.
- **Problem:** The app does not use the Altersentlastungsbetrag (§ 24a EStG). A person who is 64 or older gets a tax deduction on income other than pensions, for example rent or part-time work.
- **Goal:** Calculate the percentage and the maximum amount from the year after the 64th birthday, with the table of § 24a EStG. Keep the values of the first year for all later years.
- **Acceptance test:** A test checks the deduction for a person who becomes 64 in 2025. A test checks that pension income does not get the deduction.

### Central table of tax values per year

- **Rank:** Maintenance model. Total 24/40 (reach 7, safety 8, speed 4, unblocks 5). Effort M. Estimate.
- **Area:** tech-debt, tax, data.
- **Code:** new file `src/domain/tax-years.ts`, `src/domain/steuer.ts`, `src/domain/withdrawal.ts`, `src/domain/tax-progression.ts`, `src/domain/abfindung.ts`, `src/domain/tax-constants.ts`.
- **Problem:** Each module keeps its own copy of the Grundfreibetrag and the Basiszins. The default 11,604 € is in `tax-progression.ts` and `progressionsvorbehalt.ts`. The value 10,908 € is in `withdrawal.ts` and `abfindung.ts`. A yearly update must change many files.
- **Goal:** Keep all tax values per year in one module. Each module gets the values from this module.
- **Acceptance test:** A test checks that no file in `src/domain/` other than `tax-years.ts` contains the literals 10908 or 11604. The test count of `npm test` does not decrease.

### Health insurance contributions on capital income

- **Rank:** Feature model. Total 24/40 (use 6, tax 6, harmony 6, safety 6). Effort M. Estimate.
- **Area:** feature, insurance, withdrawal.
- **Code:** `src/domain/health-care-insurance.ts`, `src/features/insurance/health-insurance/`.
- **Problem:** The app does not calculate contributions on capital income. A voluntary member of the statutory health insurance pays contributions on interest, dividends and realized gains. A member of the KVdR does not pay them.
- **Goal:** Add the status "freiwillig versichert". Add the capital income of each year to the contribution base, up to the Beitragsbemessungsgrenze.
- **Acceptance test:** A test checks the contribution of a voluntary member with 10,000 € capital income. A test checks that a KVdR member pays no contribution on the same income.

### Architecture step 13: Migrate useSimulation callers to selector hooks

- **Rank:** Maintenance model. Total 23/40 (reach 8, safety 4, speed 5, unblocks 6). Effort L. Estimate.
- **Area:** architecture, tech-debt, performance.
- **Code:** the callers of `useSimulation()` in `src/features/`, `src/hooks/`, `src/pages/HomePage.tsx` and `src/utils/config-mappers.ts`; `src/state/hooks.ts`.
- **Problem:** About 66 files call `useSimulation()`. Each caller renders again on each store change. `docs/ARCHITECTURE.md` names this migration as open work.
- **Goal:** Replace `useSimulation()` with the slice hooks of `src/state/hooks.ts`. Do one feature folder for each pull request. Start with `features/planning` and `features/withdrawal`, because they have the most callers.
- **Acceptance test:** A test for each migrated folder checks that a change of an unrelated slice does not render the component again. The test count of `npm test` does not decrease.

### Arbeitnehmersparzulage for vermögenswirksame Leistungen

- **Rank:** Feature model. Total 22/40 (use 4, tax 6, harmony 5, safety 7). Effort S. Estimate.
- **Area:** feature, tax, savings-plan.
- **Code:** new file `src/domain/arbeitnehmersparzulage.ts`, `src/features/savings-plan/sparplan-forms/`.
- **Problem:** The app does not show vermögenswirksame Leistungen in an equity fund savings plan and the state bonus for them.
- **Goal:** Add an optional VL amount to a savings plan. Calculate the Arbeitnehmersparzulage of 20 % on up to 400 € per year. Apply the income limit of 40,000 € (single) and 80,000 € (couple).
- **Acceptance test:** A test checks a bonus of 80 € for 400 € VL below the income limit. A test checks a bonus of 0 € above the income limit.

### Donation optimization

- **Rank:** Feature model. Total 22/40 (use 5, tax 7, harmony 5, safety 5). Effort M. Estimate.
- **Area:** feature, tax, optimization.
- **Code:** new file `src/utils/donation-optimization.ts`, `src/utils/tax-constants.ts`.
- **Problem:** The app does not show the effect of a donation on the tax.
- **Goal:** Calculate the maximum deduction of 20 % of the total income. Compare one large donation with the same total over several years.
- **Acceptance test:** A test checks that a donation above the limit gives the limit as deduction. A test checks the carry-forward into the next year.

## Priority 4

### Kinderabschlag in the care insurance

- **Rank:** Feature model. Total 20/40 (use 4, tax 3, harmony 6, safety 7). Effort S. Estimate.
- **Area:** feature, insurance.
- **Code:** `src/domain/health-care-insurance.ts`, `src/domain/care-insurance.ts`, `src/features/insurance/health-insurance/`.
- **Problem:** The app uses the surcharge for childless persons only. Since July 2023, the care insurance contribution decreases by 0.25 percentage points for each child from the second to the fifth child under 25.
- **Goal:** Add the number of children under 25 for each person. Apply the reduction to the care insurance contribution.
- **Acceptance test:** A test checks a reduction of 0.5 percentage points for three children under 25. A test checks no reduction for a child of 25 or older.

### Split withdrawal.ts into modules

- **Rank:** Maintenance model. Total 20/40 (reach 6, safety 4, speed 6, unblocks 4). Effort L. Estimate.
- **Area:** architecture, tech-debt, withdrawal.
- **Code:** `src/domain/withdrawal.ts` (3,119 lines).
- **Problem:** One file holds the withdrawal strategies, the segment logic, the income tax and the layer handling. A change in one part needs a review of the full file.
- **Goal:** Move each part to its own module in `src/domain/withdrawal/`. Keep `calculateWithdrawal` as the public function. Do not change a calculation result.
- **Acceptance test:** A snapshot test of `runPlan` for three predefined scenarios gives the same result before and after the change. The test count of `npm test` does not decrease.

### Typecheck job in CI

- **Rank:** Maintenance model. Total 19/40 (reach 6, safety 6, speed 4, unblocks 3). Effort S. Estimate.
- **Area:** ci, tech-debt.
- **Code:** `.github/workflows/ci.yml`, `package.json` (script `typecheck`).
- **Problem:** `npm run typecheck` is a script of the project, but the CI workflow has the jobs build and lint only.
- **Goal:** Add a CI job that runs `npm run typecheck`.
- **Acceptance test:** A pull request with a type error fails the new job.

### Remove domain imports from outside src/domain

- **Rank:** Maintenance model. Total 18/40 (reach 4, safety 6, speed 3, unblocks 5). Effort S. Estimate.
- **Area:** architecture, tech-debt.
- **Code:** `src/domain/value-at-risk.ts`, `src/domain/sensitivity-analysis.ts`, `src/domain/withdrawal-strategy-utils.ts`, `src/utils/business-constants.ts`, `eslint.config.js`.
- **Problem:** Three domain files import from `~/utils/business-constants` and `~/types`. `docs/ARCHITECTURE.md` allows only imports from `domain/`. The ESLint block for `src/domain/**` does not find these imports.
- **Goal:** Move the used constants and types to `src/domain/`. Forbid the alias `~/*` in the ESLint block for `src/domain/**`.
- **Acceptance test:** `src/architecture/eslint-boundaries.test.ts` checks that a `~/utils` import in `src/domain/` gives an ESLint error.

### Follow-up financing after the fixed-rate period

- **Rank:** Feature model. Total 17/40 (use 5, tax 1, harmony 5, safety 6). Effort M. Estimate.
- **Area:** feature, real-estate.
- **Code:** `src/domain/credit-calculation.ts`, `src/features/real-estate/`.
- **Problem:** The credit calculation uses one interest rate for the full term. A German mortgage has a fixed-rate period (Zinsbindung). After this period, the remaining debt needs a new rate.
- **Goal:** Add the fixed-rate period and a follow-up rate. Calculate the remaining debt at the end of the period with `calculateRemainingBalance` and the new monthly payment.
- **Acceptance test:** A test checks the remaining debt after 10 years and the new payment for a follow-up rate of 4 %.

### Remove the PWA service worker

- **Rank:** Maintenance model. Total 16/40 (reach 4, safety 7, speed 3, unblocks 2). Effort S. Estimate.
- **Area:** tech-debt, privacy.
- **Code:** `src/pwa.ts`, `src/main.tsx`, `vite.config.ts` (`VitePWA`), `package.json` (`vite-plugin-pwa`).
- **Problem:** `FEATURES.md` excludes PWA functions. The app still registers a service worker. A cached old version can show old tax values after a deploy.
- **Goal:** Remove the service worker and the plugin. Add a small script that unregisters an existing service worker in the browser of the user.
- **Acceptance test:** A test checks that `main.tsx` does not import `pwa.ts`. `npm run build` gives no `sw.js` file.

## Priority 5

### Supported Node.js version and npm ci in CI

- **Rank:** Maintenance model. Total 14/40 (reach 5, safety 5, speed 2, unblocks 2). Effort S. Estimate.
- **Area:** ci, tech-debt.
- **Code:** `.github/workflows/ci.yml`, `package.json` (`engines`), new file `.nvmrc`.
- **Problem:** All CI jobs use Node.js 20. Node.js 20 has no support since April 2026. The jobs run `npm install` and can install other versions than `package-lock.json`.
- **Goal:** Use Node.js 22 in all jobs and in `.nvmrc`. Set `engines` to `>=22`. Replace `npm install` with `npm ci`.
- **Acceptance test:** All CI jobs pass with Node.js 22. A pull request with a lock file that does not match `package.json` fails the install step.

### Remove the useSimulation compatibility wrapper

- **Rank:** Maintenance model. Total 13/40 (reach 5, safety 3, speed 3, unblocks 2). Effort S. Estimate.
- **Area:** architecture, tech-debt.
- **Code:** `src/contexts/useSimulation.ts`, `src/contexts/SimulationContext.tsx`, `src/contexts/SimulationContextValue.ts`.
- **Problem:** `useSimulation()` returns all values and setters. After "Architecture step 13", no caller needs it.
- **Goal:** Remove `useSimulation()` and the type `SimulationContextState`. Do this entry after "Architecture step 13".
- **Acceptance test:** `rg "useSimulation\(" src` finds no match. The test count of `npm test` does not decrease.

### Clean up the Basiszins API sources

- **Rank:** Maintenance model. Total 13/40 (reach 3, safety 6, speed 2, unblocks 2). Effort S. Estimate.
- **Area:** tech-debt, data.
- **Code:** `src/services/bundesbank-api.ts` (`fetchFromBundesbankSDMX`, `fetchFromECBAPI`, `fetchFromMinistryOfFinance`).
- **Problem:** The code tries three remote sources one after the other. A comment states that the series key of the Bundesbank API is not known. The user does not see which source gave the value.
- **Goal:** Keep only sources with a verified endpoint. Show the source of each Basiszins value in the tax configuration.
- **Acceptance test:** A test with a mocked `fetch` checks the order of the sources and the fallback to the local table. A component test checks the display of the source.

### Replace console calls with the logger

- **Rank:** Maintenance model. Total 12/40 (reach 5, safety 3, speed 3, unblocks 1). Effort M. Estimate.
- **Area:** tech-debt.
- **Code:** `src/utils/logger.ts`, `eslint.config.js`, about 75 `console` calls in non-test files of `src/`.
- **Problem:** Non-test code calls `console` directly, although `src/utils/logger.ts` exists. ESLint does not forbid `console` in non-test files.
- **Goal:** Replace each direct `console` call with the logger. Set `no-console` to `error` for non-test files.
- **Acceptance test:** `npm run lint` fails for a new `console.log` in a non-test file of `src/`.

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
