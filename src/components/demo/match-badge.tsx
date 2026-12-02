import { CircleCheck, CircleDashed } from "lucide-react";
import type { LaneMapping } from "@/lib/bpmn-model";
import { cn } from "@/lib/utils";

/** Quiet inline status: icon + text, no filled pill. */
export function MatchStatus({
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
        className={cn("inline-flex items-center gap-1 text-xs text-muted-foreground", className)}
      >
        {label}: checking…
      </span>
    );
  }
  const exact = mapping.status === "exact";
  const Icon = exact ? CircleCheck : CircleDashed;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs",
        exact ? "font-medium text-match" : "text-review",
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      <span>
        {label}: {exact ? "matching lane" : "needs review"}
      </span>
    </span>
  );
}
