import type { ParsedModel } from "@/lib/bpmn-model";
import { formatDiff, keyChanges, modelMetrics } from "@/lib/model-comparison";

type Props = {
  asIs: ParsedModel | undefined;
  final: ParsedModel | undefined;
  departments: string[];
  error: boolean;
};

export function ModelAtAGlance({ asIs, final, departments, error }: Props) {
  if (!asIs || !final) {
    return (
      <div className="rounded-md border border-dashed bg-card px-4 py-8 text-center text-sm text-muted-foreground">
        {error
          ? "A model file could not be read, so the comparison is unavailable. Try the retry button on the diagrams below."
          : "Reading both model files…"}
      </div>
    );
  }
  const metrics = modelMetrics(asIs, final);
  const changes = keyChanges(asIs, final, departments);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
      <div className="min-w-0">
        <h3 className="font-sans text-sm font-semibold tracking-wide text-muted-foreground uppercase">
          Model comparison at a glance
        </h3>
        <div className="mt-3 overflow-hidden rounded-md border bg-card">
          <table className="w-full text-sm">
            <caption className="sr-only">
              Element counts in the as-is and final BPMN models, with the difference
            </caption>
            <thead>
              <tr className="border-b bg-muted/50 text-left text-xs text-muted-foreground">
                <th scope="col" className="px-3 py-2 font-medium sm:px-4">
                  Counted in the file
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium whitespace-nowrap">
                  As-is
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium whitespace-nowrap">
                  Final
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium sm:px-4">
                  Diff.
                </th>
              </tr>
            </thead>
            <tbody>
              {metrics.map((m) => (
                <tr key={m.key} className="border-b last:border-b-0">
                  <th scope="row" className="px-3 py-2 text-left font-normal sm:px-4">
                    {m.label}
                  </th>
                  <td className="px-2 py-2 text-right font-mono tabular-nums">{m.asIs}</td>
                  <td className="px-2 py-2 text-right font-mono tabular-nums">{m.final}</td>
                  <td className="px-3 py-2 text-right font-mono font-medium text-ink-strong tabular-nums sm:px-4">
                    {formatDiff(m.final - m.asIs)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Read from the BPMN XML when the page loads. A lane crossing is a sequence flow whose start
          and end sit in different innermost lanes.
        </p>
      </div>

      <div className="min-w-0">
        <h3 className="font-sans text-sm font-semibold tracking-wide text-muted-foreground uppercase">
          Key changes
        </h3>
        <ul className="mt-3 divide-y rounded-md border bg-card">
          {changes.map((c) => (
            <li
              key={c.id}
              className="grid gap-1 px-4 py-3 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-4"
            >
              <span className="text-sm font-semibold text-ink-strong">{c.title}</span>
              <span className="text-sm leading-relaxed text-foreground/85">{c.detail}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
