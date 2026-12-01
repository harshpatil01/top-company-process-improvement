# Process Improvement Explorer

An interactive walkthrough of an M.Sc. university project: explore an order process, review issues recorded by department, and compare the original and final BPMN models.

**Live demo:** [Open the Process Improvement Explorer](https://top-company-process-improvement.lovable.app)

## Project context

- **Context:** University Project (SRH Hamburg)
- **Original project dates:** November 2023–January 2024
- **Rebuild:** Rebuilt as an interactive demo in 2026
- **Project type:** Learning demo; not a business deployment

The project models an order process and records reported bottlenecks across departments. The demo presents the two BPMN models side by side and lets readers inspect the workbook notes alongside them.

## Explore the demo

- Compare the as-is and final BPMN models.
- Select a department to inspect matching lanes in either model.
- Search and filter the 12 project issue notes.
- Open the technical details to review the matching rule and model structure.

Lane matches rely on department labels. The demo highlights exact matches and marks uncertain matches for review. A match does not establish that an issue was resolved.

## Technology

React, TypeScript, TanStack Start, Vite, BPMN.js, Tailwind CSS, and Vitest.

## Run locally

Requires Node.js and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Source material and limitations

The BPMN models and issue notes come from my own SRH Hamburg project materials. No course slides, paid case-study files, employer code, or employer data are included.

The interactive rebuild was created with Lovable and AI assistance. It makes the models easier to inspect; it does not calculate process performance or claim verified improvement results. Department-to-lane mapping is based on labels and should be validated.

## What this project demonstrates

Process mapping, organizing qualitative bottleneck notes, building an interactive comparison, and documenting where the evidence does not support a definitive match.

## License

MIT. See [LICENSE](LICENSE).
