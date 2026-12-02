/**
 * Pure helpers that read lane structure and element counts from BPMN 2.0 XML.
 * Uses DOMParser, so it runs in the browser (and in jsdom for tests), never during SSR.
 */

const BPMN_NS = "http://www.omg.org/spec/BPMN/20100524/MODEL";

export type LaneInfo = {
  id: string;
  name: string;
  depth: number;
  parentId: string | null;
  participantName: string | null;
  elementNames: string[];
  /** Names of the tasks referenced by this lane (nested lanes' tasks included, as in the file). */
  taskNames: string[];
};

export type TaskInfo = {
  id: string;
  name: string;
  /** Innermost lane that references the task, or null when it sits outside any lane. */
  laneId: string | null;
};

/** Element types counted for the "modelling elements" comparison. */
export const ELEMENT_TYPES = [
  "subProcess",
  "userTask",
  "sendTask",
  "receiveTask",
  "serviceTask",
  "manualTask",
  "scriptTask",
  "businessRuleTask",
  "exclusiveGateway",
  "parallelGateway",
  "inclusiveGateway",
  "eventBasedGateway",
  "timerEventDefinition",
  "messageEventDefinition",
  "dataStoreReference",
  "dataObjectReference",
  "textAnnotation",
  "group",
] as const;
export type ElementType = (typeof ELEMENT_TYPES)[number];

const TASK_TYPES = [
  "task",
  "userTask",
  "sendTask",
  "receiveTask",
  "serviceTask",
  "manualTask",
  "scriptTask",
  "businessRuleTask",
];

export type ModelFacts = {
  exporter: string | null;
  exporterVersion: string | null;
  participants: string[];
  laneCount: number;
  taskCount: number;
  gatewayCount: number;
  eventCount: number;
  subProcessCount: number;
  messageFlowCount: number;
  sequenceFlowCount: number;
  /** Sequence flows whose source and target sit in different innermost lanes. */
  crossLaneSequenceFlowCount: number;
  elementTypeCounts: Record<ElementType, number>;
};

export type ParsedModel = { lanes: LaneInfo[]; tasks: TaskInfo[]; facts: ModelFacts };

export function normalizeLabel(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function bpmnChildren(el: Element, localName: string): Element[] {
  return Array.from(el.children).filter(
    (c) => c.namespaceURI === BPMN_NS && c.localName === localName,
  );
}

function countLocal(doc: Document, names: string[]): number {
  return names.reduce((sum, n) => sum + doc.getElementsByTagNameNS(BPMN_NS, n).length, 0);
}

export function parseBpmn(xml: string): ParsedModel {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.getElementsByTagName("parsererror").length > 0) {
    throw new Error("The BPMN file could not be read as XML.");
  }

  const nameById = new Map<string, string>();
  for (const el of Array.from(doc.getElementsByTagNameNS(BPMN_NS, "*"))) {
    const id = el.getAttribute("id");
    const name = el.getAttribute("name");
    if (id && name && normalizeLabel(name)) nameById.set(id, normalizeLabel(name));
  }

  const participantByProcess = new Map<string, string | null>();
  const participants: string[] = [];
  for (const p of Array.from(doc.getElementsByTagNameNS(BPMN_NS, "participant"))) {
    const name = p.getAttribute("name");
    const label = name ? normalizeLabel(name) : "";
    participants.push(label || "(unnamed pool)");
    const ref = p.getAttribute("processRef");
    if (ref) participantByProcess.set(ref, label || null);
  }

  const taskIds = new Set<string>();
  for (const t of TASK_TYPES) {
    for (const el of Array.from(doc.getElementsByTagNameNS(BPMN_NS, t))) {
      const id = el.getAttribute("id");
      if (id) taskIds.add(id);
    }
  }

  const lanes: LaneInfo[] = [];
  const innermostLane = new Map<string, { id: string; depth: number }>();
  const walk = (
    laneSet: Element,
    depth: number,
    parentId: string | null,
    participantName: string | null,
  ) => {
    for (const lane of bpmnChildren(laneSet, "lane")) {
      const id = lane.getAttribute("id") ?? "";
      const refs = bpmnChildren(lane, "flowNodeRef").map((r) => (r.textContent ?? "").trim());
      for (const ref of refs) {
        const prev = innermostLane.get(ref);
        if (!prev || prev.depth < depth) innermostLane.set(ref, { id, depth });
      }
      lanes.push({
        id,
        name: normalizeLabel(lane.getAttribute("name") ?? ""),
        depth,
        parentId,
        participantName,
        elementNames: refs
          .map((ref) => nameById.get(ref))
          .filter((n): n is string => typeof n === "string"),
        taskNames: refs
          .filter((ref) => taskIds.has(ref))
          .map((ref) => nameById.get(ref))
          .filter((n): n is string => typeof n === "string"),
      });
      for (const child of bpmnChildren(lane, "childLaneSet")) {
        walk(child, depth + 1, id, participantName);
      }
    }
  };

  for (const process of Array.from(doc.getElementsByTagNameNS(BPMN_NS, "process"))) {
    const participantName = participantByProcess.get(process.getAttribute("id") ?? "") ?? null;
    for (const laneSet of bpmnChildren(process, "laneSet")) walk(laneSet, 0, null, participantName);
  }

  const tasks: TaskInfo[] = Array.from(taskIds).map((id) => ({
    id,
    name: nameById.get(id) ?? "",
    laneId: innermostLane.get(id)?.id ?? null,
  }));

  const sequenceFlows = Array.from(doc.getElementsByTagNameNS(BPMN_NS, "sequenceFlow"));
  const crossLaneSequenceFlowCount = sequenceFlows.filter((f) => {
    const from = innermostLane.get(f.getAttribute("sourceRef") ?? "");
    const to = innermostLane.get(f.getAttribute("targetRef") ?? "");
    return Boolean(from && to && from.id !== to.id);
  }).length;

  const elementTypeCounts = Object.fromEntries(
    ELEMENT_TYPES.map((t) => [t, countLocal(doc, [t])]),
  ) as Record<ElementType, number>;

  const root = doc.documentElement;
  return {
    lanes,
    tasks,
    facts: {
      exporter: root.getAttribute("exporter"),
      exporterVersion: root.getAttribute("exporterVersion"),
      participants,
      laneCount: lanes.length,
      taskCount: countLocal(doc, TASK_TYPES),
      gatewayCount: countLocal(doc, [
        "exclusiveGateway",
        "parallelGateway",
        "inclusiveGateway",
        "eventBasedGateway",
        "complexGateway",
      ]),
      eventCount: countLocal(doc, [
        "startEvent",
        "endEvent",
        "intermediateThrowEvent",
        "intermediateCatchEvent",
        "boundaryEvent",
      ]),
      subProcessCount: countLocal(doc, ["subProcess"]),
      messageFlowCount: countLocal(doc, ["messageFlow"]),
      sequenceFlowCount: sequenceFlows.length,
      crossLaneSequenceFlowCount,
      elementTypeCounts,
    },
  };
}

