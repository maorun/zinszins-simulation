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

### Broker and ETF fee impact calculator

- **Rank:** Feature model. Total 27/40 (use 8, tax 4, harmony 6, safety 9). Effort M. Estimate.
- **Area:** feature, calculation, ui.
- **Code:** `src/domain/fee-comparison.ts`, `src/features/comparison/`.
- **Problem:** The application models portfolio returns without comparing ongoing TER, custody fees, and order fees across brokers. Users cannot see how small annual fee differences compound over long savings periods.
- **Goal:** Add a deterministic fee comparison calculator that models TER, order execution fees, and annual custody fees over the savings horizon and compares net terminal wealth against a low-cost ETF baseline.
- **Acceptance test:** Unit tests verify fee deduction math over multi-year savings plans, and a component test checks that the comparison card renders net wealth differences.

## Priority 3

### Bausparvertrag vs. ETF savings comparison

- **Rank:** Feature model. Total 24/40 (use 7, tax 5, harmony 4, safety 8). Effort M. Estimate.
- **Area:** feature, calculation, tax, ui.
- **Code:** `src/domain/bauspar.ts`, `src/features/real-estate/`.
- **Problem:** Users who compare home financing options cannot model a German Bausparvertrag with savings interest, closing fee, Wohnungsbauprämie under WoPG, and loan phase.
- **Goal:** Add a deterministic Bausparvertrag calculator that simulates the savings phase (including Wohnungsbauprämie eligibility limits), allocation point, and loan repayment phase, and compares total cost against an ETF savings plan.
- **Acceptance test:** Unit tests verify Wohnungsbauprämie limits and loan amortization schedules, and a component test checks the comparison summary output.

### Shareable URL configuration state

- **Rank:** Feature model. Total 22/40 (use 7, tax 0, harmony 7, safety 8). Effort S. Estimate.
- **Area:** feature, infrastructure, ui.
- **Code:** `src/infrastructure/storage/url-config.ts`, `src/features/scenarios/`.
- **Problem:** Users must export and import JSON files to transfer or bookmark a specific calculation setup.
- **Goal:** Add deterministic client-side encoding and decoding of simulation parameters into a shareable URL query parameter without any server or cloud storage.
- **Acceptance test:** Unit tests verify round-trip serialization and schema validation of URL parameters, and a component test checks the copy-link button.

## Priority 4

### Print-friendly report stylesheet

- **Rank:** Feature model. Total 18/40 (use 6, tax 0, harmony 3, safety 9). Effort S. Estimate.
- **Area:** feature, ui.
- **Code:** `src/index.css`, `src/features/export/`.
- **Problem:** Printing the dashboard or saving it as a browser PDF includes navigation controls, hide buttons, and broken card layouts.
- **Goal:** Add `@media print` CSS rules that hide interactive shell controls, expand readable tables and summaries, and prevent page breaks inside result cards.
- **Acceptance test:** A CSS/component test checks that interactive shell controls have print-hidden classes and `npm run build` succeeds without CSS warnings.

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
