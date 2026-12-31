# Architecture

This file describes the target architecture of zinszins-simulation. `ROADMAP.md` lists the steps that move the code to this target. Each step is one small pull request.

Write this file in ASD-STE100 Simplified Technical English.

## Current state (December 2026)

- `src/domain/` holds the pure calculation modules, for example `simulate.ts`, `random-returns.ts`, `withdrawal-strategy-*.ts`, `portfolio-optimization.ts`, `donation-optimization.ts`, `crypto-tax.ts`, `milestone-tracker.ts`, `retirement-readiness-score.ts` and `tax-constants.ts`, and split sub-packages (`health-care-insurance/`, `withdrawal/`, `other-income/`, `engine/`, `types/`, `test-utils/`). The alias `@domain/*` points to this folder. No file in `src/domain/` imports from `~/*`.
- `src/infrastructure/storage/` holds all `localStorage` access. `storage-helpers.ts` is the only file that calls `localStorage`. `migrations.ts` holds one migration function for each storage version. `loadConfiguration` applies them before the version check.
- `src/infrastructure/api/` holds external API clients, including `bundesbank-api.ts`.
- `src/infrastructure/export/` holds the export code: `pdf-export.ts`, `excel-export.ts`, `data-export.ts` (and its split submodule `data-export/`), `parameter-export.ts` and `report-generation.ts`. Only `pdf-export.ts` and `excel-export.ts` use `jspdf` and `@e965/xlsx`. They load both with `await import(...)` inside the export function, so each library has its own chunk. The PDF and Excel export functions are `async`. `DataExport.tsx` is in `src/features/export/`.
- `src/contexts/` holds the React contexts, including `navigation-context.ts` (case-safe lowercase filename alongside `NavigationContext.tsx`), `DashboardPreferencesContext.ts` and `SimulationContext.tsx`.
- `src/utils/` holds shared helpers such as `calculation-colors.ts`, `currency.ts`, `config-mappers.ts` and `tax-constants.ts` (which re-exports the tax constants from `@domain/tax-constants`).
- `src/components/` holds only `ui/`. The shared primitives `ConfigurableSlider`, `PercentageSlider` and `OptimizationModeRadioGroup` are in `src/components/ui/`.

### Feature folders (`src/features/`)

Inside each feature folder, files import each other by relative/deep path and never through the feature barrel (`index.ts`). Code outside a feature imports from its barrel (`~/features/<name>`), except where lazy chunk splits or cycle avoidance require a deep path:

