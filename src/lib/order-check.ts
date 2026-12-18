export const fields = {
  orders: ["Monthly orders", 1, 1000000, ""],
  rate: ["Orders missed by ERP", 0, 100, "%"],
  minutes: ["Rework per missed order", 1, 480, "min"],
  coverage: ["Misses prevented by checking", 0, 100, "%"],
  seconds: ["Check time per order", 0, 600, "sec"],
} as const;

export type Field = keyof typeof fields;
export type Scenario = Record<Field, number>;
export const keys = Object.keys(fields) as Field[];
export const sample: Scenario = { orders: 1000, rate: 4, minutes: 30, coverage: 75, seconds: 30 };

export function valid(key: Field, value: number) {
  const [, min, max] = fields[key];
  return Number.isInteger(value) && value >= min && value <= max;
}

export function estimate(s: Scenario) {
  if (!keys.every((key) => valid(key, s[key]))) throw new RangeError("Invalid scenario");
  // Keep the comparison in integer ten-thousandths of a second per order.
  const avoided = s.rate * s.coverage * s.minutes * 60;
  const difference = avoided - s.seconds * 10000;
  const before = (s.orders * s.rate * s.minutes) / 6000;
  const checks = (s.orders * s.seconds) / 3600;
  const residual = (before * (100 - s.coverage)) / 100;
  const net = (difference * s.orders) / 36000000;
  return { before, checks, residual, after: checks + residual, net, threshold: avoided / 10000 };
}

export function report(s: Scenario) {
  const r = estimate(s);
  return [
    "TOP Company - hypothetical order check,Value",
    ...keys.map((k) => fields[k][0] + (fields[k][3] ? " (" + fields[k][3] + ")" : "") + "," + s[k]),
    "Current rework hours per month," + r.before,
    "Checking hours per month," + r.checks,
    "Remaining rework hours per month," + r.residual,
    "Total hours with checks per month," + r.after,
    "Net staff hours saved per month (negative means added)," + r.net,
    "Break-even seconds per order," + r.threshold,
    "Scenario only - excludes setup costs and delivery time,",
  ].join("\r\n");
}
