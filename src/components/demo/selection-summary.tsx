import { ChevronDown } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { isTypoCorrected, type LaneMapping } from "@/lib/bpmn-model";
import type { Issue } from "@/lib/issues";
import type { LaneChange } from "@/lib/model-comparison";
import { LaneChangeDetail } from "./lane-change";
import { MODEL_SOURCES } from "@/lib/models";
import { MatchStatus } from "./match-badge";
import type { IssueMappings } from "./types";

function MappingExplanation({ mapping, department }: { mapping: LaneMapping; department: string }) {
  if (mapping.status === "exact") {
    return (
      <div className="space-y-2 text-sm">
        {mapping.matches.map((lane) => (
          <div key={lane.id}>
            <p>
              Highlighted lane <strong>“{lane.name}”</strong>{" "}
              <span className="font-mono text-xs text-muted-foreground">{lane.id}</span>{" "}
              {lane.name === department
                ? `has exactly the label “${department}”.`
                : isTypoCorrected(lane.name)
                  ? `matches “${department}” after correcting a typo in the source file.`
                  : `matches “${department}” ignoring letter case and spacing.`}
            </p>
            {lane.elementNames.length > 0 && (
              <Collapsible>
                <CollapsibleTrigger className="group mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                  <ChevronDown
                    className="size-3.5 transition-transform group-data-[state=open]:rotate-180"
                    aria-hidden
                  />
                  {lane.elementNames.length} named elements in this lane (from the file)
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">
                    {lane.elementNames.map((n, i) => (
                      <li key={`${n}-${i}`}>{n}</li>
                    ))}
                  </ul>
                </CollapsibleContent>
              </Collapsible>
            )}
          </div>
        ))}
        {mapping.similar.length > 0 && <SimilarNote mapping={mapping} />}
      </div>
    );
  }
  return (
    <div className="space-y-2 text-sm">
      <p>
        No lane in this model matches “{department}”, so nothing is highlighted. The mapping needs
        review.
      </p>
      {mapping.similar.length > 0 ? (
        <SimilarNote mapping={mapping} />
      ) : (
        <p className="text-xs text-muted-foreground">
          No lane label here shares wording with “{department}”.
        </p>
      )}
    </div>
  );
}

function SimilarNote({ mapping }: { mapping: LaneMapping }) {
  return (
    <p className="text-xs text-muted-foreground">
      Labels with related wording, <em>not</em> highlighted and not validated:{" "}
      {mapping.similar.map((l, i) => (
        <span key={l.id}>
          {i > 0 && ", "}“{l.name}”
        </span>
      ))}
      .
    </p>
  );
}

export function SelectionSummary({
  issue,
  mappings,
  laneChange,
}: {
  issue: Issue | undefined;
  mappings: IssueMappings | undefined;
  laneChange: LaneChange | undefined;
}) {
  if (!issue) {
    return (
      <div
        aria-live="polite"
        className="rounded-md border border-dashed bg-card px-4 py-3 text-sm text-muted-foreground"
      >
        No department selected. The full models are shown. Pick a department to highlight its lane
        where a label match exists.
      </div>
    );
  }
  return (
    <div aria-live="polite" className="rounded-md border bg-card p-4 sm:p-5">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        Workbook note · {issue.department}
      </p>
      <p className="mt-1 max-w-3xl text-base text-ink-strong">{issue.note}</p>
      {issue.sourceCaveat && (
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          {issue.sourceCaveat}
        </p>
      )}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {MODEL_SOURCES.map((source) => {
          const mapping = mappings?.[source.key];
          return (
            <div key={source.key} className="min-w-0 space-y-2">
              <MatchStatus mapping={mapping} label={source.title} className="text-sm" />
              {mapping && <MappingExplanation mapping={mapping} department={issue.department} />}
            </div>
          );
        })}
      </div>
      <div className="mt-4">
        <LaneChangeDetail change={laneChange} />
      </div>
    </div>
  );
}
