import { ChevronDown } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { LaneMapping } from "@/lib/bpmn-model";
import type { Issue } from "@/lib/issues";
import { MODEL_SOURCES } from "@/lib/models";
import { MatchBadge } from "./match-badge";
import type { IssueMappings } from "./types";

function MappingExplanation({ mapping, department }: { mapping: LaneMapping; department: string }) {
  if (mapping.status === "exact") {
    return (
      <div className="space-y-2 text-sm">
        {mapping.matches.map((lane) => (
          <div key={lane.id}>
            <p>
              Highlighted lane <strong>“{lane.name}”</strong>{" "}
              <span className="font-mono text-xs text-muted-foreground">{lane.id}</span> has exactly
              the label “{department}”.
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
        No lane in this model is labelled exactly “{department}”, so nothing is highlighted. The
        mapping needs review.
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
}: {
  issue: Issue | undefined;
  mappings: IssueMappings | undefined;
}) {
  if (!issue) {
    return (
      <div className="rounded-md border border-dashed bg-card p-4 text-sm text-muted-foreground">
        No issue selected. Pick one from the list to highlight its department lane where an exact
        label match exists.
      </div>
    );
  }
  return (
    <div className="rounded-md border bg-card p-4">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        Selected issue
      </p>
      <h3 className="mt-0.5 text-lg font-semibold">{issue.department}</h3>
      <p className="mt-1 text-sm">{issue.note}</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {MODEL_SOURCES.map((source) => {
          const mapping = mappings?.[source.key];
          return (
            <div key={source.key} className="min-w-0 space-y-2">
              <MatchBadge mapping={mapping} label={source.title} />
              {mapping && <MappingExplanation mapping={mapping} department={issue.department} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
