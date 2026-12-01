import { lazy, Suspense } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { ChevronDown, Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { LaneMapping } from "@/lib/bpmn-model";
import type { ModelSource } from "@/lib/models";
import { cn } from "@/lib/utils";
import type { LoadedModel } from "./types";

const BpmnViewer = lazy(() => import("./bpmn-viewer"));

function ViewerPlaceholder({ message }: { message: string }) {
  return (
    <div className="flex h-[380px] items-center justify-center rounded-md border bg-card text-sm text-muted-foreground sm:h-[460px] xl:h-[540px]">
      {message}
    </div>
  );
}

type Props = {
  source: ModelSource;
  model: LoadedModel | undefined;
  error: Error | null;
  onRetry: () => void;
  mapping: LaneMapping | undefined;
  department: string | undefined;
};

export function ModelPanel({ source, model, error, onRetry, mapping, department }: Props) {
  const highlightIds = mapping?.matches.map((l) => l.id) ?? [];
  const facts = model?.parsed.facts;
  const headingId = `model-${source.key}`;

  return (
    <section aria-labelledby={headingId} className="min-w-0 space-y-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 id={headingId} className="text-xl font-semibold">
            {source.title}
          </h2>
          <p className="text-sm text-muted-foreground">{source.description}</p>
        </div>
        <Button asChild size="sm" variant="outline" className="shrink-0">
          <a href={source.path} download={source.originalFileName}>
            <Download />
            <span className="hidden sm:inline">.bpmn file</span>
            <span className="sr-only sm:hidden">Download {source.originalFileName}</span>
          </a>
        </Button>
      </div>

      <div
        role="status"
        className={cn(
          "flex items-center rounded-md px-3 py-2 text-sm xl:min-h-16",
          !department && "bg-muted text-muted-foreground",
          department && mapping?.status === "exact" && "bg-match-soft text-match",
          department && mapping?.status === "review" && "bg-review-soft text-review",
        )}
      >
        {!department && "Full model shown. Select an issue to check for a matching lane."}
        {department &&
          mapping?.status === "exact" &&
          `Highlighted: lane “${mapping.matches.map((l) => l.name).join("”, “")}” (exact label match).`}
        {department &&
          mapping?.status === "review" &&
          `No lane labelled “${department}” in this model. Mapping needs review; nothing highlighted.`}
        {department && !mapping && "Reading lanes from the file…"}
      </div>

      {error ? (
        <div className="flex h-[380px] flex-col items-center justify-center gap-3 rounded-md border bg-card p-4 text-center text-sm sm:h-[460px]">
          <p>{source.originalFileName} could not be loaded.</p>
          <Button size="sm" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : !model ? (
        <ViewerPlaceholder message="Loading model file…" />
      ) : (
        <ClientOnly fallback={<ViewerPlaceholder message="Rendering diagram…" />}>
          <Suspense fallback={<ViewerPlaceholder message="Rendering diagram…" />}>
            <BpmnViewer
              xml={model.xml}
              title={`${source.title} BPMN diagram`}
              highlightLaneIds={highlightIds}
            />
          </Suspense>
        </ClientOnly>
      )}

      {model && facts && (
        <Collapsible className="rounded-md border bg-card">
          <CollapsibleTrigger className="group flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm font-medium focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden">
            <span>Lanes and element counts in {source.originalFileName}</span>
            <ChevronDown
              className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180"
              aria-hidden
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="border-t px-3 py-3 text-sm">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-3">
              {[
                ["Pools", facts.participants.length],
                ["Lanes", facts.laneCount],
                ["Tasks", facts.taskCount],
                ["Gateways", facts.gatewayCount],
                ["Events", facts.eventCount],
                ["Message flows", facts.messageFlowCount],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2 border-b border-dashed py-1">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-mono tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-xs text-muted-foreground">
              Counted from the XML elements in the file; these describe the model, not process
              performance. Pools: {facts.participants.join(", ")}.
              {facts.exporter &&
                ` Exported with ${facts.exporter}${facts.exporterVersion ? ` ${facts.exporterVersion}` : ""}.`}
            </p>
            <h3 className="mt-3 font-sans text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Lane structure
            </h3>
            <ul className="mt-1 space-y-0.5 text-xs">
              {model.parsed.lanes.map((lane) => {
                const on = highlightIds.includes(lane.id);
                return (
                  <li
                    key={lane.id}
                    style={{ paddingLeft: `${lane.depth * 1}rem` }}
                    className={cn(
                      "flex items-baseline justify-between gap-2 rounded-sm px-1 py-0.5",
                      on && "bg-lane-highlight font-semibold",
                    )}
                  >
                    <span className="min-w-0 truncate">
                      {lane.name || "(unnamed lane)"}
                      {on && <span className="sr-only"> (highlighted)</span>}
                    </span>
                    <span className="shrink-0 font-mono text-muted-foreground">{lane.id}</span>
                  </li>
                );
              })}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      )}
    </section>
  );
}
