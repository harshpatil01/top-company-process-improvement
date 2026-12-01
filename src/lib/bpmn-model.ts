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
};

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
};

export type ParsedModel = { lanes: LaneInfo[]; facts: ModelFacts };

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

  const lanes: LaneInfo[] = [];
  const walk = (
    laneSet: Element,
    depth: number,
    parentId: string | null,
    participantName: string | null,
  ) => {
    for (const lane of bpmnChildren(laneSet, "lane")) {
      const id = lane.getAttribute("id") ?? "";
      const refs = bpmnChildren(lane, "flowNodeRef").map((r) => (r.textContent ?? "").trim());
      lanes.push({
        id,
        name: normalizeLabel(lane.getAttribute("name") ?? ""),
        depth,
        parentId,
        participantName,
        elementNames: refs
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

  const root = doc.documentElement;
  return {
    lanes,
    facts: {
      exporter: root.getAttribute("exporter"),
      exporterVersion: root.getAttribute("exporterVersion"),
      participants,
      laneCount: lanes.length,
      taskCount: countLocal(doc, [
        "task",
        "userTask",
        "sendTask",
        "receiveTask",
        "serviceTask",
        "manualTask",
        "scriptTask",
        "businessRuleTask",
      ]),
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
    },
  };
}

/**
 * The only rule that highlights a lane: the lane name is identical to the department label,
 * letter case included, ignoring leading/trailing and repeated spaces.
 */
export function findExactLaneMatches(label: string, lanes: LaneInfo[]): LaneInfo[] {
  const target = normalizeLabel(label);
  if (!target) return [];
  return lanes.filter((lane) => lane.name === target);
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
