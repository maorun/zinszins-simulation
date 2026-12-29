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

### Lump-sum vs. cost-averaging comparison

- **Rank:** Feature model. Total 28/40 (use 8, tax 4, harmony 7, safety 9). Effort M. Estimate.
- **Area:** feature, calculation, ui.
- **Code:** `src/domain/lump-sum-vs-dca.ts`, `src/features/comparison/`.
- **Problem:** Users who receive a one-time windfall cannot compare immediate lump-sum investment against phased monthly installments over 6 to 36 months.
- **Goal:** Add a deterministic comparison calculator that simulates lump-sum investment versus monthly cost-averaging with Vorabpauschale, historical return sequences, and net terminal wealth difference.
- **Acceptance test:** Unit tests verify lump-sum and phased installment cash flows, and a component test checks that the comparison card renders both outcomes.

### Broker and ETF fee impact calculator

- **Rank:** Feature model. Total 27/40 (use 8, tax 4, harmony 6, safety 9). Effort M. Estimate.
- **Area:** feature, calculation, ui.
- **Code:** `src/domain/fee-comparison.ts`, `src/features/comparison/`.
- **Problem:** The application models portfolio returns without comparing ongoing TER, custody fees, and order fees across brokers. Users cannot see how small annual fee differences compound over long savings periods.
- **Goal:** Add a deterministic fee comparison calculator that models TER, order execution fees, and annual custody fees over the savings horizon and compares net terminal wealth against a low-cost ETF baseline.
- **Acceptance test:** Unit tests verify fee deduction math over multi-year savings plans, and a component test checks that the comparison card renders net wealth differences.

### Gold and ETC holding period tax calculator

- **Rank:** Feature model. Total 26/40 (use 7, tax 7, harmony 4, safety 8). Effort M. Estimate.
- **Area:** feature, calculation, tax, ui.
- **Code:** `src/domain/gold-etc-tax.ts`, `src/features/tax/`.
- **Problem:** German investors cannot compare physical-delivery gold ETCs (tax-free after one year under section 23 EStG) against swap-based ETCs subject to Abgeltungsteuer.
- **Goal:** Add a deterministic calculator that models holding periods, private sale exemption limits, and Abgeltungsteuer differences between physical-delivery and non-physical ETCs.
- **Acceptance test:** Unit tests verify the 1-year holding period rule and tax exemption threshold, and a component test checks the comparison output.

### Sabbatical and career-break savings planner

- **Rank:** Feature model. Total 26/40 (use 7, tax 4, harmony 7, safety 8). Effort M. Estimate.
- **Area:** feature, calculation, ui.
- **Code:** `src/domain/sabbatical-planner.ts`, `src/features/planning/`.
- **Problem:** Users planning an unpaid career break or sabbatical cannot model contribution pauses, interim withdrawals, and voluntary GKV minimum contributions in one workflow.
- **Goal:** Add a sabbatical phase planner that pauses savings contributions, deducts living expenses and GKV minimum premiums, and updates final retirement capital and pension points.
- **Acceptance test:** Unit tests verify contribution pause and interim withdrawal math, and a component test checks the sabbatical form and summary.

## Priority 3

### Mortgage special repayment vs. ETF comparison

- **Rank:** Feature model. Total 25/40 (use 8, tax 4, harmony 5, safety 8). Effort M. Estimate.
- **Area:** feature, calculation, ui.
- **Code:** `src/domain/sondertilgung-vs-etf.ts`, `src/features/real-estate/`.
- **Problem:** Homeowners with surplus cash cannot compare guaranteed loan interest savings from mortgage special repayments (Sondertilgung) against expected ETF returns after German capital gains tax.
- **Goal:** Add a deterministic Sondertilgung vs. ETF calculator that models remaining loan principal, annual special repayment limits, saved interest, and after-tax ETF terminal value.
- **Acceptance test:** Unit tests verify loan amortization with Sondertilgung against after-tax ETF growth, and a component test checks the break-even return display.

### Child-benefit and Kinderfreibetrag optimizer

