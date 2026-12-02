import { Download } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { ModelSource } from "@/lib/models";
import { cn } from "@/lib/utils";
import type { IssueMappings, LoadedModel } from "./types";

type Props = {
  models: { source: ModelSource; model: LoadedModel | undefined }[];
  selectedMappings: IssueMappings | undefined;
};

export function TechnicalDetails({ models, selectedMappings }: Props) {
  return (
    <Accordion type="multiple" className="rounded-md border bg-card px-4 sm:px-5">
      <AccordionItem value="matching">
        <AccordionTrigger className="text-base">How lane matching works</AccordionTrigger>
        <AccordionContent className="max-w-3xl space-y-2 text-sm leading-relaxed">
          <p>
            Each issue carries the department label recorded in the workbook. A lane is highlighted
            only when its name in the BPMN file equals that label, ignoring letter case and extra
            spaces. If a case-only variant and an identically spelled lane both exist, only the
            identical one is highlighted. Lane names are read from the saved model files at load
            time.
          </p>
          <p>
            Typo normalised: the final model spells its Engineering lane “Ebngineering”. The file is
            left unchanged; matching reads that lane as “Engineering”.
          </p>
          <p>
            Anything else is marked “needs review”. Lanes with related wording (a small spelling
            difference, a shared word, or the long form of an abbreviation such as HR) are listed as
            prompts for review and are never highlighted.
          </p>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="comparison">
        <AccordionTrigger className="text-base">How the comparison is computed</AccordionTrigger>
        <AccordionContent className="max-w-3xl space-y-2 text-sm leading-relaxed">
          <p>
            Both BPMN files are parsed in the browser. Tasks include every task type (plain, user,
            send, receive, service, manual, script and business-rule). Events include start, end,
            intermediate and boundary events. Lanes include nested lanes. A sequence flow crosses
            lanes when its source and target sit in different innermost lanes; flows inside
            sub-processes or pools without lanes are not counted as crossings. Message flows always
            run between pools.
          </p>
          <p>
            Lane change per issue: the department's lane is paired across the two models only when
            both files contain exactly one lane matching that label under the rule above. Tasks in
            the paired lanes are compared by exact name: “added” and “removed” names appear in only
            one model, “moved” names appear in both models but in different lanes. A renamed task
            therefore shows as removed and added. Without a matching lane in both models the issue
            is marked “not mapped”.
          </p>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="files">
        <AccordionTrigger className="text-base">Model files and element counts</AccordionTrigger>
        <AccordionContent>
          <div className="grid gap-6 md:grid-cols-2">
            {models.map(({ source, model }) => {
              const facts = model?.parsed.facts;
              return (
                <div key={source.key} className="min-w-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-sans text-sm font-semibold">{source.title}</h3>
                    <a
                      href={source.path}
                      download={source.originalFileName}
                      className="inline-flex items-center gap-1 font-mono text-xs text-primary underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
                    >
                      <Download className="size-3.5" aria-hidden />
                      {source.originalFileName}
                    </a>
                  </div>
                  {!facts ? (
                    <p className="mt-2 text-sm text-muted-foreground">Reading file…</p>
                  ) : (
                    <>
                      <dl className="mt-2 grid grid-cols-2 gap-x-4 text-xs sm:grid-cols-3">
                        {[
                          ["Pools", facts.participants.length],
                          ["Lanes", facts.laneCount],
                          ["Tasks", facts.taskCount],
                          ["Gateways", facts.gatewayCount],
                          ["Events", facts.eventCount],
                          ["Message flows", facts.messageFlowCount],
                        ].map(([k, v]) => (
                          <div
                            key={k}
                            className="flex justify-between gap-2 border-b border-dashed py-1.5"
                          >
                            <dt className="text-muted-foreground">{k}</dt>
                            <dd className="font-mono tabular-nums">{v}</dd>
                          </div>
                        ))}
                      </dl>
                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                        Pools: {facts.participants.join(", ")}.
                        {facts.exporter &&
                          ` Exported with ${facts.exporter}${facts.exporterVersion ? ` ${facts.exporterVersion}` : ""}.`}
                      </p>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="lanes">
        <AccordionTrigger className="text-base">Lane structure</AccordionTrigger>
        <AccordionContent>
          <div className="grid gap-6 md:grid-cols-2">
            {models.map(({ source, model }) => {
              const highlightIds = selectedMappings?.[source.key]?.matches.map((l) => l.id) ?? [];
              return (
                <div key={source.key} className="min-w-0">
                  <h3 className="font-sans text-sm font-semibold">{source.title}</h3>
                  {!model ? (
                    <p className="mt-2 text-sm text-muted-foreground">Reading file…</p>
                  ) : (
                    <ul className="mt-2 space-y-0.5 text-xs">
                      {model.parsed.lanes.map((lane) => {
                        const on = highlightIds.includes(lane.id);
                        return (
                          <li
                            key={lane.id}
                            style={{ paddingLeft: `${lane.depth + 0.25}rem` }}
                            className={cn(
                              "flex items-baseline justify-between gap-2 rounded-sm py-0.5 pr-1",
                              on && "bg-lane-highlight font-semibold",
                            )}
                          >
                            <span className="min-w-0 truncate">
                              {lane.name || "(unnamed lane)"}
                              {on && <span className="sr-only"> (highlighted)</span>}
                            </span>
                            <span className="shrink-0 font-mono text-muted-foreground">
                              {lane.id}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="sources" className="border-b-0">
        <AccordionTrigger className="text-base">Sources and viewer</AccordionTrigger>
        <AccordionContent className="max-w-3xl space-y-2 text-sm leading-relaxed">
          <p>
            Evidence: SRH presentation, project workbook and two BPMN model files. TOP Company is
            the case name used in the SRH presentation; the available files do not clarify whether
            it is a real company or a pseudonym.
          </p>
          <p>
            Diagrams are rendered directly from the two BPMN 2.0 XML files created in Camunda
            Modeler during the project (As_Is_Process.bpmn and TPC_Final.bpmn), using the
            open-source bpmn-js viewer. All 12 issue notes come from the project workbook, with
            minor grammar cleanup and BOM expanded as Bill of Materials. The SRH presentation
            informs the case label and source caveats; no slides, third-party PDFs or paid case
            files are added or published here.
          </p>
          <p>
            The SRH presentation states a 75% turnaround-time reduction; the available materials do
            not substantiate it, so it is not used anywhere in this demo.
          </p>
          <p>
            Viewer controls: drag to pan, Ctrl/⌘ + scroll or trackpad pinch to zoom. With a diagram
            focused, arrow keys pan, + and − zoom and 0 fits the view. On touch screens, open full
            screen to pan and pinch. Collapsed sub-processes in the final model can be opened from
            the diagram.
          </p>
          <p>
            Fill colours inside the final model come from the original file. The demo's own
            highlight is the amber lane fill with a darker outline, applied only to exact matches.
          </p>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
