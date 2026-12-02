import { ArrowLeftRight, ChevronDown, CircleDashed, Equal } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { LaneChange, MovedTask } from "@/lib/model-comparison";
import { cn } from "@/lib/utils";

function movedCount(change: LaneChange) {
  return change.status === "not-mapped" ? 0 : change.movedIn.length + change.movedOut.length;
}

/** One quiet line for an issue card. */
export function LaneChangeLine({
  change,
  className,
}: {
  change: LaneChange | undefined;
  className?: string;
}) {
  if (!change) {
    return (
      <span className={cn("text-xs text-muted-foreground", className)}>Lane change: checking…</span>
    );
  }
  if (change.status === "not-mapped") {
    return (
      <span
        className={cn("inline-flex items-start gap-1 text-xs text-muted-foreground", className)}
      >
        <CircleDashed className="mt-px size-3.5 shrink-0" aria-hidden />
        <span>Lane change: not mapped ({change.short})</span>
      </span>
    );
  }
  const Icon = change.status === "changed" ? ArrowLeftRight : Equal;
  const parts = [
    `${change.asIsTaskCount} → ${change.finalTaskCount} tasks`,
    change.added.length ? `${change.added.length} added` : "",
    change.removed.length ? `${change.removed.length} removed` : "",
    movedCount(change) ? `${movedCount(change)} moved` : "",
    change.kept.length ? `${change.kept.length} kept` : "",
  ].filter(Boolean);
  return (
    <span className={cn("inline-flex items-start gap-1 text-xs text-foreground/85", className)}>
      <Icon className="mt-px size-3.5 shrink-0 text-primary" aria-hidden />
      <span>
        <span className="font-medium text-ink-strong">
          Lane {change.status === "changed" ? "changed" : "unchanged"}:
        </span>{" "}
        {parts.join(" · ")}
      </span>
    </span>
  );
}

function NameList({ title, names }: { title: string; names: string[] }) {
  if (names.length === 0) return null;
  return (
    <Collapsible>
      <CollapsibleTrigger className="group inline-flex items-center gap-1 rounded-sm text-xs font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden">
        <ChevronDown
          className="size-3.5 transition-transform group-data-[state=open]:rotate-180"
          aria-hidden
        />
        {title} ({names.length})
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">
          {names.map((n, i) => (
            <li key={`${n}-${i}`}>{n}</li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}

const movedLabel = (m: MovedTask, dir: "from" | "to") => `${m.name} (${dir} ${m.lane})`;

/** Detail block for the selected issue. */
export function LaneChangeDetail({ change }: { change: LaneChange | undefined }) {
  return (
    <div className="border-t border-dashed pt-4">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        Lane change between the models
      </p>
      {!change ? (
        <p className="mt-1 text-sm text-muted-foreground">Reading both files…</p>
      ) : change.status === "not-mapped" ? (
        <p className="mt-1 max-w-3xl text-sm">
          <span className="font-medium text-ink-strong">Not mapped.</span> {change.reason}
        </p>
      ) : (
        <div className="mt-1 space-y-2">
          <p className="max-w-3xl text-sm">
            <span className="font-medium text-ink-strong">
              {change.status === "changed" ? "Changed." : "Unchanged."}
            </span>{" "}
            The “{change.asIsLane.name}” lane holds {change.asIsTaskCount} tasks in the as-is model
            and {change.finalTaskCount} in the final model. Tasks are compared by exact name, so a
            renamed task shows as removed and added.
          </p>
          <div className="flex flex-col gap-1.5">
            <NameList title="Added in the final model" names={change.added} />
            <NameList title="Removed from the as-is model" names={change.removed} />
            <NameList
              title="Moved into this lane"
              names={change.movedIn.map((m) => movedLabel(m, "from"))}
            />
            <NameList
              title="Moved to another lane"
              names={change.movedOut.map((m) => movedLabel(m, "to"))}
            />
            <NameList title="Kept in this lane" names={change.kept} />
          </div>
        </div>
      )}
    </div>
  );
}
