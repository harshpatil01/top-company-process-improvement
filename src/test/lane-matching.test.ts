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

describe("lane matching uses normalised department labels only", () => {
  it("reads every lane from both saved model files", () => {
    expect(asIs.lanes).toHaveLength(16);
    expect(final.lanes).toHaveLength(11);
  });

  it("highlights lanes only where the label is identical", () => {
    const expected: Record<string, { asIs: string[]; final: string[] }> = {
      "Production Control": { asIs: [], final: ["Production Control"] },
      Engineering: { asIs: ["Engineering"], final: ["Ebngineering"] },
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
      expect(exactNames(issue.department, final), `final ${issue.department}`).toEqual(want?.final);
    }
  });

  it("ignores case and spacing, preferring the identically spelled lane", () => {
    // The final model has a parent lane "Production control" and a child "Production Control".
    const pc = mapLabelToLanes("Production Control", final.lanes);
    expect(pc.matches.map((l) => l.id)).toEqual(["Lane_0k0oa3i"]);
    expect(pc.similar.map((l) => l.name)).toContain("Production control");
    expect(exactNames("  purchasing ", asIs)).toEqual(["Purchasing"]);
  });

  it("reads the final model's 'Ebngineering' typo as Engineering", () => {
    const eng = mapLabelToLanes("Engineering", final.lanes);
    expect(eng.status).toBe("exact");
    expect(eng.matches.map((l) => l.id)).toEqual(["Lane_1ds9gn1"]);
  });

  it("does not treat other spelling differences as a match", () => {
    expect(exactNames("Enginering", asIs)).toEqual([]);
    expect(exactNames("Production", final)).toEqual([]);
  });

  it("lists abbreviation candidates for review without highlighting them", () => {
    const hr = mapLabelToLanes("HR", asIs.lanes, ["Human Resources"]);
    expect(hr.status).toBe("review");
    expect(hr.similar.map((l) => l.name)).toEqual(["Human Resources"]);
  });
});
