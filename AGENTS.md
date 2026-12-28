# AGENTS.md

Concise guide for AI coding agents working in `zinszins-simulation`.

## Project Overview

`zinszins-simulation` is a German compound-interest, tax, and retirement planning calculator built with:

- **Framework:** React 19, TypeScript 5.9, Vite 7
- **UI & Styling:** Tailwind CSS v4, shadcn/ui (Radix UI), Lucide icons
- **Testing:** Vitest 4 (`jsdom`), React Testing Library
- **Runtime:** Node.js `>=22`

## Setup & Commands

Always run `npm ci` first in a fresh clone or worktree if `node_modules/` is missing.

```bash
npm ci                # Install dependencies (Node >=22)
npm run typecheck     # TypeScript check (tsc)
npm run lint          # Runs prelint (typecheck), ESLint (--max-warnings 0), and postlint (markdownlint-cli2 "**/*.md")
npm test              # Runs pretest (npm run lint) then Vitest (8,300+ tests across 575+ files)
npm run build         # Production Vite build
```

Rules for checks:

- **0 warnings allowed:** `npm run lint` enforces `--max-warnings 0` and checks all `.md` files with `markdownlint-cli2`.
- **No `eslint-disable` comments:** Fix the underlying issue instead of suppressing ESLint rules.
- **`no-console: 'error'`:** Never leave `console.*` calls in non-test source files (only allowed in tests and `demos/**/*.ts`).

## Architecture & Dependency Boundaries

Read `docs/ARCHITECTURE.md` before structural or cross-layer changes. Key rules enforced by `eslint.config.js` and `src/architecture/eslint-boundaries.test.ts`:

- **Path aliases:**
  - `@domain/*` → `src/domain/*`
  - `~/*` → `src/*`
- **Layer rules:**
  - `src/domain/`: Pure TypeScript calculations only. Must NOT import `react`, `react-dom`, `~/*`, or use browser globals (`window`, `document`, `localStorage`).
  - `src/infrastructure/`: Storage, API, and export code. Must NOT import `react`, `react-dom`, `~/features/*`, `~/pages/*`, or `~/components/*`.
  - `src/state/`: Simulation store and selector hooks. Must NOT import `~/features/*`, `~/pages/*`, or `~/components/*`.
  - **`localStorage`:** Only `src/infrastructure/storage/storage-helpers.ts` may access `localStorage`. Schema changes require a migration function in `src/infrastructure/storage/migrations.ts`.
  - **Heavy export libraries:** `jspdf` and `@e965/xlsx` may only be imported dynamically (`await import(...)`) inside `src/infrastructure/export/` (type imports are allowed elsewhere).
  - **Feature folders (`src/features/<name>/`):** Intra-feature imports use relative paths; cross-feature imports use the feature barrel `~/features/<name>` (except documented lazy-chunk or cycle-avoidance deep imports).

## State Management

State lives in `src/state/` using a custom `useSyncExternalStore` store (`SimulationStoreContext`, `SimulationStoreState`):

- **Use slice selector hooks** from `~/state`: `useTaxConfig`, `useReturnConfig`, `useScenarioConfig`, `useInflationConfig`, `useSavingsPlan`, `useLifePlanning`, `useWithdrawalConfig`, `useGoalsAndInsurance`, `useSimulationResults`.
- **Custom selections & store access:** Use `useSimulationSelector(selector, isEqual?)`, `useSimulationUpdate()`, `useSimulationSetters()`, or `useSimulationStore()`.
- **Do NOT use `useSimulation()`** — it has been removed.

## Roadmap & PR Rules

- Follow `ROADMAP.md` in priority order (Priority 1 first) unless instructed otherwise.
- Remove a completed `ROADMAP.md` entry in the PR that finishes it, and document the feature in `README.md` and `FEATURES.md`.
- **Domain constraints (see `FEATURES.md`):**
  - Calculations must be **deterministic** (no ML/AI forecasting).
  - Implement **German tax law only** (no foreign tax systems).
  - No user accounts, cloud storage, or PWA/service-worker features.
- Keep `docs/ARCHITECTURE.md` and `ROADMAP.md` in ASD-STE100 Simplified Technical English.
