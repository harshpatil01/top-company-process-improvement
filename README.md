# TOP Company Process Analysis & Improvement

Would checking every warehouse order save staff time? Change the assumptions, compare monthly workloads, and download the scenario as CSV. Explore the original and redesigned customer-order diagrams below the calculator.

**Live demo:** [Open TOP Company Process Analysis & Improvement](https://top-company-process-improvement.lovable.app)

**Code:** [GitHub repository](https://github.com/harshpatil01/top-company-process-improvement)

## Try the order check

Rebuilt as an interactive demo in 2026. The simulator is an AI-assisted extension inspired by the Warehousing and Shipping notes. Its assumptions are fictional and independent of the original team analysis.

At 1,000 orders per month, a 4% miss rate and 30 minutes per miss give 20 hours of rework. Preventing 75% of misses avoids 15 hours. Checking every order at 30 seconds costs 8.33 hours, leaving **6.67 staff hours saved** in this hypothetical month. Change the check to **54 seconds** to break even, then to **60 seconds** to see workload increase.

- Current effort = monthly orders × miss rate × minutes per miss.
- Proposed effort = remaining rework + time spent checking every order.
- Break-even seconds per order = miss rate × prevention rate × minutes per miss × 60. Both rates are fractions.
- Inputs stay in the browser. The CSV includes assumptions and signed results. Staff hours exclude setup, delay costs and elapsed delivery time.

## Case study

**University Project (SRH Hamburg)** · Original project dates: November 2023–January 2024

The presentation frames the work as a business process analysis of TOP Company. It aims to identify opportunities to improve productivity, cost, cycle time, and overall efficiency in the order process.

**Reconstructed project question (summary, not a verbatim question from the slides):**  
How can TOP Company improve its customer-order process by identifying cross-department bottlenecks and redesigning the workflow to improve cycle time, productivity, cost, and overall efficiency?

The source files do not clarify whether “TOP Company” is a real company name or a case pseudonym.

## What the demo shows

- Compare the as-is and final BPMN models.
- Select a department to inspect matching lanes in either model.
- Search and filter the 12 project issue notes.
- Review how department labels are matched to BPMN lanes, including uncertain matches.

A lane match is a label-based aid for exploration. It does not show that an issue was resolved or establish a measured process improvement.

## Project and rebuild attribution

The original work was completed as an SRH student team project. This public interactive demo is a 2026 rebuild created with Lovable and AI assistance. It is a learning demo, not a business deployment. The rebuild presents project materials; it does not claim sole authorship of the original team work.

## Evidence and source notes

The demo is based on my project BPMN files and issue workbook, with the original presentation used to check the project framing. Course slides and case-study PDFs are not included.

One source discrepancy remains unresolved: the issue workbook records Engineering BOM preparation as **2 weeks**, while the presentation says **6 weeks**. The demo retains the workbook entry and displays the conflict. The source files do not establish which duration is correct.

The presentation also states a **75% turnaround-time reduction**, but the available materials do not provide supporting calculations or measurement details. This figure is not treated as a verified result. The BPMN comparison does not calculate process performance or claim verified improvement outcomes.

## Approach and limitations

The interface places the two BPMN models beside the issue notes. Readers can compare the process diagrams and explore possible department-to-lane matches. Matching is based on department labels, so ambiguous cases need review against the original process context.

The diagram comparison does not validate the process redesign, reconcile inconsistent source figures, or measure cycle time, productivity, or cost. Those require supporting evidence beyond the materials represented here.

## What I learned

This rebuild helped me practice presenting process models interactively, organizing qualitative issue notes, and making source uncertainty visible instead of turning it into an unsupported conclusion.

## Technology

React, TypeScript, TanStack Start, Vite, BPMN.js, Tailwind CSS, and Vitest.

## Run locally

Requires Node.js and npm.

```bash
npm install
npm test
npm run build
npm run dev
```

Open the local URL printed by Vite.

## Simulator files

- `src/lib/order-check.ts` defines input limits, workload estimates and CSV output.
- `src/lib/order-check.test.ts` checks the calculations and invalid inputs.
- `src/components/demo/order-check.tsx` contains the interactive comparison.

## Context and licence

Context: University Project (SRH Hamburg); interactive demo rebuilt in 2026 with Lovable and AI assistance. No employer code, employer data, course slides, or paid case-study files are included.

MIT. See [LICENSE](LICENSE).
