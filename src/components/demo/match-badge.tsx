import { CircleCheck, CircleHelp } from "lucide-react";
import type { LaneMapping } from "@/lib/bpmn-model";
import { cn } from "@/lib/utils";

export function MatchBadge({
  mapping,
  label,
  className,
}: {
  mapping: LaneMapping | undefined;
  label: string;
  className?: string;
}) {
  if (!mapping) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs text-muted-foreground",
          className,
        )}
      >
        {label}: checking…
      </span>
    );
  }
  const exact = mapping.status === "exact";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        exact ? "bg-match-soft text-match" : "bg-review-soft text-review",
        className,
      )}
    >
      {exact ? (
        <CircleCheck className="size-3.5" aria-hidden />
      ) : (
        <CircleHelp className="size-3.5" aria-hidden />
      )}
      {label}: {exact ? "exact lane" : "needs review"}
    </span>
  );
}
