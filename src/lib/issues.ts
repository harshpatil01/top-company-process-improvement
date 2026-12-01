export type Issue = {
  id: string;
  /** Department label exactly as recorded in the project workbook. */
  department: string;
  note: string;
  /** Source conflict shown alongside the workbook note, not behind a disclosure. */
  sourceCaveat?: string;
  /**
   * Extra wording a reviewer might check (for example an abbreviation's long form).
   * Used only to list lanes for review, never to highlight.
   */
  reviewHints?: string[];
};

// Issue notes from the author's project workbook, with minor grammar cleanup only.
export const ISSUES: Issue[] = [
  {
    id: "production-control",
    department: "Production Control",
    note: "Lead time was confirmed using standard days instead of checking internally and getting approval for enough time.",
  },
  {
    id: "engineering",
    department: "Engineering",
    note: "BOM (Bill of Materials) preparation took two weeks while technical aspects were discussed with Production Control.",
    sourceCaveat:
      "Source caveat: the project workbook says two weeks; the SRH presentation says six weeks. The duration conflicts across the source files and remains unresolved; neither value is verified as correct.",
  },
  {
    id: "purchasing",
    department: "Purchasing",
    note: "New suppliers had long lead times; the notes call for a more proactive process.",
  },
  {
    id: "qa",
    department: "QA",
    note: "Quality release took 3–5 days; the notes emphasize maintaining quality.",
    reviewHints: ["Quality"],
  },
  {
    id: "incoming-goods",
    department: "Incoming goods",
    note: "Parts from new suppliers required incoming inspection, adding about one week to delivery.",
  },
  {
    id: "production",
    department: "Production",
    note: "Employee absences were associated with delays of up to two weeks.",
  },
  {
    id: "assembly",
    department: "Assembly",
    note: "The inspection system was down; the notes emphasize keeping quality on specification.",
  },
  {
    id: "warehousing",
    department: "Warehousing",
    note: "The ERP process did not receive the order, creating a risk of delays or missed work.",
  },
  {
    id: "shipping",
    department: "Shipping",
    note: "Shipping depended on Warehousing for order details, with ERP issues delaying goods.",
  },
  {
    id: "finance",
    department: "Finance",
    note: "The notes propose doing the credit check after shipping and before invoice generation.",
  },
  {
    id: "accountant",
    department: "Accountant",
    note: "Payment and purchasing steps depended on Sales generating an invoice.",
  },
  {
    id: "hr",
    department: "HR",
    note: "The notes describe a lack of proactive cover for employee absences.",
    reviewHints: ["Human Resources"],
  },
];
