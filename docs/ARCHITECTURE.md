# Architecture

This file describes the target architecture of zinszins-simulation. `ROADMAP.md` lists the steps that move the code to this target. Each step is one small pull request.

Write this file in ASD-STE100 Simplified Technical English.

## Current state (December 2026)

- `src/domain/` holds the pure calculation modules, for example `simulate.ts`, `random-returns.ts` and `withdrawal-strategy-*.ts`. The alias `@domain/*` points to this folder. Three non-test files still import from outside: `value-at-risk.ts` and `sensitivity-analysis.ts` use `~/utils/business-constants`, and `withdrawal-strategy-utils.ts` uses `~/types`.
- `src/infrastructure/storage/` holds all `localStorage` access. `storage-helpers.ts` is the only file that calls `localStorage`. `migrations.ts` holds one migration function for each storage version. `loadConfiguration` applies them before the version check.
- `src/infrastructure/export/` holds the export code: `pdf-export.ts`, `excel-export.ts`, `data-export.ts`, `parameter-export.ts` and `report-generation.ts`. Only `pdf-export.ts` and `excel-export.ts` use `jspdf` and `@e965/xlsx`. They load both with `await import(...)` inside the export function, so each library has its own chunk. The PDF and Excel export functions are `async`. `DataExport.tsx` stays in `src/components/` until step 12.
- `src/utils/` holds helpers, for example `calculation-colors.ts` and `currency.ts`.
- `src/features/tax/` holds the tax components and their tests (100 files). `index.ts` exports the public components: `TaxConfiguration`, `TaxOptimizationInfo`, `VorabpauschaleExplanationModal`, `TaxBurdenAnalysisCard` and `ImmobilienSteueroptimierungForm`. Code outside the folder imports from `~/features/tax`. One exception exists: `ImmobilienSteueroptimierungCard` imports `ImmobilienSteueroptimierungForm` by deep path, because `TaxConfiguration` imports the card and the barrel would form a cycle. No tax hook exists in `src/hooks/`.
- `src/features/withdrawal/` holds the withdrawal components, their hooks and their tests (110 files). The hooks are in `src/features/withdrawal/hooks/`. `index.ts` exports `EntnahmeView`, `WithdrawalPlan` and `useWithdrawalConfig`. Code outside the folder imports from `~/features/withdrawal`. The hooks `useWithdrawalCalculations.helpers` and `useWithdrawalCalculations.types` are used by `useComparisonResults` and `useSegmentedComparisonResults` in `src/features/comparison/hooks/`. `useWithdrawalData` is used by a test in `src/hooks/`. These files import them by deep path, because they are not public API. Inside the folder, files import each other by deep path and never through the barrel. `TaxConfiguration` in `features/tax` imports `useWithdrawalConfig` by deep path, because `features/withdrawal` imports the barrel of `features/tax` and the barrel of `features/withdrawal` would form a cycle.
- `src/features/savings-plan/` holds the savings-plan components and their tests (48 files): `SparenView`, `SavingsPlan`, `SparplanEingabe*`, `SavedSparplansList*`, `DynamicSavingsRateConfiguration`, `SavingsRateKPI`, `SavingsPhaseMonteCarloAnalysis`, the folders `sparplan/` and `sparplan-forms/`, and `useSparplanManagement`. No savings-plan hook existed in `src/hooks/`. `index.ts` exports `SparenView`, `SavingsPlan`, `SavingsPhaseMonteCarloAnalysis` and `SavingsRateKPI`. Code outside the folder imports from `~/features/savings-plan`. Inside the folder, files import each other by deep path and never through the barrel.
- `src/features/pension/` holds the pension components, their hook and their tests (59 files): `StatutoryPensionConfiguration`, `EMRenteConfiguration`, `BetriebsrenteConfiguration`, `RuerupRenteConfiguration`, `RuerupVsEtfComparisonCard`, `PensionComparisonTool`, `PensionGapAnalysis`, `PensionGapKPI`, `PensionTopUpCard`, the folders `statutory-pension/`, `pension-comparison/`, `ruerup/` and `EMRenteConfiguration/`, and `hooks/usePensionCalculations`. `index.ts` exports `CoupleStatutoryPensionConfiguration`, `EMRenteConfiguration`, `PensionComparisonTool`, `PensionGapAnalysis`, `PensionGapKPI`, `PensionTopUpCard` and `RuerupVsEtfComparisonCard`. Code outside the folder imports from `~/features/pension`. Inside the folder, files import each other by deep path and never through the barrel. `BetriebsrenteConfiguration`, `RuerupRenteConfiguration` and `usePensionCalculations` have no caller outside the folder, so the barrel does not export them.
- `src/components/bucket-strategy/`, `KapitalerhaltConfiguration.tsx` and `ConfigurableSlider.tsx` stay in `src/components/`, because `src/features/comparison/strategy/BaseStrategyConfiguration` uses them too. `src/components/dynamic-spending/` stays there too, because `DynamicSpendingConfiguration` uses it. The moved withdrawal files import them from `~/components`. Move them with the feature folder that owns them. `src/components/withdrawal-card/` (`TaxSection`, `IncomeTaxSection`), the `SegmentReturn*` components and `src/components/overview/WithdrawalPhaseSection.tsx` also stay in `src/components/`. Move them in a later step.
- `src/features/insurance/` holds the insurance components, their hooks and their tests (57 files): `HealthCareInsuranceConfiguration`, `HealthCareInsuranceContent`, `CareInsuranceConfiguration`, `TermLifeInsuranceConfiguration`, `InsuranceCostOverview`, the folder `health-insurance/` and the folder `hooks/` with the health care handler hooks (`useHealthCareInsuranceHandlers`, `usePerson1Handlers`, `usePerson2Handlers` and their parts). `index.ts` exports `CareInsuranceConfiguration`, `TermLifeInsuranceConfiguration`, `InsuranceCostOverview`, `HealthCareInsuranceContent`, the type `HealthCareInsuranceChangeHandlers` and `useHealthCareInsuranceHandlers`. `src/components/AdditionalConfigSections` imports from `~/features/insurance`. `features/tax` and `features/withdrawal` import `InsuranceCostOverview`, `HealthCareInsuranceContent`, `HealthCareInsuranceChangeHandlers` and `useHealthCareInsuranceHandlers` by deep path, because `InsuranceCostOverview` imports the barrel of `features/withdrawal` and a barrel import back would form a cycle. Inside the folder, files import each other by deep path and never through the barrel. `CareCostConfiguration` stays in `src/components/`, because it is a planning component of the care cost feature.
- `src/features/real-estate/` holds the real-estate components and their tests (39 files): `RealEstateConfigurations`, `ImmobilienLeverageComparison`, `EigenheimVsMieteComparison`, the folders `immobilien-leverage/`, `eigenheim-vs-miete/` and `teilverkauf/`, and the property components of `other-income/` (`RealEstateConfigSection`, `RealEstateDetails` and their inputs). No real-estate hook existed in `src/hooks/`. `index.ts` exports `RealEstateConfigurations`, `RealEstateConfigSection` and `RealEstateDetails`. Code outside the folder imports from `~/features/real-estate`. `HomePageConfigurationSection` loads `EigenheimVsMieteComparison` with a lazy `import()` by deep path, to keep the chunk split. `ImmobilienSteueroptimierungCard` stays in `src/components/`, because `TaxConfiguration` uses it. Move it in a later step. Inside the folder, files import each other by deep path and never through the barrel.
- `src/features/risk/` holds the risk components, their hooks and their tests (62 files, 63 with `index.ts`): `RiskAssessment`, `RiskAnalysisPanels`, `RiskMetricsContainer`, `RiskMetricsDisplay`, `RiskEventConfiguration`, `MonteCarloAnalysis*`, `StressTest*`, `DrawdownAnalysis`, `VaRDisplay`, `TailRiskHedgingCard`, `CurrencyRiskConfiguration`, `SequenceRiskAnalysisCard`, `BlackSwanEventConfiguration`, the folders `black-swan/` and `sequence-risk/`, and the folder `hooks/` with `useRiskAssessmentData`, `useRiskCalculations` and `useRiskEventHandlers`. `index.ts` exports `RiskAssessment`, `MonteCarloAnalysis`, `MonteCarloAnalysisDisplay`, `CurrencyRiskConfiguration`, `TailRiskHedgingCard` and `SequenceRiskAnalysisCard`. Code outside the folder imports from `~/features/risk`. The risk hooks have no caller outside the folder, so the barrel does not export them. `RiskEventConfiguration` imports `InflationScenarioConfiguration` from `src/components/`, because it stays there until a later step. Inside the folder, files import each other by deep path and never through the barrel.
- `src/features/goals/` holds the goals components and their tests (18 files, 19 with `index.ts`): `FinancialGoalsConfiguration`, `FinancialGoalsKPIDashboard`, `CustomGoalTrackerCard`, `MilestoneTrackerCard` and the folder `financial-goals/`. No goals hook existed in `src/hooks/`. `index.ts` exports `MilestoneTrackerCard`, `CustomGoalTrackerCard` and `FinancialGoalsKPIDashboard`. Code outside the folder imports from `~/features/goals`. `HomePageConfigurationSection` and `PlanningConfigurations` load `FinancialGoalsConfiguration` with a lazy `import()` by deep path, because it is a default export and keeps the chunk split. Inside the folder, files import each other by deep path and never through the barrel.
- `src/features/comparison/` holds the comparison components, their hooks and their tests (37 files, 38 with `index.ts`): `ComparisonTable*`, `ComparisonMetrics`, `ComparisonResults`, `ComparisonScenarioCard`, `SegmentedComparison*`, `ScenarioComparisonChart`, `CapitalGrowthScenarioComparison`, `AccountTypeComparisonCard`, `RebalancingComparisonCard`, the folder `strategy/` (`BaseStrategyConfiguration`, `ComparisonStrategyCard`, `withdrawal-strategy-constants`) and the folder `hooks/` with `useComparisonData`, `useComparisonResults` and `useSegmentedComparisonResults`. `index.ts` exports `AccountTypeComparisonCard` and `RebalancingComparisonCard`. `features/tax` imports them from `~/features/comparison`. `features/withdrawal` imports the other comparison components, the strategy files and the hooks by deep path, because they are not public API and `SegmentedComparisonConfiguration` imports `WithdrawalSegmentForm` from `features/withdrawal`. `AnalysenWerkzeugeSection` loads `CapitalGrowthScenarioComparison` with a lazy `import()` by deep path, to keep the chunk split. Inside the folder, files import each other by deep path and never through the barrel.
- `src/components/` has the remaining component files in one flat folder. The other 2 feature folders are still open.
- `src/state/` holds the simulation store. `createSimulationStore` is a small own store for `useSyncExternalStore` (no `zustand`). The state is one flat object, `SimulationStoreState`. It has the fields of `SimulationConfig`, the runtime values and the results. `update(patch)` merges a patch and notifies the listeners only when a value changes. `createSetters` builds one `setX(value | updater)` function for each key. Selector hooks read one slice each: `useTaxConfig`, `useReturnConfig`, `useScenarioConfig`, `useInflationConfig`, `useSavingsPlan`, `useLifePlanning`, `useWithdrawalConfig`, `useGoalsAndInsurance` and `useSimulationResults`. A slice hook compares the selection shallowly. A component that uses a slice hook renders again only when a value of its slice changes, if its parent does not render it again. A parent that calls `useSimulation()` still renders on each change. `useSimulationSelector(selector, isEqual?)` is the base for own selections.
- `SimulationProvider` creates one store and provides it through `SimulationStoreContext`. `useSimulation()` stays as the compatibility wrapper. It still returns all values and setters and renders on each change. 66 files call it and still migrate to the selector hooks, one feature folder for each pull request.
- `src/domain/types/simulation-config.ts` holds `SimulationConfigSchema` (zod) and the derived type `SimulationConfig`. `SavedConfiguration` and `ExtendedSavedConfiguration` are aliases of it. `DefaultConfiguration` adds the fields that `createDefaultConfiguration()` always sets. `loadConfiguration` validates stored data with `safeParse` and replaces each invalid field with its default. `SimulationContextState` is still a separate type.
- `src/domain/engine/run-plan.ts` holds `runPlan(config, options)`. It is the one entry point for a full simulation and returns `PlanResult` (`savings` and `withdrawal`). `withdrawal-params.ts` holds the one assembly of the parameters of `calculateWithdrawal`. The screen (`useWithdrawalData`, `useSimulationExecution`), the export (`useDataExport`) and the overview summary (`enhanced-summary.ts`) call `runPlan`. `calculateWithdrawal` is called only inside `src/domain/`. The export uses the same settings as the screen. Without a withdrawal form value, it uses the 4 % rule with 5 % return up to the global end year.

