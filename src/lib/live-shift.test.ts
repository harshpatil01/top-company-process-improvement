import { expect, it } from "vitest";
import { advance, initial, SHIFT, startShift, waiting } from "./live-shift";

it("moves the first job through six stages without double-counting a minute", () => {
  const s = advance(startShift(), initial, 35);
  expect(s.lines[0].completed).toBe(0);
  expect(s.lines[1].completed).toBe(1);
  expect(advance(s, initial, 1).lines[0].elapsed).toBe(32);
  expect(s.minute).toBe(35);
});

it("keeps the same clock, demand and order balances at all speeds", () => {
  const full = advance(startShift(), initial, 600);
  let batched = startShift();
  for (let i = 0; i < 48; i++) batched = advance(batched, initial, 10);
  expect(batched).toEqual(full);
  expect(full.minute).toBe(SHIFT);
  expect(full.arrivals).toBe(96);
  for (const l of full.lines) {
    expect(l.completed + l.stations.reduce((n, d) => n + d.jobs.length, 0)).toBe(96);
    expect(l.cost).toBe(1680);
    expect(l.onTime <= l.completed).toBe(true);
    expect(l.stations.every((d) => d.busy <= d.capacity)).toBe(true);
  }
  expect(waiting(full.lines[0], initial)[1] > 0).toBe(true);
  expect(full.lines[1].completed > full.lines[0].completed).toBe(true);
});

it("charges staffing from the change and keeps work during an absence", () => {
  const half = advance(startShift(), initial, 240);
  const extra = { ...initial, staff: [1, 2, 1, 2, 1, 1] };
  const s = advance(half, extra, 240);
  expect(s.lines[0].cost).toBe(1800);
  const stopped = { ...initial, staff: [1, 1, 1, 1, 1, 1], absent: true };
  const paused = advance(startShift(), stopped, 120);
  expect(paused.lines[0].completed).toBe(0);
  expect(advance(paused, initial, 60).lines[0].completed > 0).toBe(true);
});

it("changes throughput with supplier delays and processing time with ERP automation", () => {
  const run = (patch: Partial<typeof initial>) => advance(startShift(), { ...initial, ...patch }, 480).lines[1];
  expect(run({ delay: true }).completed < run({}).completed).toBe(true);
  expect(run({ erp: true }).elapsed / run({ erp: true }).completed).toBe(26);
  expect(advance(startShift(), { ...initial, demand: 0 }, 480).arrivals).toBe(0);
});