- `src/features/tax/`: holds the tax components and their tests. `index.ts` exports `TaxConfiguration`, `TaxOptimizationInfo`, `VorabpauschaleExplanationModal`, `TaxBurdenAnalysisCard`, `ImmobilienSteueroptimierungForm` and `TaxSuggestionsCard`. `TaxConfiguration` renders only tax components and accepts `children` and optional `einkommensteuersatz` props, so it has no cross-feature imports. `ImmobilienSteueroptimierungCard` in `features/sonstiges` imports `ImmobilienSteueroptimierungForm` from `~/features/tax`.
- `src/features/shell/`: holds the app shell components (`Header`, `MainNavigation`, `CollapsibleNavigation`, `BurgerNavigation`, `WizardNavigation`, `KeyboardShortcutsHelp`, `DashboardCustomization`, `HomePage*` sections, `TaxToolsSection`, `ErrorBoundary`). `index.ts` exports `ErrorBoundary` and `HomePageLayout`. `TaxToolsSection` and `TaxExtendedTools` compose `TaxConfiguration` with the cross-feature tool cards for `HomePageConfigurationSection` and `SteuerKonfigurationSection`. `SonstigesView` imports `HomePageSpecialEvents` and `SteuerKonfigurationSection` lazy-loads `TaxToolsSection` by deep path to avoid barrel cycles with `features/sonstiges`. `StickyOverview` in `features/planning` imports `BurgerNavigation` by deep path.
- `src/features/withdrawal/`: holds the withdrawal components and their hooks (`hooks/`). `index.ts` exports `EntnahmeView`, `WithdrawalPlan` and `useWithdrawalConfig`. `useWithdrawalCalculations.helpers` and `useWithdrawalCalculations.types` are imported by deep path from `features/comparison/hooks/`, and `useWithdrawalData` from a test in `src/hooks/`.
- `src/features/savings-plan/`: holds the savings-plan components (`SparenView`, `SavingsPlan`, `SparplanEingabe*`, `SavedSparplansList*`, `DynamicSavingsRateConfiguration`, `SavingsRateKPI`, `SavingsPhaseMonteCarloAnalysis`, `sparplan/`, `sparplan-forms/`, `useSparplanManagement`). `index.ts` exports `SparenView`, `SavingsPlan`, `SavingsPhaseMonteCarloAnalysis` and `SavingsRateKPI`.
- `src/features/pension/`: holds the pension components (`StatutoryPensionConfiguration`, `EMRenteConfiguration`, `BetriebsrenteConfiguration`, `RuerupRenteConfiguration`, `RuerupVsEtfComparisonCard`, `PensionComparisonTool`, `PensionGapAnalysis`, `PensionGapKPI`, `PensionTopUpCard`, `VersorgungsbezugCard`, `SurvivorPensionCard`) and `hooks/usePensionCalculations`. `index.ts` exports the public pension components.
- `src/features/return-config/`: holds the return, inflation, portfolio and sub-strategy components and `hooks/useSegmentRandomReturnHandlers`. `index.ts` exports the public return, inflation, multi-asset, benchmark, selling-strategy and withdrawal-card tax components. `HomePageAnalysisSection` and `GrundeinstellungenSection` lazy-load `PortfolioPerformanceDashboard` and `BenchmarkConfiguration` by deep path for chunk splitting. `src/utils/format-with-inflation.ts` imports `inflation-helpers` and `features/risk` imports `InflationScenarioConfiguration` by deep path to avoid barrel cycles.
- `src/features/insurance/`: holds the insurance components and `hooks/` (`useHealthCareInsuranceHandlers` and helpers). `index.ts` exports `CareInsuranceConfiguration`, `TermLifeInsuranceConfiguration`, `InsuranceCostOverview`, `HealthCareInsuranceContent`, `HealthCareInsuranceChangeHandlers` and `useHealthCareInsuranceHandlers`. `features/withdrawal` imports `HealthCareInsuranceContent`, `HealthCareInsuranceChangeHandlers` and `useHealthCareInsuranceHandlers` by deep path because `InsuranceCostOverview` imports `~/features/withdrawal`.
- `src/features/real-estate/`: holds the real-estate components (`RealEstateConfigurations`, `ImmobilienLeverageComparison`, `EigenheimVsMieteComparison`, `RealEstateConfigSection`, `RealEstateDetails`). `index.ts` exports `RealEstateConfigurations`, `RealEstateConfigSection` and `RealEstateDetails`. `HomePageConfigurationSection` lazy-loads `EigenheimVsMieteComparison` by deep path for chunk splitting.
- `src/features/risk/`: holds the risk components and `hooks/`. `index.ts` exports `RiskAssessment`, `MonteCarloAnalysis`, `MonteCarloAnalysisDisplay`, `CurrencyRiskConfiguration`, `TailRiskHedgingCard` and `SequenceRiskAnalysisCard`. `RiskEventConfiguration` imports `InflationScenarioConfiguration` by deep path to avoid a barrel cycle.
- `src/features/goals/`: holds the financial goals and milestone components. `index.ts` exports `MilestoneTrackerCard`, `CustomGoalTrackerCard` and `FinancialGoalsKPIDashboard`. `HomePageConfigurationSection` and `PlanningConfigurations` lazy-load `FinancialGoalsConfiguration` by deep path for chunk splitting.
- `src/features/comparison/`: holds the comparison components, `strategy/` and `hooks/`. `index.ts` exports `AccountTypeComparisonCard` and `RebalancingComparisonCard`. `features/withdrawal` imports the other comparison components and hooks by deep path because `SegmentedComparisonConfiguration` imports `WithdrawalSegmentForm` from `features/withdrawal`. `AnalysenWerkzeugeSection` lazy-loads `CapitalGrowthScenarioComparison` by deep path.
- `src/features/export/`: holds `DataExport` and `hooks/` (`useDataExport`, `useParameterExport`, `useReportGeneration`, `useDataAvailability`). `index.ts` exports `DataExport`. `HomePageAnalysisSection` and `AnalysenWerkzeugeSection` lazy-load `DataExport` by deep path for chunk splitting.
- `src/features/education/`: holds the quiz, glossary and tutorial components and `hooks/useQuizState`. `index.ts` exports `FinancialEducationQuiz`, `GlossaryTerm`, `TutorialManager`, `GlossaryHeader`, `GlossarySearchAndFilter` and `GlossaryTermCard`.
- `src/features/visualization/`: holds the chart, 3D, sensitivity, ranking and behavioral analytics components. `index.ts` exports the public visualization components. `HomePageAnalysisSection`, `AnalysenWerkzeugeSection` and `EntnahmeSimulationDisplay` lazy-load `SensitivityAnalysisDisplay` and `InteractiveChart` by deep path for chunk splitting.
- `src/features/scenarios/`: holds the scenario and profile components. `index.ts` exports `ScenarioManagement` and `ScenarioLibrary`. `HomePageConfigurationSection` and `SonstigesView` lazy-load `ScenarioSelector` and `ProfileManagement` by deep path for chunk splitting.
- `src/features/sonstiges/`: holds `SonstigesView`, `sonstiges-sections/` and life-event/special-case cards (`OtherIncomeConfiguration`, `SpecialEvents`, `CareCostConfiguration`, `AlimonyConfiguration`, `SeveranceCalculatorCard`, `PfaendungsfreibetragCard`, `SozialversicherungsOptimierungCard`, `PartTimeRetirementWorkConfiguration`, `GenerationalWealthTransferConfiguration`, `GiftTax*`, `ImmobilienSteueroptimierungCard`, `ProgressionsvorbehaltConfiguration`). `index.ts` exports `SonstigesView` and `CareCostConfiguration`. `HomePageConfigurationSection`, `HomePageSpecialEvents` and `TaxToolsSection` import the internal cards by deep path because `SonstigesView` imports `HomePageSpecialEvents` and `SteuerKonfigurationSection` lazy-loads `TaxToolsSection`.
- `src/features/planning/`: holds the planning, simulation and overview components and `hooks/`. `index.ts` exports `ActionItemsSection`, `IntroductionSection`, `SummaryStats`, `WealthAccumulationRateKPI` and `CalculationExplanation`. Lazy-loaded configuration panels (`GlobalPlanningConfiguration`, `EmergencyFundConfiguration`, `SimulationConfiguration`, `TimeRangeConfiguration`, `SimulationModeSelector`) and shared internal helpers (`CalculationExplanationModal`, `calculationHelpers` and its split submodule `calculation-helpers/`, `EmergencyFundSection`, `ReverseCalculatorCard`, `SimulationParameters`) are imported by deep path where needed.

