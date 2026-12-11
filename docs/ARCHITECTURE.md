# Architecture

This file describes the target architecture of zinszins-simulation. `ROADMAP.md` lists the steps that move the code to this target. Each step is one small pull request.

Write this file in ASD-STE100 Simplified Technical English.

## Current state (December 2026)

- `helpers/` holds 91 calculation modules outside `src/`. `src/` imports them with relative paths, for example `../../helpers/withdrawal`. The code has more than 560 of these imports.
- 14 files in `helpers/` import from `src/`, for example `BasiszinsConfiguration` from `src/services/bundesbank-api.ts` and `WithdrawalFrequency` from `src/utils/config-storage.ts`. The two folders have a circular dependency.
- `src/utils/` mixes pure calculation (`simulate.ts`, `random-returns.tsx`), browser storage (`config-storage.ts`, `profile-storage.ts`), file export (`pdf-export.ts`, `excel-export.ts`) and UI helpers (`calculation-colors.ts`).
- `src/components/` has 256 component files in one flat folder.
- `SimulationContext` has approximately 70 values, each with its own setter. 66 files call `useSimulation()`. Each change of one value renders all consumers again.
- Four types describe the same configuration: `SavedConfiguration`, `ExtendedSavedConfiguration`, `DefaultConfiguration` and `SimulationContextState`.
- Four call sites start `calculateWithdrawal` with their own parameter assembly: `useWithdrawalCalculations.helpers.ts` (two times), `useDataExport.ts` and `enhanced-summary.ts`.
- `config-storage.ts` replaces a saved configuration with the defaults when the storage version changes. The user loses the data.
- `vitest.config.ts` uses the folder `app/`, which does not exist, for the coverage and for the alias `~/`.

## Target layers

```text
src/
  app/             App shell, routing, providers
  features/<name>/ Components and hooks of one feature
  components/ui/   Shared UI primitives (shadcn)
  state/           Simulation store, slices and selector hooks
  domain/          Pure calculation, no React, no browser API
    types/         Shared domain types
    engine/        runPlan(): the one entry point for a full simulation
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
- Only `infrastructure/storage/` uses `localStorage`.
- Only `infrastructure/export/` imports `jspdf` and `@e965/xlsx`. It loads them with a dynamic `import()`.
- `features/` calls `domain/engine/` or a selector hook. It does not assemble the parameters of `simulate` or `calculateWithdrawal` itself.
- ESLint rules (`no-restricted-imports`) enforce these rules. The ESLint step in `ROADMAP.md` adds them.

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
