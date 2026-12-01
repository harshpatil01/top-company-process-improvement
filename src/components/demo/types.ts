import type { LaneMapping, ParsedModel } from "@/lib/bpmn-model";
import type { ModelKey } from "@/lib/models";

export type LoadedModel = { xml: string; parsed: ParsedModel };
export type IssueMappings = Partial<Record<ModelKey, LaneMapping>>;
export type MatchFilter = "all" | "exact" | "review";