### State and domain engine

- `src/state/` holds the simulation store. `createSimulationStore` is a small own store for `useSyncExternalStore` (no `zustand`). The state is one flat object, `SimulationStoreState`. It holds the fields of `SimulationConfig`, runtime values and results. `update(patch)` merges a patch and notifies listeners only when a value changes. `createSetters` builds one `setX(value | updater)` function for each key. Slice selector hooks (`useTaxConfig`, `useReturnConfig`, `useScenarioConfig`, `useInflationConfig`, `useSavingsPlan`, `useLifePlanning`, `useWithdrawalConfig`, `useGoalsAndInsurance`, `useSimulationResults`) compare selections shallowly. `useSimulationSelector(selector, isEqual?)` is the base for custom selections.
- `SimulationProvider` creates one store and provides it through `SimulationStoreContext`. `useSimulation()` was removed; callers use slice selector hooks or `useSimulationSelector`.
- `src/domain/types/simulation-config.ts` holds `SimulationConfigSchema` (zod) and the derived type `SimulationConfig`. `loadConfiguration` validates stored data with `safeParse` and replaces each invalid field with its default.
- `src/domain/engine/run-plan.ts` holds `runPlan(config, options)`. It is the one entry point for a full simulation and returns `PlanResult` (`savings` and `withdrawal`). `withdrawal-params.ts` holds the one assembly of the parameters of `calculateWithdrawal`. Screen hooks (`useWithdrawalData`, `useSimulationExecution`), export (`useDataExport`) and overview summary (`enhanced-summary.ts`) call `runPlan`. `calculateWithdrawal` is called only inside `src/domain/`.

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
- ESLint enforces the rules for `infrastructure/` in non-test files as errors. The block for `src/infrastructure/**` in `eslint.config.js` uses `no-restricted-imports` to forbid imports from `react`, `react-dom`, `~/features/*`, `~/pages/*` and `~/components/*`.
- ESLint enforces the rules for `state/` in non-test files as errors. The block for `src/state/**` in `eslint.config.js` uses `no-restricted-imports` to forbid imports from `~/features/*`, `~/pages/*` and `~/components/*`.
- The test `src/architecture/eslint-boundaries.test.ts` checks that these ESLint rules stay active.
- A block in `eslint.config.js` forbids a static value import of `jspdf` and `@e965/xlsx` in all non-test files of `src/`. A type import is allowed. The test `src/infrastructure/export/export-libraries.test.ts` runs the PDF and Excel export with the real libraries.
- The rules for `features/` need an ESLint block too. Add it in the step that completes the feature boundaries.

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
