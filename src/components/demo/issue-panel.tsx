import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Issue } from "@/lib/issues";
import { cn } from "@/lib/utils";
import { MatchBadge } from "./match-badge";
import type { IssueMappings, MatchFilter } from "./types";

const FILTERS: { value: MatchFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "exact", label: "Has exact lane" },
  { value: "review", label: "Needs review" },
];

type Props = {
  issues: Issue[];
  totalCount: number;
  mappings: Record<string, IssueMappings>;
  query: string;
  match: MatchFilter;
  selectedId: string;
  mappingsReady: boolean;
  onQueryChange: (q: string) => void;
  onMatchChange: (m: MatchFilter) => void;
  onSelect: (id: string) => void;
};

export function IssuePanel({
  issues,
  totalCount,
  mappings,
  query,
  match,
  selectedId,
  mappingsReady,
  onQueryChange,
  onMatchChange,
  onSelect,
}: Props) {
  return (
    <section aria-labelledby="issues-heading" className="flex min-h-0 flex-col">
      <div className="space-y-3 border-b pb-4">
        <div>
          <h2 id="issues-heading" className="text-xl font-semibold">
            Issues from the project workbook
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Select an issue to look for its department lane in both models.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="issue-search" className="sr-only">
            Search issues
          </Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              id="issue-search"
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search department or note"
              className="bg-card pl-8"
            />
          </div>
        </div>
        <div role="group" aria-label="Filter by lane match" className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={match === f.value}
              disabled={!mappingsReady && f.value !== "all"}
              onClick={() => onMatchChange(f.value)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50",
                match === f.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-foreground hover:bg-accent",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          Showing {issues.length} of {totalCount} issues
          {match === "exact" && " with an exact lane in at least one model"}
          {match === "review" && " with no exact lane in either model"}
        </p>
      </div>

      {issues.length === 0 ? (
        <div className="py-8 text-center text-sm text-muted-foreground">
          <p>No issues match these filters.</p>
          <button
            type="button"
            className="mt-2 inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
            onClick={() => {
              onQueryChange("");
              onMatchChange("all");
            }}
          >
            <X className="size-3.5" aria-hidden /> Clear filters
          </button>
        </div>
      ) : (
        <ul className="mt-3 space-y-2 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1">
          {issues.map((issue) => {
            const selected = issue.id === selectedId;
            const m = mappings[issue.id];
            return (
              <li key={issue.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelect(issue.id)}
                  className={cn(
                    "w-full rounded-md border p-3 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden",
                    selected
                      ? "border-primary bg-accent"
                      : "bg-card hover:border-ring/60 hover:bg-accent/50",
                  )}
                >
                  <span className="block font-medium">{issue.department}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{issue.note}</span>
                  <span className="mt-2 flex flex-wrap gap-1.5">
                    <MatchBadge mapping={m?.asIs} label="As-is" />
                    <MatchBadge mapping={m?.final} label="Final" />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
