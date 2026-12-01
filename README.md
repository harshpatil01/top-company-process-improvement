# Top Company Process Improvement

Build a polished, responsive interactive demo for my M.Sc. project. Use the two attached BPMN XML files as the actual as-is and final models. Project context: University Project (SRH Hamburg), November 2023–January 2024; rebuilt as an interactive demo in 2026. This is a learning project, not a business deployment.

The demo should let recruiters understand the process improvement quickly and technical reviewers inspect both models. Show the as-is and final BPMN diagrams side by side with zoom/fit controls, plus a searchable/filterable list of issues from my project workbook. Selecting an issue should highlight a BPMN lane only when its label is an exact, defensible match; otherwise explain that the mapping needs review. Do not claim that the final model resolved the issues or invent metrics/results. Include an explicit note that lane matches are based on department labels and should be validated. Use these issue notes as written (minor grammar cleanup is fine): Production Control: lead time was confirmed using standard days instead of checking internally and getting approval for enough time. Engineering: BOM preparation took two weeks while technical aspects were discussed with Production Control. Purchasing: new suppliers had long lead times; the notes call for a more proactive process. QA: quality release took 3–5 days; the notes emphasize maintaining quality. Incoming goods: parts from new suppliers required incoming inspection, adding about one week to delivery. Production: employee absences were associated with delays up to two weeks. Assembly: inspection system was down; the notes emphasize keeping quality on specification. Warehousing: ERP process did not receive order, creating risk of delays or missed work. Shipping: shipping depended on warehousing for order details, with ERP issues delaying goods. Finance: the notes propose doing the credit check after shipping and before invoice generation. Accountant: payment and purchasing steps depended on Sales generating an invoice. HR: the notes describe a lack of proactive cover for employee absences.

Keep the design calm and professional, accessible, and mobile-friendly. Add a clear source-data note and say no business performance result is asserted. Do not use any course slides or paid case-study files. Save the two model files in the app and make the diagram viewers work from those files. Do not connect any database or add login. Do not publish the app yet; return a preview so I can check the build first. Connect it to my GitHub if Lovable offers the standard GitHub integration, but do not publish the GitHub repo yet.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://top-company-process-improvement.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/91c4d385-d974-4951-8d21-0198de6466bd).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
