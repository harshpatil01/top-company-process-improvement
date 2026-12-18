export const SHIFT = 480;
export const names = ["Sales", "Engineering", "Purchasing", "Production", "Warehousing", "Shipping"];
export const baseStaff = [1, 1, 1, 2, 1, 1];
export const initial = { demand: 12, staff: baseStaff, delay: false, absent: false, erp: false };
export type Controls = typeof initial;

type Job = { id: number; entered: number; left: number };
type Station = { jobs: Job[]; busy: number; capacity: number };
export type Line = {
  stations: Station[];
  completed: number;
  elapsed: number;
  onTime: number;
  cost: number;
  last: number[];
};

function line(): Line {
  return {
    stations: names.map(() => ({ jobs: [], busy: 0, capacity: 0 })),
    completed: 0, elapsed: 0, onTime: 0, cost: 0, last: [],
  };
}

export function startShift() {
  return { minute: 0, arrivals: 0, credit: 0, lines: [line(), line()] };
}
export type Shift = ReturnType<typeof startShift>;

export function workers(c: Controls, i: number) {
  return c.staff[i] - (i === 3 && c.absent ? 1 : 0);
}

export function durations(c: Controls, redesigned: boolean) {
  return [3, redesigned ? 5 : 8, c.delay ? 12 : 4, 9, c.erp ? 2 : 5, 3];
}

// Only mutate a private copy. Reverse traversal prevents two service minutes in one tick.
function work(l: Line, c: Controls, minutes: number[], now: number) {
  for (let i = names.length - 1; i >= 0; i--) {
    const station = l.stations[i];
    const available = workers(c, i);
    const active = Math.min(available, station.jobs.length);
    station.busy += active;
    station.capacity += available;
    l.cost += available * 0.5;
    for (let j = 0; j < active; j++) {
      const job = station.jobs[j];
      if (!job.left) job.left = minutes[i];
      job.left--;
      if (job.left) continue;
      if (i + 1 < names.length) l.stations[i + 1].jobs.push({ ...job });
      else {
        const age = now - job.entered;
        l.completed++;
        l.elapsed += age;
        if (age <= 60) l.onTime++;
        l.last = [job.id, ...l.last].slice(0, 5);
      }
    }
    station.jobs = station.jobs.filter((job, j) => j >= active || job.left > 0);
  }
}

export function advance(previous: Shift, c: Controls, steps: number): Shift {
  const s = structuredClone(previous);
  const times = [durations(c, false), durations(c, true)];
  for (let step = 0; step < steps && s.minute < SHIFT; step++) {
    // Fractional demand accumulates in sixtieths of an order.
    s.credit += c.demand;
    while (s.credit >= 60) {
      s.credit -= 60;
      s.arrivals++;
      for (const l of s.lines) {
        l.stations[0].jobs.push({ id: s.arrivals, entered: s.minute, left: 0 });
      }
    }
    s.minute++;
    s.lines.forEach((l, i) => work(l, c, times[i], s.minute));
  }
  return s;
}

export function waiting(l: Line, c: Controls) {
  return l.stations.map((station, i) => Math.max(0, station.jobs.length - workers(c, i)));
}
