/**
 * Comparisons derived only from the two parsed BPMN files. Nothing here estimates performance:
 * every number is a count of elements as drawn.
 */
import {
  canonicalLabel,
  findExactLaneMatches,
  isTypoCorrected,
  type ElementType,
  type LaneInfo,
  type ParsedModel,
} from "./bpmn-model";

export type Metric = { key: string; label: string; asIs: number; final: number };

export function modelMetrics(asIs: ParsedModel, final: ParsedModel): Metric[] {
  const row = (key: string, label: string, pick: (m: ParsedModel) => number): Metric => ({
    key,
    label,
    asIs: pick(asIs),
    final: pick(final),
  });
  return [
    row("tasks", "Tasks", (m) => m.facts.taskCount),
    row("gateways", "Gateways", (m) => m.facts.gatewayCount),
    row("events", "Events", (m) => m.facts.eventCount),
    row("subProcesses", "Sub-processes", (m) => m.facts.subProcessCount),
    row("pools", "Pools (participants)", (m) => m.facts.participants.length),
    row("lanes", "Lanes, nested included", (m) => m.facts.laneCount),
    row("crossLane", "Sequence flows crossing lanes", (m) => m.facts.crossLaneSequenceFlowCount),
    row("messageFlows", "Message flows between pools", (m) => m.facts.messageFlowCount),
  ];
}

export function formatDiff(n: number): string {
  if (n === 0) return "0";
  return n > 0 ? `+${n}` : `−${Math.abs(n)}`;
}

