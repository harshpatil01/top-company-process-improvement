import { useMemo, useRef } from "react";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { useQueries } from "@tanstack/react-query";
import { z } from "zod";
import { Operations } from "@/components/demo/operations";
import { Info, Workflow, CodeXml } from "lucide-react";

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

const TITLE = "TOP Company · Business Process Analysis & Improvement";
const DESCRIPTION =
  "Simulate order queues, test staffing changes and compare the original and revised BPMN models from an SRH University team project.";

export const Route = createFileRoute("/")({
  // zod 4 is a Standard Schema, so the router accepts it directly.
  validateSearch: searchSchema,
  search: { middlewares: [stripSearchParams(searchDefaults)] },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "twitter:title", content: "TOP Company" },
      { property: "og:title", content: "TOP Company" },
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
    <div className="ops min-h-screen bg-background text-foreground">
      <a
        href="#compare"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        Skip to the model comparison
      </a>

      <header className="ops-head">
        <nav className="ops-wrap ops-nav" aria-label="Page sections">
          <a className="ops-brand" href="#simulator">
            <span><Workflow size={21} aria-hidden /></span> TOP Company
          </a>
          <div className="ops-links">
            <a href="#simulator">Order flow</a>
            <a href="#changes">Changes</a>
            <a href="#compare">BPMN</a>
            <a href="#issues">Issues</a>
            <a href="#technical">Method</a>
          </div>
          <a className="ops-code" href="https://github.com/harshpatil01/top-company-process-improvement">
            <CodeXml size={17} aria-hidden /> Source code
          </a>
        </nav>
      </header>

      <main className="ops-wrap">
        <section id="simulator" aria-labelledby="sim-title">
          <div className="ops-intro">
            <p className="ops-tag">University Project (SRH University) · Nov 2023 – Jan 2024</p>
            <h1 id="sim-title">Where do orders wait?</h1>
            <p>Run a fictional eight-hour shift. Compare two engineering workflows and test staffing changes across six departments.</p>
          </div>
          <Operations />
          <details className="ops-about">
            <summary>About the case study</summary>
            <p>Our student team mapped and redesigned a manufacturing order process in Camunda Modeler.
              Rebuilt as an interactive demo in 2026 with Lovable and AI assistance. Both simulations use fictional assumptions. The order check draws on the Warehousing and Shipping notes. No business outcomes were measured.</p>
          </details>
        </section>

        <section id="changes" aria-labelledby="changes-heading" className="scroll-mt-4 space-y-6">
          <SectionHeading
            index="01"
            label="At a glance"
            title="Process changes at a glance"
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
            title="Compare the process diagrams"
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
            title="Department issues"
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
            title="How the comparison works"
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
