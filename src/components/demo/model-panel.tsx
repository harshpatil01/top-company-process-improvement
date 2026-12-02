import { lazy, Suspense } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { LaneMapping } from "@/lib/bpmn-model";
import type { ModelSource } from "@/lib/models";
import { cn } from "@/lib/utils";
import type { LoadedModel } from "./types";

const BpmnViewer = lazy(() => import("./bpmn-viewer"));

function ViewerPlaceholder({ message }: { message: string }) {
  return (
    <div className="flex h-[380px] items-center justify-center rounded-md border bg-card text-sm text-muted-foreground sm:h-[460px] xl:h-[560px]">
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
  const headingId = `model-${source.key}`;
  const exact = mapping?.status === "exact";

  return (
    <section aria-labelledby={headingId} className="min-w-0 space-y-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <h3 id={headingId} className="text-xl font-semibold text-ink-strong">
            {source.title}
          </h3>
          <p className="text-sm text-muted-foreground">{source.description}</p>
        </div>
        <Button asChild size="icon" variant="ghost" className="shrink-0">
          <a
            href={source.path}
            download={source.originalFileName}
            title={`Download ${source.originalFileName}`}
          >
            <Download />
            <span className="sr-only">Download {source.originalFileName}</span>
          </a>
        </Button>
      </div>

      <div
        role="status"
        className={cn(
          "flex min-h-11 items-center gap-2 rounded-md border px-3 py-2 text-sm",
          department && exact
            ? "border-lane-highlight-stroke/40 bg-card"
            : "bg-card text-muted-foreground",
        )}
      >
        {department && exact && (
          <span
            className="size-3 shrink-0 rounded-sm border border-lane-highlight-stroke bg-lane-highlight"
            aria-hidden
          />
        )}
        <span className="min-w-0">
          {!department && "Full model shown."}
          {department && exact && (
            <>
              Highlighted lane:{" "}
              <strong className="text-ink-strong">
                “{mapping.matches.map((l) => l.name).join("”, “")}”
              </strong>{" "}
              <span className="text-muted-foreground">(department label match)</span>
            </>
          )}
          {department &&
            mapping?.status === "review" &&
            `No lane labelled “${department}”. Nothing highlighted; mapping needs review.`}
          {department && !mapping && "Reading lanes from the file…"}
        </span>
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
    </section>
  );
}
