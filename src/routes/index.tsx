import { useMemo, useRef } from "react";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { useQueries } from "@tanstack/react-query";
import { z } from "zod";
import { FileCode2, GraduationCap, Info, ListChecks, Workflow } from "lucide-react";

import { IssuePanel } from "@/components/demo/issue-panel";
import { ModelPanel } from "@/components/demo/model-panel";
import { SelectionSummary } from "@/components/demo/selection-summary";
import type { IssueMappings, LoadedModel, MatchFilter } from "@/components/demo/types";
import { mapLabelToLanes } from "@/lib/bpmn-model";
import { ISSUES } from "@/lib/issues";
import { MODEL_SOURCES, modelQueryOptions } from "@/lib/models";

const searchDefaults = { q: "", match: "all", issue: "" };

const searchSchema = z.object({
  q: z.string().default("").catch(""),
  match: z.string().default("all").catch("all"),
  issue: z.string().default("").catch(""),
});

const TITLE = "BPMN Process Redesign Demo · M.Sc. Project, SRH Hamburg";
const DESCRIPTION =
  "Interactive comparison of an as-is and a final BPMN process model from an M.Sc. university project, with a searchable issue list and exact department-lane matching.";

export const Route = createFileRoute("/")({
  // zod 4 is a Standard Schema, so the router accepts it directly.
  validateSearch: searchSchema,
  search: { middlewares: [stripSearchParams(searchDefaults)] },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { q, match: rawMatch, issue: issueId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const summaryRef = useRef<HTMLDivElement>(null);
  const match: MatchFilter = rawMatch === "exact" || rawMatch === "review" ? rawMatch : "all";

  const queries = useQueries({ queries: MODEL_SOURCES.map((s) => modelQueryOptions(s)) });
  const loaded: Record<string, LoadedModel | undefined> = {};
  MODEL_SOURCES.forEach((s, i) => {
    loaded[s.key] = queries[i]?.data;
  });
  const asIsData = queries[0]?.data;
  const finalData = queries[1]?.data;
  const mappingsReady = Boolean(asIsData && finalData);

  const mappings = useMemo(() => {
    const out: Record<string, IssueMappings> = {};
    for (const issue of ISSUES) {
      const m: IssueMappings = {};
      if (asIsData)
        m.asIs = mapLabelToLanes(issue.department, asIsData.parsed.lanes, issue.reviewHints);
      if (finalData)
        m.final = mapLabelToLanes(issue.department, finalData.parsed.lanes, issue.reviewHints);
      out[issue.id] = m;
    }
    return out;
  }, [asIsData, finalData]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return ISSUES.filter((issue) => {
      if (needle && !`${issue.department} ${issue.note}`.toLowerCase().includes(needle))
        return false;
      if (match === "all" || !mappingsReady) return true;
      const m = mappings[issue.id];
      const anyExact = m?.asIs?.status === "exact" || m?.final?.status === "exact";
      return match === "exact" ? anyExact : !anyExact;
    });
  }, [q, match, mappings, mappingsReady]);

  const selected = ISSUES.find((i) => i.id === issueId);
  const selectedMappings = selected ? mappings[selected.id] : undefined;

  const setSearch = (patch: Partial<typeof searchDefaults>, replace = false) =>
    navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace, resetScroll: false });

  const onSelect = (id: string) => {
    setSearch({ issue: id === issueId ? "" : id });
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() =>
        summaryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b bg-card">
        <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6 lg:py-10">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <GraduationCap className="size-4 text-primary" aria-hidden />
            <span>M.Sc. university project · SRH Hamburg</span>
            <span aria-hidden>·</span>
            <span>November 2023 – January 2024</span>
            <span aria-hidden>·</span>
            <span>Rebuilt as an interactive demo in 2026</span>
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl leading-tight font-semibold sm:text-4xl">
            From as-is to final: an order process modelled in BPMN
          </h1>
          <p className="mt-3 max-w-3xl text-base text-muted-foreground">
            A learning project, not a business deployment. Compare the two process models from the
            project side by side and see where each issue from the project workbook sits by
            department.
          </p>

          <ol className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              {
                icon: Workflow,
                title: "Two models",
                text: "The as-is and final BPMN diagrams, rendered from the original model files.",
              },
              {
                icon: ListChecks,
                title: "Twelve workbook issues",
                text: "Search or filter the issues recorded per department during the project.",
              },
              {
                icon: FileCode2,
                title: "Exact lane matching",
                text: "A lane lights up only when its label equals the issue's department.",
              },
            ].map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="flex gap-3 rounded-md border bg-background p-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  <Icon className="size-4" aria-hidden />
                  <span className="sr-only">Step {i + 1}</span>
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="block text-sm text-muted-foreground">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:py-8">
        <aside
          aria-label="Notes on data and interpretation"
          className="mb-6 grid gap-3 rounded-md border border-review/30 bg-review-soft p-4 text-sm md:grid-cols-3"
        >
          <NoteItem title="Lane matches need validation">
            Lane matches are based on department labels only and should be validated. A lane is
            highlighted only when its name is identical to the department label (letter case
            included, extra spaces ignored); anything else is marked “needs review”.
          </NoteItem>
          <NoteItem title="No results asserted">
            The demo compares two models. It does not claim the final model resolved any issue, and
            no business performance result is asserted.
          </NoteItem>
          <NoteItem title="Source data">
            Diagrams are rendered from the two project BPMN files saved in this app. Issue notes
            come from the author's project workbook, with minor grammar cleanup. No course slides or
            paid case-study material is used.
          </NoteItem>
        </aside>

        <div className="grid gap-8 lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)]">
          <div className="lg:sticky lg:top-4 lg:flex lg:h-[calc(100vh-2rem)] lg:flex-col lg:self-start">
            <IssuePanel
              issues={filtered}
              totalCount={ISSUES.length}
              mappings={mappings}
              query={q}
              match={match}
              selectedId={issueId}
              mappingsReady={mappingsReady}
              onQueryChange={(value) => setSearch({ q: value }, true)}
              onMatchChange={(value) => setSearch({ match: value }, true)}
              onSelect={onSelect}
            />
          </div>

          <div className="min-w-0 space-y-6">
            <div ref={summaryRef} className="scroll-mt-4">
              <SelectionSummary issue={selected} mappings={selectedMappings} />
            </div>
            <div className="grid gap-8 xl:grid-cols-2 xl:gap-5">
              {MODEL_SOURCES.map((source, i) => {
                const query = queries[i];
                return (
                  <ModelPanel
                    key={source.key}
                    source={source}
                    model={loaded[source.key]}
                    error={query?.error ?? null}
                    onRetry={() => void query?.refetch()}
                    mapping={selectedMappings?.[source.key]}
                    department={selected?.department}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t bg-card">
        <div className="mx-auto max-w-[1600px] space-y-2 px-4 py-6 text-xs text-muted-foreground sm:px-6">
          <p>
            Model files: As_Is_Process.bpmn and TPC_Final.bpmn (BPMN 2.0 XML, created in Camunda
            Modeler during the project). Diagrams are displayed with the open-source bpmn-js viewer.
          </p>
          <p>
            Educational demo of an M.Sc. project at SRH Hamburg. No business performance result is
            asserted.
          </p>
        </div>
      </footer>
    </div>
  );
}

function NoteItem({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2">
      <Info className="mt-0.5 size-4 shrink-0 text-review" aria-hidden />
      <div className="min-w-0">
        <p className="font-semibold text-foreground">{title}</p>
        <p className="mt-0.5 text-foreground/80">{children}</p>
      </div>
    </div>
  );
}
