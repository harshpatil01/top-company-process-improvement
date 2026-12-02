import { useMemo, useRef } from "react";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { useQueries } from "@tanstack/react-query";
import { z } from "zod";
import { ArrowDown, Info } from "lucide-react";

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
  "SRH Hamburg student team project, rebuilt in 2026: compare the as-is and final BPMN models of a customer-order process, with counts and lane changes read straight from the files.";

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

const DEMONSTRATES = [
  {
    title: "Process mapping",
    text: "An as-is BPMN model of how a customer order moved through sales, operations, logistics and administration, including the customer, supplier and transport partner.",
  },
  {
    title: "Bottleneck identification",
    text: "Twelve workbook notes, one per department, recording where work waited: lead times, inspections, staff absences and ERP handoffs.",
  },
  {
    title: "BPMN-based redesign",
    text: "A final BPMN model of the redesigned process, shown next to the as-is model so the two can be compared directly.",
  },
];

const SKILLS = [
  {
    title: "BPMN 2.0 modelling",
    text: "Pools, lanes, gateways, message flows and collapsed sub-processes, built in Camunda Modeler.",
  },
  {
    title: "From notes to traceable issues",
    text: "Structuring qualitative notes by department so each one can be traced back to the model.",
  },
  {
    title: "Keeping claims to the evidence",
    text: "Notes are linked to lanes only where the department labels agree; everything else is flagged for review.",
  },
];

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
        <div className="mx-auto max-w-[1440px] px-4 pt-10 pb-12 sm:px-6 lg:px-10 lg:pt-14 lg:pb-16">
          <p className="max-w-4xl text-sm leading-relaxed text-muted-foreground">
            <span className="font-medium text-primary">University project (SRH Hamburg)</span>, Nov
            2023 – Jan 2024 · student team project · rebuilt as an interactive demo in 2026 with
            Lovable and AI assistance
          </p>

          <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
            <div className="min-w-0">
              <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight text-ink-strong sm:text-5xl">
                TOP Company Process Analysis &amp; Improvement
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-foreground/85">
                Analysed the as-is customer-order process of a manufacturing case company, identified
                cross-functional bottlenecks and designed an improved to-be process in BPMN with
                Camunda Modeler.
              </p>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-foreground/85">
                <strong className="font-semibold text-ink-strong">Project question:</strong> How can
                TOP Company improve its customer-order process by identifying cross-department
                bottlenecks and redesigning the workflow to improve cycle time, productivity, cost,
                and overall efficiency?
              </p>
              <p className="mt-4 max-w-2xl border-l-2 border-border pl-3 text-sm leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground">Limitations:</span> a learning
                project, not a business deployment. Every number on this page is counted from the
                two BPMN files as drawn; no performance outcome is measured or verified.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href="#changes"
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card focus-visible:outline-hidden"
                >
                  See what changed
                  <ArrowDown className="size-4" aria-hidden />
                </a>
                <a
                  href="#compare"
                  className="inline-flex h-10 items-center rounded-md border border-input bg-card px-5 text-sm font-medium transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card focus-visible:outline-hidden"
                >
                  Open the diagrams
                </a>
              </div>
            </div>

            <section
              aria-labelledby="demonstrates-heading"
              className="min-w-0 lg:border-l lg:pl-10"
            >
              <h2
                id="demonstrates-heading"
                className="font-sans text-sm font-semibold tracking-wide text-muted-foreground uppercase"
              >
                What the project demonstrates
              </h2>
              <ol className="mt-4 space-y-5">
                {DEMONSTRATES.map((item, i) => (
                  <li key={item.title} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3">
                    <span
                      className="font-mono text-sm font-medium text-primary tabular-nums"
                      aria-hidden
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3 className="font-sans text-base font-semibold text-ink-strong">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {item.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <section aria-labelledby="skills-heading" className="mt-12 border-t pt-8">
            <h2
              id="skills-heading"
              className="font-sans text-sm font-semibold tracking-wide text-muted-foreground uppercase"
            >
              Skills practised
            </h2>
            <ul className="mt-4 grid gap-6 sm:grid-cols-3">
              {SKILLS.map((s) => (
                <li key={s.title}>
                  <h3 className="font-sans text-base font-semibold text-ink-strong">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-20 px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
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
              href="https://github.com/harshpatil01"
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
