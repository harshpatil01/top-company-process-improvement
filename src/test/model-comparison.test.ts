import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { parseBpmn } from "@/lib/bpmn-model";
import { ISSUES } from "@/lib/issues";
import {
  formatDiff,
  keyChanges,
  laneChangeForDepartment,
  modelMetrics,
} from "@/lib/model-comparison";

const load = (file: string) =>
  parseBpmn(readFileSync(path.resolve(__dirname, "../../public/models", file), "utf8"));

const asIs = load("as-is-process.bpmn");
const final = load("final-process.bpmn");

describe("model comparison is counted from the saved BPMN files", () => {
  it("counts elements and cross-lane handoffs in each file", () => {
    const m = Object.fromEntries(modelMetrics(asIs, final).map((r) => [r.key, [r.asIs, r.final]]));
    expect(m["tasks"]).toEqual([88, 64]);
    expect(m["gateways"]).toEqual([19, 11]);
    expect(m["lanes"]).toEqual([16, 11]);
    expect(m["pools"]).toEqual([4, 8]);
    expect(m["messageFlows"]).toEqual([8, 23]);
    // Sequence flows whose source and target sit in different innermost lanes.
    expect(m["crossLane"]).toEqual([24, 15]);
  });

  it("formats differences with a sign", () => {
    expect(formatDiff(-24)).toBe("−24");
    expect(formatDiff(15)).toBe("+15");
    expect(formatDiff(0)).toBe("0");
  });
});

describe("issue-to-lane change mapping", () => {
  const status = (d: string) => laneChangeForDepartment(d, asIs, final).status;

  it("compares a lane only when both models have an exactly labelled lane", () => {
    for (const d of ["Engineering", "Purchasing", "Assembly", "Warehousing", "Finance"]) {
      expect(status(d), d).not.toBe("not-mapped");
    }
    for (const d of [
      "Production Control",
      "QA",
      "Incoming goods",
      "Production",
      "Shipping",
      "Accountant",
      "HR",
    ]) {
      expect(status(d), d).toBe("not-mapped");
    }
  });

  it("explains which model lacks the matching lane", () => {
    const prod = laneChangeForDepartment("Production", asIs, final);
    expect(prod.status === "not-mapped" && prod.short).toBe("no matching lane in the final model");
    const pc = laneChangeForDepartment("Production Control", asIs, final);
    expect(pc.status === "not-mapped" && pc.short).toBe("no matching lane in the as-is model");
  });

  it("pairs Engineering with the final model's 'Ebngineering' lane", () => {
    const eng = laneChangeForDepartment("Engineering", asIs, final);
    if (eng.status === "not-mapped") throw new Error("Engineering should be paired");
    expect(eng.asIsLane.name).toBe("Engineering");
    expect(eng.finalLane.name).toBe("Ebngineering");
  });

  it("accounts for every task name in a paired lane", () => {
    const c = laneChangeForDepartment("Purchasing", asIs, final);
    if (c.status === "not-mapped") throw new Error("Purchasing should be paired");
    const asIsNames = new Set(c.asIsLane.taskNames);
    const finalNames = new Set(c.finalLane.taskNames);
    expect(c.kept.length + c.removed.length + c.movedOut.length).toBe(asIsNames.size);
    expect(c.kept.length + c.added.length + c.movedIn.length).toBe(finalNames.size);
  });

  it("summarises paired departments in the key changes", () => {
    const dep = keyChanges(
      asIs,
      final,
      ISSUES.map((i) => i.department),
    ).find((k) => k.id === "departments");
    expect(dep?.detail).toMatch(/^5 of 12 workbook departments/);
    expect(dep?.detail).toMatch(/The other 7 are not mapped\.$/);
  });
});

it("reports the normalised typo in the lane key change", () => {
  const lanes = keyChanges(asIs, final, []).find((k) => k.id === "lanes");
  expect(lanes?.detail).toContain("“Ebngineering” is read as “Engineering”");
  expect(lanes?.detail).not.toMatch(/Only in the as-is model:[^.]*Engineering/);
});
