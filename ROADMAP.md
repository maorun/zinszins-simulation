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
- The entries "Architecture step 1" to "Architecture step 12" form one chain. Do them in the step order. Read `docs/ARCHITECTURE.md` before each step.
- Do not record review findings in this file. Name them in the review report and in the pull request description.

## Priority 1: Faults that give a wrong result

No open entry.

## Priority 2

### Automatic tax optimization suggestions

- **Rank:** Feature model. Total 31/40 (use 9, tax 9, harmony 8, safety 5). Effort L. Estimate.
- **Area:** feature, tax, optimization.
- **Code:** `src/components/FreistellungsauftragOptimizer.tsx`, `src/components/KirchensteuerOptimizationCard.tsx`, `src/components/MultiYearFreibetragOptimizationCard.tsx`, new file `src/utils/tax-suggestions.ts`.
- **Problem:** The optimizer cards work alone. The user must find each saving by hand. No view shows all savings together.
- **Goal:** Add a rule-based function that reads the current configuration and returns a list of suggestions. Each suggestion has a title, an action and an estimated tax saving. Show the list in one card. Use no machine learning (see `FEATURES.md`).
- **Acceptance test:** A unit test gives a configuration with an unused allowance and checks that a suggestion with a saving above 0 exists. A second test gives a fully used allowance and checks that the list is empty.

### Cash flow statement

- **Rank:** Feature model. Total 28/40 (use 8, tax 6, harmony 8, safety 6). Effort M. Estimate.
- **Area:** feature, visualization, planning.
- **Code:** new file `src/utils/cash-flow.ts`, `src/components/chart/`, `src/utils/chart-data-preparation.ts`.
- **Problem:** The app shows the capital by year. It shows no view of the money flows: savings, withdrawals, taxes and other income.
- **Goal:** Build a yearly cash flow table and a chart. Color each category. Show the cumulative amount and mark each year with a negative balance.
- **Acceptance test:** A unit test checks that the sum of all flows of a year equals the change of the capital of that year. A component test checks that a year with a shortfall has the mark.

### Fix the open Dependabot alerts

- **Rank:** Maintenance model. Total 26/40 (reach 8, safety 9, speed 4, unblocks 5). Effort S. Estimate.
- **Area:** security, dependencies, tech-debt.
- **Code:** `package.json`, `package-lock.json`, `renovate.json`.
- **Problem:** GitHub reports 72 open Dependabot alerts on `master`: 1 critical, 21 high, 36 medium and 14 low. All alerts are for transitive dependencies. The critical alert is for `cross-spawn`. The packages `dompurify` and `react-router` have alerts in the runtime bundle. Renovate changes a transitive version only in the weekly lock file maintenance.
- **Decision needed:** Choose how to fix a transitive alert: the `overrides` field in `package.json` or a faster Renovate schedule for `vulnerabilityAlerts`.
- **Goal:** Update the packages with a patched version. Set `vulnerabilityAlerts` in `renovate.json` so that Renovate opens a pull request at once for a new alert. Start with the runtime packages and the critical alert.
- **Acceptance test:** `npm audit --omit=dev` reports no critical and no high finding. `npm run build`, `npm run lint`, `npm run typecheck` and `npm test` pass. The Dependabot page shows no open critical alert.

### Architecture step 1: Golden master tests for the calculation

- **Rank:** Maintenance model. Total 31/40 (reach 8, safety 10, speed 4, unblocks 9). Effort S. Estimate.
- **Area:** architecture, tests, tech-debt.
- **Code:** new file `src/architecture/golden-master.test.ts`, `src/utils/simulate.ts`, `helpers/withdrawal.ts`, `helpers/predefined-scenarios.ts`.
- **Problem:** The architecture steps below move and change many files. No single test shows that the total calculation result stays the same.
- **Goal:** For each scenario of `getPredefinedScenarios()`, run `simulate` and `calculateWithdrawal` with a fixed `randomSeed`. Save the yearly capital, tax and withdrawal with `toMatchFileSnapshot` in `src/architecture/__snapshots__/`. Read `docs/ARCHITECTURE.md` first. Do this step before all other architecture steps.
- **Acceptance test:** The new test passes. A change of `FREIBETRAG_CONSTANTS` by 1 EUR makes the test fail. Revert this change before the commit.

