# TOP Company

**Business Process Analysis & Improvement**

Run a fictional eight-hour shift and see where orders wait. Compare two processes under the same demand, test a warehouse check and explore the original and revised BPMN diagrams.

**Live demo:** [Open TOP Company Process Analysis & Improvement](https://top-company-process-improvement.lovable.app)

University Project (SRH University) · November 2023–January 2024. Rebuilt as an interactive demo in 2026 using synthetic orders.

**Does adding capacity in Engineering reduce the queue or move it to Purchasing?** Compare both workflows at the same simulated time and check the cost of the extra worker.

[![TOP Company simulation showing four fictional orders waiting in Engineering](https://harshpatil01.github.io/harshpatil01/views/top.jpg)](https://top-company-process-improvement.lovable.app)

## Try the live simulation

1. Select **+30 min** twice. At the default 12 orders per hour, look for the queue in Engineering. Switch between **As-is** and **To-be** without advancing the clock.
2. Add a worker to Engineering. Enable the supplier delay and advance another hour. Watch Purchasing and check the extra labour cost.
3. Reset and run at 10× to compare an uninterrupted shift. Switch to **Order check** for the separate monthly calculator and CSV export.

### What the simulation measures

Both lines receive identical synthetic orders at regular intervals. The model updates once per simulated minute. At 1×, one second represents one minute. Staff take the oldest available jobs first. An order can receive service in only one department per minute. A staffing cut pauses excess jobs. Processing durations are fixed when service starts.

| Stage | Minutes per order | Starting staff |
|---|---:|---:|
| Sales | 3 | 1 |
| Engineering | 8 as-is, 5 to-be | 1 |
| Purchasing | 4, or 12 during supplier delays | 1 |
| Production | 9 | 2, reduced by one during absence |
| Warehousing | 5, or 2 with ERP automation | 1 |
| Shipping | 3 | 1 |

The longest waiting queue suggests where to investigate. Utilisation equals busy worker-minutes divided by available worker-minutes. Both processes incur €30 per available worker-hour including idle time. Mean lead time and the share shipped within 60 minutes exclude unfinished orders. Shipping is the final step. The model does not track delivery to the customer.

**Reproducible example.** With no changes, 96 orders arrive in 480 minutes. The as-is line ships 56 and the to-be line ships 90. Engineering capacity rises from 7.5 to 12 orders per hour under these assumptions. The shift ends with 40 and 6 unfinished orders respectively. Each line incurs €1,680 in labour.

This AI-assisted learning exercise runs locally in the browser. The six stages and timings are fictional, independent of the BPMN files and any real company feed. The comparison assumes identical labour schedules, no breaks and no automation setup cost. It cannot establish actual business savings.

## Try the order check

Rebuilt as an interactive demo in 2026. The simulator is an AI-assisted extension inspired by the Warehousing and Shipping notes. Its assumptions are fictional and independent of the original team analysis.

At 1,000 orders per month, a 4% miss rate and 30 minutes per miss give 20 hours of rework. Preventing 75% of misses avoids 15 hours. Checking every order at 30 seconds costs 8.33 hours, leaving **6.67 staff hours saved** in this hypothetical month. Change the check to **54 seconds** to break even, then to **60 seconds** to see workload increase.

- Current effort = monthly orders × miss rate × minutes per miss.
- Proposed effort = remaining rework + time spent checking every order.
- Break-even seconds per order = miss rate × prevention rate × minutes per miss × 60. Both rates are fractions.
- Inputs stay in the browser. The CSV includes assumptions and signed results. Staff hours exclude setup, delay costs and elapsed delivery time.

## Case study

**University Project (SRH University)** · Original project dates: November 2023–January 2024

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

- `src/lib/live-shift.ts` runs the two queues minute by minute.
- `src/lib/live-shift.test.ts` checks timing, staffing, interventions and order balances.
- `src/components/demo/operations.tsx` controls the simulation clock and both views.

- `src/lib/order-check.ts` defines input limits, workload estimates and CSV output.
- `src/lib/order-check.test.ts` checks the calculations and invalid inputs.
- `src/components/demo/order-check.tsx` contains the interactive comparison.

## Context and licence

Context: University Project (SRH University); interactive demo rebuilt in 2026 with Lovable and AI assistance. No employer code, employer data, course slides, or paid case-study files are included.

MIT. See [LICENSE](LICENSE).
