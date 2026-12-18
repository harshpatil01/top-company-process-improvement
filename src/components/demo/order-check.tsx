import { useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import { estimate, fields, keys, report, sample, valid, type Scenario } from "../../lib/order-check";

const initial = Object.fromEntries(keys.map((k) => [k, String(sample[k])]));
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const hours = (n: number) => (n > 0 && n < 0.01 ? "<0.01" : number.format(n)) + " h";

export function OrderCheck() {
  const [values, setValues] = useState(initial);
  const scenario = Object.fromEntries(keys.map((k) => [
    k, values[k].trim() === "" ? NaN : Number(values[k]),
  ])) as Scenario;
  const result = keys.every((k) => valid(k, scenario[k])) ? estimate(scenario) : null;

  return (
    <section id="simulator" aria-labelledby="check-title" className="scroll-mt-4">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 id="check-title" className="text-2xl font-semibold text-ink-strong">
          Is checking every order worth the time?
        </h2>
        <button type="button" onClick={() => setValues(initial)}
          className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted">
          <RotateCcw className="size-4" aria-hidden /> Reset sample
        </button>
      </div>
      <div className="grid overflow-hidden rounded-xl border bg-card lg:grid-cols-2">
        <div className="space-y-5 p-5 sm:p-7">
          <p className="text-sm leading-relaxed">
            A missed order in the ERP system can leave Shipping waiting for warehouse details.
            Try a receipt check on every order. The starting values are fictional.
          </p>
          {keys.map((key) => {
            const [label, min, max, unit] = fields[key];
            const invalid = !valid(key, scenario[key]);
            const update = (v: string) => setValues((prev) => ({ ...prev, [key]: v }));
            return (
              <div key={key}>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={"input-" + key} className="text-sm font-medium">
                    {label} {unit && "(" + unit + ")"}
                  </label>
                  <input id={"input-" + key} type="number" min={min} max={max} step="1"
                    value={values[key]} onChange={(e) => update(e.target.value)}
                    aria-invalid={invalid} aria-describedby={invalid ? "error-" + key : undefined}
                    className="w-28 rounded-md border bg-background px-2 py-1.5 text-right tabular-nums" />
                </div>
                {key !== "orders" && (
                  <input type="range" min={min} max={max} value={invalid ? sample[key] : scenario[key]}
                    aria-label={label + " (" + unit + ") slider"}
                    onChange={(e) => update(e.target.value)}
                    className="mt-1 block h-6 w-full accent-primary" />
                )}
                {invalid && <p id={"error-" + key} role="alert" className="text-sm text-destructive">
                  Enter a whole number from {min} to {max}.
                </p>}
              </div>
            );
          })}
        </div>
        <div className="flex flex-col gap-6 bg-primary/5 p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">Monthly staff time · Scenario</p>
          {!result ? <p>Correct the highlighted inputs to compare workloads.</p> : (
            <>
              <div aria-live="polite" aria-atomic="true">
                <p className="font-serif text-3xl font-semibold text-ink-strong tabular-nums sm:text-4xl">
                  {result.net === 0 ? "Break-even" : hours(Math.abs(result.net)) + (result.net > 0 ? " saved" : " added")}
                </p>
                <p className="mt-2 text-sm leading-relaxed">
                  {result.net > 0 ? "Pilot the check and measure how many misses it prevents."
                    : result.net < 0 ? "Checking takes more time than it saves. Try a faster check."
                    : "The time spent checking equals the rework avoided."}
                </p>
              </div>
              {([["Current rework", result.before], ["With the check", result.after]] as const).map(([label, amount]) => (
                <div key={label}>
                  <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
                    <span>{label}</span><strong className="tabular-nums">{hours(amount)}</strong>
                  </div>
                  <div aria-hidden className="h-3 overflow-hidden rounded-sm bg-foreground/10">
                    <div className={label === "Current rework" ? "h-full bg-foreground/55" : "h-full bg-primary"}
                      style={{ width: 100 * amount / (Math.max(result.before, result.after) || 1) + "%" }} />
                  </div>
                </div>
              ))}
              <div className="space-y-2 border-t pt-4 text-sm">
                <p>{hours(result.checks)} checking + {hours(result.residual)} remaining rework</p>
                <p className="font-medium">Break-even time per order · {result.threshold} sec</p>
                <p className="text-muted-foreground">Estimates exclude setup costs and delivery delays. Values round independently.</p>
              </div>
              <a download="order-check-scenario.csv"
                href={"data:text/csv;charset=utf-8," + encodeURIComponent(report(scenario))}
                className="mt-auto inline-flex items-center justify-center gap-2 self-start rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground">
                <Download aria-hidden className="size-4" /> Export scenario CSV
              </a>
            </>
          )}
        </div>
      </div>
      <details className="mt-4 text-sm leading-relaxed">
        <summary className="cursor-pointer font-medium">How the estimate works</summary>
        <p className="mt-2 max-w-3xl">Current rework equals orders × miss rate × minutes per miss.
          The check prevents a share of misses and adds time to every order. Break-even is the rework
          avoided per order. The scenario assumes constant average effort and counts each miss once,
          even when both Warehousing and Shipping are affected. The diagrams supply no timing data.</p>
      </details>
    </section>
  );
}