### Architecture step 2: Fix the paths in `vitest.config.ts`

- **Rank:** Maintenance model. Total 27/40 (reach 7, safety 6, speed 5, unblocks 9). Effort S. Estimate.
- **Area:** architecture, tests, tech-debt.
- **Code:** `vitest.config.ts`, `vite.config.ts`, `tsconfig.json`.
- **Problem:** `vitest.config.ts` sets the alias `~/` and the coverage `include` to the folder `app/`. This folder does not exist. The coverage does not measure `src/`.
- **Goal:** Set the alias `~` to `./src` in all three files. Set the coverage `include` to `src/**/*.{ts,tsx}` and `helpers/**/*.{ts,tsx}`. Exclude `**/*.test.*`. Do not change other options.
- **Acceptance test:** `npm run test:coverage` shows files from `src/` in the report. A test that imports `~/utils/currency` passes.

### Architecture step 3: Move the shared domain types into `src/domain/types/`

- **Rank:** Maintenance model. Total 28/40 (reach 8, safety 6, speed 5, unblocks 9). Effort M. Estimate.
- **Area:** architecture, tech-debt.
- **Code:** new folder `src/domain/types/`, `src/services/bundesbank-api.ts`, `src/utils/config-storage.ts`, `src/utils/sparplan-utils.ts`, `src/utils/simulate.ts`, `src/utils/random-returns.tsx`, `src/utils/segmented-withdrawal.tsx`, `src/utils/tax-constants.ts`.
- **Problem:** 14 files in `helpers/` import from `src/`. `helpers/` and `src/` have a circular dependency. Run `rg -l "from '\.\./src" helpers` for the list.
- **Goal:** Move each type that `helpers/` imports from `src/` into one file in `src/domain/types/`, for example `BasiszinsConfiguration`, `WithdrawalFrequency`, `SparplanElement`, `RelationshipType`, `CreditTerms`, `SimulationResult`, `ReturnConfiguration` and `WithdrawalSegment`. Move `FREIBETRAG_CONSTANTS` to `src/domain/tax-constants.ts`. Re-export each moved name from its old file, so that no other import changes. Import the new files in `helpers/`.
- **Acceptance test:** `rg "from '\.\./src/(utils|services|contexts)" helpers -g '!*.test.*'` finds no match. The golden master test passes.

### Architecture step 4: Move `helpers/` into `src/domain/`

