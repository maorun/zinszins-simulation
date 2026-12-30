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

## Priority 3

## Priority 4

### Batch multi-scenario Excel and CSV export

- **Rank:** Feature model. Total 18/40 (use 5, tax 0, harmony 6, safety 7). Effort S. Estimate.
- **Area:** feature, infrastructure, ui.
- **Code:** `src/infrastructure/export/`, `src/features/export/`.
- **Problem:** Users can export only the currently active simulation run, requiring manual exports for each saved scenario.
- **Goal:** Add a batch export action that writes all selected saved scenarios into separate sheets of a single Excel workbook or combined CSV summary using dynamic imports.
- **Acceptance test:** Unit tests verify multi-scenario workbook sheet generation, and architecture tests confirm `@e965/xlsx` remains dynamically imported.

### German tax year-preset updater (2024-2027)

- **Rank:** Maintenance model. Total 17/40 (reach 5, safety 6, speed 4, unblocks 2). Effort S. Estimate.
- **Area:** tech-debt, tax, calculation.
- **Code:** `src/domain/tax-constants.ts`, `src/domain/basiszins-table.ts`.
- **Problem:** Annual German tax parameters (Grundfreibetrag, Basiszins, BBG) are spread across constants and require manual updates each January.
- **Goal:** Centralize annual German tax parameter tables by year with strict TypeScript validation and fallback rules for future projection years.
- **Acceptance test:** Unit tests verify exact statutory values for 2024 to 2026 and deterministic fallback behavior for 2027 and later.

### Krankenversicherung family co-insurance limit checker

- **Rank:** Feature model. Total 16/40 (use 5, tax 4, harmony 3, safety 4). Effort S. Estimate.
- **Area:** feature, calculation, ui.
- **Code:** `src/domain/health-care-insurance/`, `src/features/insurance/`.
- **Problem:** Married or retired users in GKV Familienversicherung cannot check whether projected capital gains and rental income exceed the monthly statutory income threshold.
- **Goal:** Add a deterministic check against the annual GKV Familienversicherung income limit (section 10 SGB V) and warn when projected investment income triggers own-contribution liability.
- **Acceptance test:** Unit tests verify threshold breaches after Sparer-Pauschbetrag deduction, and a component test checks the warning indicator.

### Main bundle chunk size optimization

- **Rank:** Maintenance model. Total 16/40 (reach 5, safety 4, speed 4, unblocks 3). Effort S. Estimate.
- **Area:** tech-debt, infrastructure.
- **Code:** `vite.config.ts`, `src/pages/HomePage.tsx`.
- **Problem:** Vite production builds emit chunk size warnings for `HomePage` (>600 kB) and `index` (>1,600 kB).
- **Goal:** Split heavy feature sections and non-critical dialogs into lazy-loaded chunks and tune `manualChunks` in `vite.config.ts` to eliminate chunk warnings.
- **Acceptance test:** `npm run build` completes with zero chunk size warnings above 600 kB and all routes load in tests.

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