/**
 * Known spelling mistakes in the source BPMN files, read as the intended label when matching.
 * The files themselves are left unchanged. Keys and values are in canonical (lower-case) form.
 */
export const LANE_LABEL_TYPOS: Record<string, string> = {
  ebngineering: "engineering",
};

/** Canonical form used for matching: spaces collapsed, lower case, known typos corrected. */
export function canonicalLabel(value: string): string {
  const base = normalizeLabel(value).toLowerCase();
  return LANE_LABEL_TYPOS[base] ?? base;
}

/** True when the lane only matches because a known typo in the file was corrected. */
export function isTypoCorrected(laneName: string): boolean {
  return normalizeLabel(laneName).toLowerCase() in LANE_LABEL_TYPOS;
}

/**
 * The only rule that highlights a lane: its canonical name equals the department label's
 * canonical form (case and extra spaces ignored, known source typos corrected). When several lanes
 * match, lanes whose name is literally identical to the label win, so a parent lane that differs
 * only in letter case is not highlighted alongside its exactly-named child.
 */
export function findExactLaneMatches(label: string, lanes: LaneInfo[]): LaneInfo[] {
  const target = canonicalLabel(label);
  if (!target) return [];
  const matches = lanes.filter((lane) => lane.name && canonicalLabel(lane.name) === target);
  if (matches.length <= 1) return matches;
  const literal = matches.filter((lane) => lane.name === normalizeLabel(label));
  return literal.length > 0 ? literal : matches;
}

function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0] ?? 0;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = row[j] ?? 0;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min((row[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, prev + cost);
      prev = temp;
    }
  }
  return row[b.length] ?? 0;
}

function words(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4);
}

/**
 * Lanes whose wording resembles the label (case-only difference, small typo, shared word, or a
 * reviewer hint). These are review prompts only and are never highlighted.
 */
export function findSimilarLanes(
  label: string,
  lanes: LaneInfo[],
  reviewHints: string[] = [],
): LaneInfo[] {
  const exact = new Set(findExactLaneMatches(label, lanes).map((l) => l.id));
  const target = normalizeLabel(label).toLowerCase();
  const targetWords = new Set([label, ...reviewHints].flatMap(words));
  const hints = reviewHints.map((h) => normalizeLabel(h).toLowerCase()).filter(Boolean);

  return lanes.filter((lane) => {
    if (exact.has(lane.id) || !lane.name) return false;
    const name = lane.name.toLowerCase();
    if (name === target) return true;
    if (target.length >= 5 && editDistance(name, target) <= 2) return true;
    if (hints.some((h) => name.includes(h))) return true;
    return words(lane.name).some((w) => targetWords.has(w));
  });
}

export type LaneMapping = {
  status: "exact" | "review";
  matches: LaneInfo[];
  similar: LaneInfo[];
};

export function mapLabelToLanes(
  label: string,
  lanes: LaneInfo[],
  reviewHints: string[] = [],
): LaneMapping {
  const matches = findExactLaneMatches(label, lanes);
  return {
    status: matches.length > 0 ? "exact" : "review",
    matches,
    similar: findSimilarLanes(label, lanes, reviewHints),
  };
}