- **Rank:** Feature model. Total 24/40 (use 6, tax 6, harmony 4, safety 8). Effort S. Estimate.
- **Area:** feature, calculation, tax, ui.
- **Code:** `src/domain/kinderfreibetrag.ts`, `src/features/tax/`.
- **Problem:** Parents cannot check whether Kindergeld or Kinderfreibetrag plus BEA allowance yields a higher tax benefit under German Günstigerprüfung rules, nor model investing Kindergeld into a child savings plan.
- **Goal:** Add a deterministic Kindergeld vs. Kinderfreibetrag calculator under section 32 Abs. 6 EStG and show projected capital if Kindergeld is invested monthly until age 18.
- **Acceptance test:** Unit tests verify Günstigerprüfung thresholds for single and married parents, and a component test checks the result card.

### Bausparvertrag vs. ETF savings comparison

- **Rank:** Feature model. Total 24/40 (use 7, tax 5, harmony 4, safety 8). Effort M. Estimate.
- **Area:** feature, calculation, tax, ui.
- **Code:** `src/domain/bauspar.ts`, `src/features/real-estate/`.
- **Problem:** Users who compare home financing options cannot model a German Bausparvertrag with savings interest, closing fee, Wohnungsbauprämie under WoPG, and loan phase.
- **Goal:** Add a deterministic Bausparvertrag calculator that simulates the savings phase (including Wohnungsbauprämie eligibility limits), allocation point, and loan repayment phase, and compares total cost against an ETF savings plan.
- **Acceptance test:** Unit tests verify Wohnungsbauprämie limits and loan amortization schedules, and a component test checks the comparison summary output.

### Inflation-adjusted purchasing power timeline

- **Rank:** Feature model. Total 23/40 (use 7, tax 0, harmony 8, safety 8). Effort S. Estimate.
- **Area:** feature, ui, visualization.
- **Code:** `src/features/visualization/`, `src/utils/chart-data-converter.ts`.
- **Problem:** Users can toggle real values in charts, but have no dedicated summary showing cumulative purchasing power loss between nominal and real wealth across both phases.
- **Goal:** Add a purchasing-power summary card and chart overlay that displays nominal capital, real purchasing power, and cumulative inflation erosion per decade.
- **Acceptance test:** Unit tests verify nominal-to-real delta calculations, and a component test checks that the purchasing power summary renders.

### Vorabpauschale January liquidity planner

- **Rank:** Feature model. Total 23/40 (use 6, tax 6, harmony 5, safety 6). Effort S. Estimate.
- **Area:** feature, calculation, tax, ui.
- **Code:** `src/domain/vorabpauschale-liquidity.ts`, `src/features/tax/`.
- **Problem:** Investors are often surprised by January Vorabpauschale tax debits on their settlement account when the Sparer-Pauschbetrag is exhausted.
- **Goal:** Add a deterministic liquidity planner that estimates next-year January Vorabpauschale tax cash requirements per month and highlights shortfalls against the remaining Sparer-Pauschbetrag.
- **Acceptance test:** Unit tests verify January tax reserve estimates across return scenarios, and a component test checks the liquidity warning card.

### Shareable URL configuration state

- **Rank:** Feature model. Total 22/40 (use 7, tax 0, harmony 7, safety 8). Effort S. Estimate.
- **Area:** feature, infrastructure, ui.
- **Code:** `src/infrastructure/storage/url-config.ts`, `src/features/scenarios/`.
- **Problem:** Users must export and import JSON files to transfer or bookmark a specific calculation setup.
- **Goal:** Add deterministic client-side encoding and decoding of simulation parameters into a shareable URL query parameter without any server or cloud storage.
- **Acceptance test:** Unit tests verify round-trip serialization and schema validation of URL parameters, and a component test checks the copy-link button.

### Side-by-side scenario diff view

- **Rank:** Feature model. Total 22/40 (use 7, tax 0, harmony 7, safety 8). Effort M. Estimate.
- **Area:** feature, ui, comparison.
- **Code:** `src/features/comparison/`, `src/features/scenarios/`.
- **Problem:** Users with multiple saved scenarios cannot view a direct parameter and outcome diff between two selected scenarios side by side.
- **Goal:** Add a two-scenario diff view that highlights changed input parameters and displays deltas for terminal wealth, total taxes, net monthly withdrawal, and portfolio duration.
- **Acceptance test:** A component test selects two scenarios and verifies that parameter diffs and outcome deltas render correctly.

### Cash-flow rebalancing for monthly savings plans