export function joinList(items: string[]): string {
  if (items.length === 0) return "none";
  if (items.length === 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

const unique = (xs: string[]) => Array.from(new Set(xs));

function laneNameOfTask(model: ParsedModel, taskName: string): string {
  const task = model.tasks.find((t) => t.name === taskName);
  const lane = task?.laneId ? model.lanes.find((l) => l.id === task.laneId) : undefined;
  return lane?.name || "outside any lane";
}

export type MovedTask = { name: string; lane: string };

export type LaneChange =
  | { status: "not-mapped"; short: string; reason: string }
  | {
      status: "changed" | "unchanged";
      asIsLane: LaneInfo;
      finalLane: LaneInfo;
      asIsTaskCount: number;
      finalTaskCount: number;
      kept: string[];
      added: string[];
      removed: string[];
      /** In this lane in the final model, in a different lane in the as-is model. */
      movedIn: MovedTask[];
      /** In this lane in the as-is model, in a different lane in the final model. */
      movedOut: MovedTask[];
    };

/**
 * Compares the department's lane across the two models. Lanes are paired only by an exact label
 * match in both files; tasks are compared by exact name, so a renamed task counts as removed + added.
 */
export function laneChangeForDepartment(
  department: string,
  asIs: ParsedModel,
  final: ParsedModel,
): LaneChange {
  const a = findExactLaneMatches(department, asIs.lanes);
  const b = findExactLaneMatches(department, final.lanes);
  if (a.length > 1 || b.length > 1) {
    return {
      status: "not-mapped",
      short: "ambiguous lane label",
      reason: `More than one lane is labelled “${department}”, so the lanes cannot be paired.`,
    };
  }
  const la = a[0];
  const lb = b[0];
  if (!la && !lb) {
    return {
      status: "not-mapped",
      short: "no matching lane in either model",
      reason: `No lane matches “${department}” in either model.`,
    };
  }
  if (!lb) {
    return {
      status: "not-mapped",
      short: "no matching lane in the final model",
      reason: `The as-is model has a lane matching “${department}”, but the final model has none.`,
    };
  }
  if (!la) {
    return {
      status: "not-mapped",
      short: "no matching lane in the as-is model",
      reason: `The final model has a lane matching “${department}”, but the as-is model has none.`,
    };
  }

  const aNames = unique(la.taskNames);
  const bNames = unique(lb.taskNames);
  const aSet = new Set(aNames);
  const bSet = new Set(bNames);
  const aAll = new Set(asIs.tasks.map((t) => t.name));
  const bAll = new Set(final.tasks.map((t) => t.name));

  const kept = aNames.filter((n) => bSet.has(n));
  const removed = aNames.filter((n) => !bSet.has(n) && !bAll.has(n));
  const movedOut = aNames
    .filter((n) => !bSet.has(n) && bAll.has(n))
    .map((n) => ({ name: n, lane: laneNameOfTask(final, n) }));
  const added = bNames.filter((n) => !aSet.has(n) && !aAll.has(n));
  const movedIn = bNames
    .filter((n) => !aSet.has(n) && aAll.has(n))
    .map((n) => ({ name: n, lane: laneNameOfTask(asIs, n) }));
  const changed = removed.length + added.length + movedIn.length + movedOut.length > 0;

  return {
    status: changed ? "changed" : "unchanged",
    asIsLane: la,
    finalLane: lb,
    asIsTaskCount: la.taskNames.length,
    finalTaskCount: lb.taskNames.length,
    kept,
    added,
    removed,
    movedIn,
    movedOut,
  };
}

const ELEMENT_LABELS: Partial<Record<ElementType, string>> = {
  subProcess: "sub-processes",
  userTask: "user tasks",
  sendTask: "send tasks",
  receiveTask: "receive tasks",
  serviceTask: "service tasks",
  manualTask: "manual tasks",
  scriptTask: "script tasks",
  businessRuleTask: "business-rule tasks",
  exclusiveGateway: "exclusive gateways",
  parallelGateway: "parallel gateways",
  inclusiveGateway: "inclusive gateways",
  eventBasedGateway: "event-based gateways",
  timerEventDefinition: "timer events",
  messageEventDefinition: "message events",
  dataStoreReference: "data stores",
  dataObjectReference: "data objects",
  group: "groups",
};

export type KeyChange = { id: string; title: string; detail: string };

function countWords(diff: number, noun: string): string {
  if (diff === 0) return `the same number of ${noun}`;
  return `${Math.abs(diff)} ${diff < 0 ? "fewer" : "more"} ${noun}`;
}

/** A short, factual list of differences between the drawings, generated from the parsed files. */
export function keyChanges(
  asIs: ParsedModel,
  final: ParsedModel,
  departments: string[],
): KeyChange[] {
  const out: KeyChange[] = [];
  const fa = asIs.facts;
  const fb = final.facts;

  out.push({
    id: "tasks",
    title: "Task count",
    detail: `The final model has ${fb.taskCount} tasks and the as-is model ${fa.taskCount}: ${countWords(fb.taskCount - fa.taskCount, "tasks")}.`,
  });

  const aNames = unique(asIs.tasks.map((t) => t.name).filter(Boolean));
  const bNames = unique(final.tasks.map((t) => t.name).filter(Boolean));
  const shared = aNames.filter((n) => bNames.includes(n)).sort();
  out.push({
    id: "task-names",
    title: "Task names",
    detail: `${shared.length} task ${shared.length === 1 ? "name appears" : "names appear"} in both models${shared.length ? ` (${joinList(shared)})` : ""}. The other ${aNames.length - shared.length} as-is and ${bNames.length - shared.length} final task names each appear in only one model.`,
  });

  // Lane labels are compared in canonical form (case, spacing and known typos normalised).
  const aLanes = unique(asIs.lanes.map((l) => l.name).filter(Boolean));
  const bLanes = unique(final.lanes.map((l) => l.name).filter(Boolean));
  const aKeys = new Set(aLanes.map(canonicalLabel));
  const bKeys = new Set(bLanes.map(canonicalLabel));
  const corrected = [...aLanes, ...bLanes].filter(isTypoCorrected);
  const typoNote = corrected.length
    ? ` Typo normalised: ${joinList(corrected.map((n) => `“${n}” is read as “${canonicalLabel(n).replace(/^./, (c) => c.toUpperCase())}”`))}.`
    : "";
  out.push({
    id: "lanes",
    title: "Lanes",
    detail: `${fa.laneCount} lanes become ${fb.laneCount}. Labels in both: ${joinList(aLanes.filter((n) => bKeys.has(canonicalLabel(n))))}. Only in the as-is model: ${joinList(aLanes.filter((n) => !bKeys.has(canonicalLabel(n))))}. Only in the final model: ${joinList(bLanes.filter((n) => !aKeys.has(canonicalLabel(n))))}.${typoNote}`,
  });

  const named = (ps: string[]) => unique(ps.filter((p) => p !== "(unnamed pool)"));
  const aPools = named(fa.participants);
  const bPools = named(fb.participants);
  const unnamedFinal =
    fb.participants.length - fb.participants.filter((p) => p !== "(unnamed pool)").length;
  const unnamedAsIs =
    fa.participants.length - fa.participants.filter((p) => p !== "(unnamed pool)").length;
  const unnamedNote = [
    unnamedAsIs
      ? `${unnamedAsIs} as-is ${unnamedAsIs === 1 ? "pool is" : "pools are"} unnamed.`
      : "",
    unnamedFinal
      ? `${unnamedFinal} final ${unnamedFinal === 1 ? "pool is" : "pools are"} unnamed.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  out.push({
    id: "pools",
    title: "Pools",
    detail: `${fa.participants.length} pools become ${fb.participants.length}. Named only in the final model: ${joinList(bPools.filter((p) => !aPools.includes(p)))}. Named only in the as-is model: ${joinList(aPools.filter((p) => !bPools.includes(p)))}.${unnamedNote ? ` ${unnamedNote}` : ""}`,
  });

  out.push({
    id: "handoffs",
    title: "Handoffs",
    detail: `Message flows between pools go from ${fa.messageFlowCount} to ${fb.messageFlowCount}; sequence flows crossing lanes go from ${fa.crossLaneSequenceFlowCount} to ${fb.crossLaneSequenceFlowCount}.`,
  });

  const typeList = (from: ParsedModel, other: ParsedModel) =>
    (Object.keys(ELEMENT_LABELS) as ElementType[])
      .filter((t) => from.facts.elementTypeCounts[t] > 0 && other.facts.elementTypeCounts[t] === 0)
      .map((t) => `${ELEMENT_LABELS[t]} (${from.facts.elementTypeCounts[t]})`);
  const onlyFinal = typeList(final, asIs);
  const onlyAsIs = typeList(asIs, final);
  if (onlyFinal.length || onlyAsIs.length) {
    out.push({
      id: "elements",
      title: "Modelling elements",
      detail: [
        onlyFinal.length ? `Used only in the final model: ${joinList(onlyFinal)}.` : "",
        onlyAsIs.length ? `Used only in the as-is model: ${joinList(onlyAsIs)}.` : "",
      ]
        .filter(Boolean)
        .join(" "),
    });
  }

  const paired = departments.filter((d) => {
    const c = laneChangeForDepartment(d, asIs, final);
    return c.status !== "not-mapped";
  });
  const changed = paired.filter(
    (d) => laneChangeForDepartment(d, asIs, final).status === "changed",
  );
  out.push({
    id: "departments",
    title: "Issue departments",
    detail: `${paired.length} of ${departments.length} workbook departments have a matching lane in both models (${joinList(paired)}); ${changed.length} of these lanes hold different task names in the final model. The other ${departments.length - paired.length} are not mapped.`,
  });

  return out;
}
