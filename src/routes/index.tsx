import { useMemo, useRef } from "react";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { useQueries } from "@tanstack/react-query";
import { z } from "zod";
import { OrderCheck } from "@/components/demo/order-check";
import { Info } from "lucide-react";

import { DepartmentPicker } from "@/components/demo/department-picker";
import { IssueNotes } from "@/components/demo/issue-notes";
import { ModelAtAGlance } from "@/components/demo/model-at-a-glance";
import { ModelPanel } from "@/components/demo/model-panel";
import { SectionHeading } from "@/components/demo/section-heading";
import { SelectionSummary } from "@/components/demo/selection-summary";
import { TechnicalDetails } from "@/components/demo/technical-details";
import type { IssueMappings, LoadedModel, MatchFilter } from "@/components/demo/types";
import { mapLabelToLanes } from "@/lib/bpmn-model";
import { ISSUES } from "@/lib/issues";
import { laneChangeForDepartment, type LaneChange } from "@/lib/model-comparison";
import { MODEL_SOURCES, modelQueryOptions } from "@/lib/models";

const searchDefaults = { q: "", match: "all", issue: "" };

const searchSchema = z.object({
  q: z.string().default("").catch(""),
  match: z.string().default("all").catch("all"),
  issue: z.string().default("").catch(""),
});

const TITLE = "TOP Company Process Analysis & Improvement";
const DESCRIPTION =
  "Estimate whether a warehouse order check saves staff time and compare the original and revised BPMN models from an SRH Hamburg team project.";

export const Route = createFileRoute("/")({
  // zod 4 is a Standard Schema, so the router accepts it directly.
  validateSearch: searchSchema,
  search: { middlewares: [stripSearchParams(searchDefaults)] },
  head: () => ({
    meta: [
      { title: `${TITLE} — interactive demo` },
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
  const compareRef = useRef<HTMLElement>(null);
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

  const laneChanges = useMemo(() => {
    const out: Record<string, LaneChange> = {};
    if (!asIsData || !finalData) return out;
    for (const issue of ISSUES) {
      out[issue.id] = laneChangeForDepartment(issue.department, asIsData.parsed, finalData.parsed);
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

  // Picking from the issue notes below jumps back up to the comparison so the result is visible.
  const selectFromNotes = (id: string) => {
    const next = id === issueId ? "" : id;
    setSearch({ issue: next });
    if (!next) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() =>
      compareRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }),
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#compare"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        Skip to the model comparison
      </a>

      <div className="border-b bg-card/70">
        <nav
          aria-label="Page sections"
          className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10"
        >
          <span className="font-serif text-base font-semibold text-ink-strong">
            TOP Company Process Analysis &amp; Improvement
          </span>
          <ul className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            {[
              ["#simulator", "Simulator"],
              ["#changes", "At a glance"],
              ["#compare", "Diagrams"],
              ["#issues", "Issue notes"],
              ["#technical", "Technical details"],
            ].map(([href, label]) => (
              <li key={href}>
                <a
                  href={href}
                  className="rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <header className="border-b bg-card">
        <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
          <p className="text-sm font-medium text-primary">University Project (SRH Hamburg) · Nov 2023 – Jan 2024</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-ink-strong sm:text-5xl">
            Order process simulator
          </h1>
          <p className="mt-3 max-w-3xl leading-relaxed">
            Test a warehouse handoff, then <a className="text-primary underline" href="#compare">compare the process diagrams</a> or{" "}
            <a className="text-primary underline" href="#issues">explore 12 departmental issues</a>.
          </p>
          <details className="mt-3 max-w-3xl text-sm text-muted-foreground">
            <summary className="cursor-pointer">About the project</summary>
            <p className="mt-2">Our student team mapped and redesigned a manufacturing order process
              in Camunda Modeler. Rebuilt as an interactive demo in 2026 with Lovable and AI assistance.
              The calculator is a separate hypothetical exercise. No business outcomes were measured.</p>
          </details>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-16 px-4 py-8 sm:px-6 lg:px-10">
        <OrderCheck />

        <section id="changes" aria-labelledby="changes-heading" className="scroll-mt-4 space-y-6">
          <SectionHeading
            index="01"
            label="At a glance"
            title="What differs between the as-is and final models"
            id="changes-heading"
          >
            Counts and differences generated from the two BPMN files.
          </SectionHeading>
          <ModelAtAGlance
            asIs={asIsData?.parsed}
            final={finalData?.parsed}
            departments={ISSUES.map((i) => i.department)}
            error={queries.some((q) => q.isError)}
          />
        </section>

        <section
          id="compare"
          ref={compareRef}
          aria-labelledby="compare-heading"
          className="scroll-mt-4 space-y-6"
        >
          <SectionHeading
            index="02"
            label="Interactive comparison"
            title="The as-is and final models, side by side"
            id="compare-heading"
          >
            Pick a department to see where its lane sits in each model.
          </SectionHeading>

          <DepartmentPicker
            issues={ISSUES}
            selectedId={issueId}
            onSelect={(id) => setSearch({ issue: id })}
          />

          <p className="flex max-w-3xl gap-2 text-sm text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <span>
              Lanes are highlighted only when their name matches the department label (case, spacing
              and one known typo normalised); matches should still be validated, and anything else
              is marked “needs review”.
            </span>
          </p>

          <SelectionSummary
            issue={selected}
            mappings={selectedMappings}
            laneChange={selected ? laneChanges[selected.id] : undefined}
          />

          <div className="grid gap-10 xl:grid-cols-2 xl:gap-6">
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
        </section>

        <section id="issues" aria-labelledby="issues-heading" className="scroll-mt-4 space-y-6">
          <SectionHeading
            index="03"
            label="Supporting notes"
            title="Issues recorded in the project workbook"
            id="issues-heading"
          >
            One note per department, used as written with minor grammar cleanup. Select a note to
            show it in the comparison above.
          </SectionHeading>
          <IssueNotes
            issues={filtered}
            totalCount={ISSUES.length}
            mappings={mappings}
            laneChanges={laneChanges}
            query={q}
            match={match}
            selectedId={issueId}
            mappingsReady={mappingsReady}
            onQueryChange={(value) => setSearch({ q: value }, true)}
            onMatchChange={(value) => setSearch({ match: value }, true)}
            onSelect={selectFromNotes}
          />
        </section>

        <section
          id="technical"
          aria-labelledby="technical-heading"
          className="scroll-mt-4 space-y-6"
        >
          <SectionHeading
            index="04"
            label="For technical reviewers"
            title="Matching rule, model files and lane structure"
            id="technical-heading"
          />
          <TechnicalDetails
            models={MODEL_SOURCES.map((source) => ({ source, model: loaded[source.key] }))}
            selectedMappings={selectedMappings}
          />
        </section>
      </main>

      <footer className="border-t bg-card">
        <div className="mx-auto max-w-[1440px] px-4 py-6 text-sm text-muted-foreground sm:px-6 lg:px-10">
          <p>
            Built by <span className="font-medium text-foreground">Harsh Patil</span> ·{" "}
            <a
              href="https://linkedin.com/in/harshpatil05"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-sm text-primary underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
            >
              LinkedIn
            </a>{" "}
            ·{" "}
            <a
              href="https://github.com/harshpatil01/top-company-process-improvement"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-sm text-primary underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
            >
              GitHub
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
