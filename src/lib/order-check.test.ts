import { describe, expect, it } from "vitest";
import { estimate, report, sample } from "./order-check";

describe("warehouse order check", () => {
  it("counts checking every order and reworking remaining misses", () => {
    const r = estimate(sample);
    expect(r.before).toBe(20);
    expect(r.checks).toBeCloseTo(8.33333);
    expect(r.residual).toBe(5);
    expect(r.after).toBeCloseTo(13.33333);
    expect(r.net).toBeCloseTo(6.66667);
    expect(r.threshold).toBe(54);
  });
  it("changes direction at break-even", () => {
    expect(estimate({ ...sample, seconds: 54 }).net).toBe(0);
    expect(estimate({ ...sample, seconds: 60 }).net).toBeCloseTo(-1.66667);
  });
  it("allows zero misses and full prevention", () => {
    expect(estimate({ ...sample, rate: 0 }).before).toBe(0);
    expect(estimate({ ...sample, coverage: 100 }).residual).toBe(0);
    expect(estimate({ ...sample, coverage: 0, seconds: 0 }).net).toBe(0);
  });
  it("scales workload but keeps the same break-even time", () => {
    const r = estimate({ ...sample, orders: 2000 });
    expect(r.net).toBeCloseTo(13.33333);
    expect(r.threshold).toBe(54);
  });
  it("rejects incomplete or impossible inputs", () => {
    for (const patch of [{ orders: 0 }, { rate: 101 }, { seconds: -1 }, { coverage: NaN }, { minutes: 1.5 }]) {
      expect(() => estimate({ ...sample, ...patch })).toThrow(RangeError);
    }
  });
  it("exports assumptions and signed results", () => {
    const csv = report({ ...sample, seconds: 60 });
    expect(csv).toContain("Monthly orders,1000");
    expect(csv).toContain("negative means added),-1.66");
  });
});