- **Rank:** Maintenance model. Total 28/40 (reach 10, safety 5, speed 6, unblocks 7). Effort M. Estimate.
- **Area:** architecture, tech-debt.
- **Code:** `helpers/` (all files), `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, all files in `src/` that import `helpers/`.
- **Problem:** The calculation code is outside `src/`. More than 560 imports use long relative paths, for example `../../../helpers/withdrawal`.
- **Goal:** Do step 3 first. Move each file with `git mv helpers/<name> src/domain/<name>`. Rename `helpers/ausgaben-tracker.tsx` to `.ts`, because it has no JSX. Add the alias `@domain/*` for `src/domain/*` in the three config files. Rewrite each import of a `helpers/` file to `@domain/<name>`, also in `import('...')` types and `vi.mock('...')`. Use a one-off script in `/tmp`. Remove `helpers` from `tsconfig.json`.
- **Acceptance test:** The folder `helpers/` does not exist. `rg "helpers/" src -g '*.ts*'` finds no import. Lint, typecheck, test and build pass with the same test count.

### Architecture step 5: Move the pure calculation from `src/utils/` into `src/domain/`

- **Rank:** Maintenance model. Total 26/40 (reach 7, safety 5, speed 5, unblocks 9). Effort M. Estimate.
- **Area:** architecture, tech-debt.
- **Code:** `src/utils/simulate.ts`, `src/utils/random-returns.tsx`, `src/utils/segmented-withdrawal.tsx`, `src/utils/sparplan-utils.ts`, `src/utils/historical-data.ts`, `src/utils/inflation-adjustment.ts`, `src/utils/tax-progression.ts`, `src/utils/risk-metrics.ts`, `src/utils/value-at-risk.ts`, `src/utils/sensitivity-analysis.ts`, `src/utils/stress-test*.ts`, `src/utils/withdrawal-strategy-*.ts`.
- **Problem:** `src/utils/` mixes calculation, storage, export and UI helpers. The calculation has no clear home.
- **Goal:** Do step 4 first. Move each listed file that does not use `react`, `window`, `document` or `localStorage` to `src/domain/`. Rename `.tsx` files without JSX to `.ts`. Rewrite the imports to `@domain/<name>`. Remove the re-exports from step 3.
- **Acceptance test:** `rg -l "from 'react'|localStorage|window\.|document\." src/domain -g '!*.test.*'` finds no file. The golden master test passes.

### Architecture step 6: ESLint import boundaries

- **Rank:** Maintenance model. Total 26/40 (reach 8, safety 8, speed 4, unblocks 6). Effort S. Estimate.
- **Area:** architecture, ci, tech-debt.
- **Code:** `eslint.config.js`, `docs/ARCHITECTURE.md`.
- **Problem:** No rule keeps the layers apart. A new feature can import React or `localStorage` into the calculation again.
- **Goal:** Do step 5 first. Add a config block for `src/domain/**` with `no-restricted-imports`. Forbid the paths `react`, `react-dom`, `~/components/*`, `~/hooks/*`, `~/contexts/*`, `jspdf` and `@e965/xlsx`. Add `no-restricted-globals` for `localStorage`, `window` and `document`. Use `error`, not `warn`.
- **Acceptance test:** A file in `src/domain/` that imports `react` fails `npm run lint`. Remove the test file before the commit. `npm run lint` passes on `master`.

### Architecture step 7: One storage layer with migrations

- **Rank:** Maintenance model. Total 27/40 (reach 7, safety 9, speed 4, unblocks 7). Effort M. Estimate.
- **Area:** architecture, persistence, tech-debt.
- **Code:** new folder `src/infrastructure/storage/`, `src/utils/storage-helpers.ts`, `src/utils/config-storage.ts`, `src/utils/profile-storage.ts`, `src/utils/scenario-storage.ts`, `src/utils/custom-goals.ts`, `src/utils/report-config-storage.ts`, `src/utils/tutorial-progress.ts`, `src/utils/dashboard-preferences.ts`.
- **Problem:** Eight files use `localStorage` directly. `config-storage.ts` returns the defaults when the version does not match. The user loses the saved configuration.
- **Goal:** Move the eight files to `src/infrastructure/storage/`. Change each file to use `storage-helpers.ts` only. Add `migrations.ts` with a list of functions `(data: unknown) => unknown`, one for each version step. Apply the migrations in `loadConfiguration` before the version check. Keep all storage keys.
- **Acceptance test:** A test saves data with version 0 and a missing field. `loadConfiguration` returns the data with the default value for the field. `rg -l localStorage src -g '!*.test.*'` finds files in `src/infrastructure/storage/` only.

### Architecture step 8: One configuration type with zod

- **Rank:** Maintenance model. Total 26/40 (reach 8, safety 8, speed 4, unblocks 6). Effort M. Estimate.
- **Area:** architecture, persistence, tech-debt.
- **Code:** new file `src/domain/types/simulation-config.ts`, `src/utils/config-storage.ts`, `src/contexts/helpers/config-types.ts`, `src/contexts/helpers/default-config.ts`, `src/domain/predefined-scenarios.ts`.
- **Problem:** `SavedConfiguration`, `ExtendedSavedConfiguration` and `DefaultConfiguration` describe the same data. Each new setting needs changes in many files. Loaded data has no runtime check.
- **Goal:** Do step 7 first. Write one zod schema `SimulationConfigSchema` and derive the type `SimulationConfig` with `z.infer`. Make the three old types aliases of `SimulationConfig`. Validate loaded data with `safeParse`. Fill missing fields from `createDefaultConfiguration()`.
- **Acceptance test:** A test loads data with one invalid field and checks that the result has the default value for this field. A test checks that `createDefaultConfiguration()` passes `SimulationConfigSchema.parse`.

### Architecture step 9: One engine entry point `runPlan`

- **Rank:** Maintenance model. Total 27/40 (reach 8, safety 9, speed 4, unblocks 6). Effort M. Estimate.
- **Area:** architecture, tech-debt.
- **Code:** new file `src/domain/engine/run-plan.ts`, `src/contexts/hooks/execution/`, `src/hooks/useWithdrawalCalculations.helpers.ts`, `src/hooks/useDataExport.ts`, `src/utils/enhanced-summary.ts`.
- **Problem:** Four call sites build the parameters of `calculateWithdrawal` themselves. A new setting must be added in each place. The export can show other values than the screen.
- **Goal:** Do step 8 first. Write `runPlan(config: SimulationConfig): PlanResult`. `PlanResult` holds the savings result and the withdrawal result. Move the parameter assembly from `buildSimulationParams.ts` and `useWithdrawalCalculations.helpers.ts` into `run-plan.ts`. Change the four call sites to call `runPlan`.
- **Acceptance test:** `rg "calculateWithdrawal\(" src -g '!*.test.*'` finds only `src/domain/`. A test checks that `useDataExport` and the screen get the same final capital for one configuration. The golden master test passes.

## Priority 3

### Crypto tax rules

- **Rank:** Feature model. Total 25/40 (use 6, tax 8, harmony 6, safety 5). Effort M. Estimate.
- **Area:** feature, tax.
- **Code:** `src/utils/tax-constants.ts`, new file `src/utils/crypto-tax.ts`, `src/utils/fifo-cost-basis.test.ts` (existing FIFO tests).
- **Problem:** The app has no rule for the holding period of one year and no limit of 600 EUR for private sales.
- **Decision needed:** Name the tax year for the limit. The law changes the limit over time.
- **Goal:** Calculate the tax of a crypto sale with FIFO. Show a warning when the user sells inside the holding period. Show the income tax that applies.
- **Acceptance test:** A test sells after 364 days and after 366 days and checks the tax. A test checks the result at, below and above the limit.

### Donation optimization

- **Rank:** Feature model. Total 22/40 (use 5, tax 7, harmony 5, safety 5). Effort M. Estimate.
- **Area:** feature, tax, optimization.
- **Code:** new file `src/utils/donation-optimization.ts`, `src/utils/tax-constants.ts`.
- **Problem:** The app does not show the effect of a donation on the tax.
- **Goal:** Calculate the maximum deduction of 20 % of the total income. Compare one large donation with the same total over several years.
- **Acceptance test:** A test checks that a donation above the limit gives the limit as deduction. A test checks the carry-forward into the next year.

### Test coverage check in CI

- **Rank:** Maintenance model. Total 24/40 (reach 8, safety 7, speed 5, unblocks 4). Effort S. Estimate.
- **Area:** ci, tests, tech-debt.
- **Code:** `.github/workflows/ci.yml`, `vitest.config.ts`, `package.json` (script `test:coverage`).
- **Problem:** The script `test:coverage` exists, but the CI workflow does not run it. A pull request can lower the coverage without a signal.
- **Goal:** Add a CI job that runs `npm run test:coverage`. Set a minimum threshold in `vitest.config.ts` that equals the current value.
- **Acceptance test:** A pull request that removes a test file and lowers the coverage below the threshold fails the CI job.

### Architecture step 10: Split `SimulationContext` into a store with slices

- **Rank:** Maintenance model. Total 24/40 (reach 9, safety 5, speed 6, unblocks 4). Effort L. Estimate.
- **Area:** architecture, performance, tech-debt.
- **Code:** `src/contexts/SimulationContext.tsx`, `src/contexts/hooks/state/`, `src/contexts/useSimulation.ts`, new folder `src/state/`.
- **Problem:** `SimulationContext` has approximately 70 values with one setter each. 66 files call `useSimulation()`. Each change renders all these components again.
- **Decision needed:** Choose a store: `useSyncExternalStore` with a small own store, or the library `zustand`.
- **Goal:** Do step 9 first. Keep the store state as one `SimulationConfig` object. Add one `update(patch)` action. Add selector hooks for each slice, for example `useTaxConfig()`, `useSavingsPlan()` and `useWithdrawalConfig()`. Keep `useSimulation()` as a compatibility wrapper. Move the consumers to selector hooks in later pull requests, one feature folder for each pull request.
- **Acceptance test:** A test renders two components that read different slices. A change of one slice renders only its component again. All existing tests pass.

### Architecture step 11: Move the export code into `src/infrastructure/export/`

- **Rank:** Maintenance model. Total 21/40 (reach 5, safety 5, speed 4, unblocks 4). Effort S. Estimate.
- **Area:** architecture, performance, tech-debt.
- **Code:** `src/utils/pdf-export.ts`, `src/utils/excel-export.ts`, `src/utils/data-export.ts`, `src/utils/parameter-export.ts`, `src/services/report-generation.ts`, `src/components/DataExport.tsx`.
- **Problem:** `jspdf` and `@e965/xlsx` are large. The main bundle loads them, also when the user does not export.
- **Goal:** Move the files to `src/infrastructure/export/`. Load `jspdf` and `@e965/xlsx` with `await import(...)` inside the export function.
- **Acceptance test:** `npm run build` shows `jspdf` and `xlsx` in separate chunks. A test exports a PDF and an Excel file and checks that the function returns data.

### Architecture step 12: Feature folders for the components

- **Rank:** Maintenance model. Total 21/40 (reach 8, safety 2, speed 7, unblocks 4). Effort L. Estimate.
- **Area:** architecture, tech-debt.
- **Code:** `src/components/` (256 files), `src/hooks/` (102 files), new folder `src/features/`.
- **Problem:** `src/components/` is one flat folder. A maintainer cannot see which files belong to one feature.
- **Goal:** Do step 10 first. Make one pull request for each feature: `tax`, `withdrawal`, `savings-plan`, `pension`, `insurance`, `real-estate`, `risk`, `goals`, `comparison`, `export`, `education`. Move the components and their hooks with `git mv` to `src/features/<name>/`. Keep `src/components/ui/` for shared primitives. Add one `index.ts` for each feature that exports only the public components.
- **Acceptance test:** For each pull request, lint, typecheck, test and build pass with the same test count. After the last pull request, `src/components/` holds only `ui/`.

## Priority 4

### Typecheck job in CI

- **Rank:** Maintenance model. Total 19/40 (reach 6, safety 6, speed 4, unblocks 3). Effort S. Estimate.
- **Area:** ci, tech-debt.
- **Code:** `.github/workflows/ci.yml`, `package.json` (script `typecheck`).
- **Problem:** `npm run typecheck` is a script of the project, but the CI workflow has the jobs build and lint only.
- **Goal:** Add a CI job that runs `npm run typecheck`.
- **Acceptance test:** A pull request with a type error fails the new job.

## Priority 5

No open entry.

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