## Target layers

```text
src/
  app/             App shell, routing, providers
  features/<name>/ Components and hooks of one feature
  components/ui/   Shared UI primitives (shadcn)
  state/           Simulation store, slices and selector hooks
  domain/          Pure calculation, no React, no browser API
    types/         Shared domain types
    engine/        runPlan(): the one entry point for a full simulation; withdrawal-params.ts builds the parameters
  infrastructure/
    storage/       All localStorage access, versioned with migrations
    api/           Bundesbank API
    export/        PDF, Excel, CSV and parameter export
```

## Dependency rules

An arrow means "can import from".

```text
app -> features -> state -> domain
app -> features -> components/ui
features -> infrastructure -> domain
state -> infrastructure/storage
```

- `domain/` imports only from `domain/`. It does not import `react`, `window`, `document` or `localStorage`.
- Only `infrastructure/storage/` uses `localStorage`, and only `storage-helpers.ts` calls it. Each storage version change needs one function in `migrations.ts`.
- Only `infrastructure/export/` imports `jspdf` and `@e965/xlsx`. It loads them with a dynamic `import()`.
- `features/` calls `domain/engine/` or a selector hook. It does not assemble the parameters of `simulate` or `calculateWithdrawal` itself.
- ESLint enforces the rules for `domain/` as errors. The block for `src/domain/**` in `eslint.config.js` uses `no-restricted-imports` and `no-restricted-globals`. It also applies to test files in `src/domain/`.
- The test `src/architecture/eslint-boundaries.test.ts` checks that these ESLint rules stay active.
- A block in `eslint.config.js` forbids a static value import of `jspdf` and `@e965/xlsx` in all non-test files of `src/`. A type import is allowed. The test `src/infrastructure/export/export-libraries.test.ts` runs the PDF and Excel export with the real libraries.
- The rules for `infrastructure/` and `features/` need ESLint blocks too. Add each block in the step that creates the folder.

## Import paths

- Use the alias `@domain/*` for `src/domain/*`.
- Use the alias `~/*` for all other files in `src/`.
- Define each alias in `tsconfig.json`, `vite.config.ts` and `vitest.config.ts`. Keep the three definitions equal.

## Rules for each architecture step

- Change the structure only. Do not change a calculation result.
- Move files with `git mv`, so that Git keeps the history.
- Rewrite imports with a one-off script outside the repository, for example in `/tmp`. Do not commit the script.
- Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` before the pull request.
- The number of tests must not decrease. Compare the test count of `npm test` before and after the change.
