import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { findExactLaneMatches, mapLabelToLanes, parseBpmn } from "@/lib/bpmn-model";
import { ISSUES } from "@/lib/issues";

const load = (file: string) =>
  parseBpmn(readFileSync(path.resolve(__dirname, "../../public/models", file), "utf8"));

const asIs = load("as-is-process.bpmn");
const final = load("final-process.bpmn");

const exactNames = (department: string, model: typeof asIs) =>
  findExactLaneMatches(department, model.lanes).map((l) => l.name);

describe("lane matching uses exact department labels only", () => {
  it("reads every lane from both saved model files", () => {
    expect(asIs.lanes).toHaveLength(16);
    expect(final.lanes).toHaveLength(11);
  });

  it("highlights lanes only where the label is identical", () => {
    const expected: Record<string, { asIs: string[]; final: string[] }> = {
      "Production Control": { asIs: [], final: ["Production Control"] },
      Engineering: { asIs: ["Engineering"], final: [] },
      Purchasing: { asIs: ["Purchasing"], final: ["Purchasing"] },
      QA: { asIs: [], final: [] },
      "Incoming goods": { asIs: [], final: [] },
      Production: { asIs: ["Production"], final: [] },
      Assembly: { asIs: ["Assembly"], final: ["Assembly"] },
      Warehousing: { asIs: ["Warehousing"], final: ["Warehousing"] },
      Shipping: { asIs: ["Shipping"], final: [] },
      Finance: { asIs: ["Finance"], final: ["Finance"] },
      Accountant: { asIs: [], final: [] },
      HR: { asIs: [], final: [] },
    };
    for (const issue of ISSUES) {
      const want = expected[issue.department];
      expect(want, issue.department).toBeDefined();
      expect(exactNames(issue.department, asIs), `as-is ${issue.department}`).toEqual(want?.asIs);
      expect(exactNames(issue.department, final), `final ${issue.department}`).toEqual(
        want?.final,
      );
    }
  });

  it("does not treat a case-only difference or a typo as a match", () => {
    // The final model has a parent lane "Production control" and a lane spelled "Ebngineering".
    expect(exactNames("Production control".toUpperCase(), final)).toEqual([]);
    const pc = mapLabelToLanes("Production Control", final.lanes);
    expect(pc.matches.map((l) => l.id)).toEqual(["Lane_0k0oa3i"]);
    expect(pc.similar.map((l) => l.name)).toContain("Production control");

    const eng = mapLabelToLanes("Engineering", final.lanes);
    expect(eng.status).toBe("review");
    expect(eng.similar.map((l) => l.name)).toEqual(["Ebngineering"]);
  });

  it("lists abbreviation candidates for review without highlighting them", () => {
    const hr = mapLabelToLanes("HR", asIs.lanes, ["Human Resources"]);
    expect(hr.status).toBe("review");
    expect(hr.similar.map((l) => l.name)).toEqual(["Human Resources"]);
  });
});
