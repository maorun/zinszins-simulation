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

### Architecture step 13: Migrate useSimulation callers to selector hooks

- **Rank:** Maintenance model. Total 23/40 (reach 8, safety 4, speed 5, unblocks 6). Effort L. Estimate.
- **Area:** architecture, tech-debt, performance.
- **Code:** the callers of `useSimulation()` in `src/features/`, `src/hooks/`, `src/pages/HomePage.tsx` and `src/utils/config-mappers.ts`; `src/state/hooks.ts`.
- **Problem:** About 66 files call `useSimulation()`. Each caller renders again on each store change. `docs/ARCHITECTURE.md` names this migration as open work.
- **Goal:** Replace `useSimulation()` with the slice hooks of `src/state/hooks.ts`. Do one feature folder for each pull request. Start with `features/planning` and `features/withdrawal`, because they have the most callers.
- **Acceptance test:** A test for each migrated folder checks that a change of an unrelated slice does not render the component again. The test count of `npm test` does not decrease.

## Priority 4

### Dark mode

- **Rank:** Feature model. Total 17/40 (use 5, tax 0, harmony 4, safety 8). Effort M. Estimate.
- **Area:** feature, ui.
- **Code:** `src/App.tsx`, `src/index.css`, `src/features/shell/`.
- **Problem:** The application shows only a light color theme. Users who prefer dark mode or work in a dark environment have high screen brightness.
- **Goal:** Add a dark mode toggle in the application shell and store the user selection in `localStorage`. Support the system preference as default and apply dark theme classes across all components and charts.
- **Acceptance test:** A component test checks that the toggle adds the `dark` class to the document root and saves the choice.

## Priority 5

### Remove the useSimulation compatibility wrapper

- **Rank:** Maintenance model. Total 13/40 (reach 5, safety 3, speed 3, unblocks 2). Effort S. Estimate.
- **Area:** architecture, tech-debt.
- **Code:** `src/contexts/useSimulation.ts`, `src/contexts/SimulationContext.tsx`, `src/contexts/SimulationContextValue.ts`.
- **Problem:** `useSimulation()` returns all values and setters. After "Architecture step 13", no caller needs it.
- **Goal:** Remove `useSimulation()` and the type `SimulationContextState`. Do this entry after "Architecture step 13".
- **Acceptance test:** `rg "useSimulation\(" src` finds no match. The test count of `npm test` does not decrease.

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
