import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import type { Issue } from "@/lib/issues";
import { cn } from "@/lib/utils";
import type { LaneChange } from "@/lib/model-comparison";
import { LaneChangeLine } from "./lane-change";
import { MatchStatus } from "./match-badge";
import type { IssueMappings, MatchFilter } from "./types";

const FILTERS: { value: MatchFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "exact", label: "Has a matching lane" },
  { value: "review", label: "Needs review" },
];

type Props = {
  issues: Issue[];
  totalCount: number;
  mappings: Record<string, IssueMappings>;
  laneChanges: Record<string, LaneChange>;
  query: string;
  match: MatchFilter;
  selectedId: string;
  mappingsReady: boolean;
  onQueryChange: (q: string) => void;
  onMatchChange: (m: MatchFilter) => void;
  onSelect: (id: string) => void;
};

export function IssueNotes({
  issues,
  totalCount,
  mappings,
  laneChanges,
  query,
  match,
  selectedId,
  mappingsReady,
  onQueryChange,
  onMatchChange,
  onSelect,
}: Props) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <label htmlFor="issue-search" className="sr-only">
            Search issues
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="issue-search"
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search department or note"
            className="h-10 bg-card pl-9"
          />
        </div>
        <div
          role="group"
          aria-label="Filter by lane match"
          className="inline-flex w-full rounded-md border bg-card p-0.5 md:w-auto"
        >
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={match === f.value}
              disabled={!mappingsReady && f.value !== "all"}
              onClick={() => onMatchChange(f.value)}
              className={cn(
                "flex-1 rounded-[calc(var(--radius)-2px)] px-3 py-1.5 text-sm whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50 md:flex-none",
                match === f.value
                  ? "bg-primary font-medium text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Showing {issues.length} of {totalCount} issues
        {match === "exact" && " with a matching lane in at least one model"}
        {match === "review" && " with no matching lane in either model"}
      </p>

      {issues.length === 0 ? (
        <div className="rounded-md border border-dashed bg-card py-10 text-center text-sm text-muted-foreground">
          <p>No issues match these filters.</p>
          <button
            type="button"
            className="mt-2 inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
            onClick={() => {
              onQueryChange("");
              onMatchChange("all");
            }}
          >
            <X className="size-3.5" aria-hidden /> Clear filters
          </button>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {issues.map((issue) => {
            const selected = issue.id === selectedId;
            const m = mappings[issue.id];
            return (
              <li key={issue.id} className="flex">
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelect(issue.id)}
                  className={cn(
                    "group flex w-full flex-col rounded-md border border-l-4 bg-card p-4 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-hidden",
                    selected
                      ? "border-primary border-l-primary bg-accent"
                      : "border-l-border hover:border-primary/40 hover:border-l-primary/60",
                  )}
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-semibold text-ink-strong">{issue.department}</span>
                    <span
                      className={cn(
                        "shrink-0 text-xs",
                        selected ? "font-medium text-primary" : "text-muted-foreground",
                      )}
                    >
                      {selected ? "Shown above" : "Show in models"}
                    </span>
                  </span>
                  <span className="mt-1.5 block flex-1 text-sm leading-relaxed text-foreground/85">
                    {issue.note}
                  </span>
                  {issue.sourceCaveat && (
                    <span className="mt-2 block text-sm leading-relaxed text-muted-foreground">
                      {issue.sourceCaveat}
                    </span>
                  )}
                  <span className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-dashed pt-2.5">
                    <MatchStatus mapping={m?.asIs} label="As-is" />
                    <MatchStatus mapping={m?.final} label="Final" />
                  </span>
                  <LaneChangeLine change={laneChanges[issue.id]} className="mt-2" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