- **Rank:** Feature model. Total 21/40 (use 6, tax 2, harmony 6, safety 7). Effort S. Estimate.
- **Area:** feature, calculation, ui.
- **Code:** `src/domain/cashflow-rebalancing.ts`, `src/features/return-config/`.
- **Problem:** Multi-asset portfolio rebalancing currently assumes selling overweight assets, which triggers German capital gains tax during the savings phase.
- **Goal:** Add a cash-flow rebalancing option that redirects monthly savings contributions toward underweight asset classes to restore target weights without tax-triggering sales.
- **Acceptance test:** Unit tests verify target weight convergence without sell tax events, and a component test checks the rebalancing mode toggle.

### Solidarity surcharge and church tax breakdown

- **Rank:** Feature model. Total 21/40 (use 5, tax 6, harmony 5, safety 5). Effort S. Estimate.
- **Area:** feature, calculation, tax, ui.
- **Code:** `src/domain/tax-rate-breakdown.ts`, `src/features/tax/`.
- **Problem:** Users see total capital gains tax deducted, but cannot inspect the exact split between Abgeltungsteuer (25%), solidarity surcharge (5.5%), and church tax (8% or 9%).
- **Goal:** Add a transparent tax-rate breakdown panel showing effective combined tax rates and annual savings from church tax exit or full Sparer-Pauschbetrag utilization.
- **Acceptance test:** Unit tests verify exact combined rate formulas for 0%, 8%, and 9% church tax, and a component test checks the breakdown table.

## Priority 4

### Early retirement bridge-phase calculator

- **Rank:** Feature model. Total 20/40 (use 6, tax 4, harmony 4, safety 6). Effort M. Estimate.
- **Area:** feature, calculation, ui.
- **Code:** `src/domain/bridge-phase.ts`, `src/features/withdrawal/`.
- **Problem:** Users retiring before statutory pension age cannot model the higher portfolio withdrawal and voluntary GKV premiums required during the bridge years until pension onset.
- **Goal:** Add a bridge-phase calculator that models two distinct withdrawal levels (before and after statutory pension start) and verifies portfolio survival through the transition.
- **Acceptance test:** Unit tests verify pre-pension and post-pension withdrawal cash flows, and a component test checks the bridge-phase summary.

### Accessible keyboard navigation and ARIA audit

- **Rank:** Maintenance model. Total 19/40 (reach 6, safety 7, speed 3, unblocks 3). Effort S. Estimate.
- **Area:** tech-debt, ui, testing.
- **Code:** `src/components/ui/`, `src/features/shell/`.
- **Problem:** Custom collapsible headers and hide buttons need consistent keyboard focus order, `aria-expanded` attributes, and ARIA landmark roles across all views.
- **Goal:** Audit and fix keyboard focus management and ARIA roles across shell navigation, collapsible cards, and hideable sections.
- **Acceptance test:** Component tests verify `Tab`, `Enter`, and `Escape` keyboard interactions and ARIA attributes on collapsible cards and navigation tabs.

### Riester vs. Rürup vs. bAV three-way comparison

- **Rank:** Feature model. Total 19/40 (use 6, tax 5, harmony 4, safety 4). Effort M. Estimate.
- **Area:** feature, calculation, tax, ui.
- **Code:** `src/domain/pension-three-way-comparison.ts`, `src/features/pension/`.
- **Problem:** Users must inspect Riester, Rürup, and betriebliche Altersvorsorge (bAV) in separate panels without a unified after-tax comparison.
- **Goal:** Add a unified comparison view that places Riester, Rürup, bAV, and private ETF savings side by side with net after-tax retirement payout and break-even age.
- **Acceptance test:** Unit tests verify net payout rankings across tax brackets, and a component test checks the four-column comparison table.

### Print-friendly report stylesheet

- **Rank:** Feature model. Total 18/40 (use 6, tax 0, harmony 3, safety 9). Effort S. Estimate.
- **Area:** feature, ui.
- **Code:** `src/index.css`, `src/features/export/`.
- **Problem:** Printing the dashboard or saving it as a browser PDF includes navigation controls, hide buttons, and broken card layouts.
- **Goal:** Add `@media print` CSS rules that hide interactive shell controls, expand readable tables and summaries, and prevent page breaks inside result cards.
- **Acceptance test:** A CSS/component test checks that interactive shell controls have print-hidden classes and `npm run build` succeeds without CSS warnings.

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
