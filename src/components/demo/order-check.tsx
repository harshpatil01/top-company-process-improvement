import { useState } from "react";
import { Download, RotateCcw, SlidersHorizontal, Clock3 } from "lucide-react";
import { estimate, fields, keys, report, sample, valid, type Scenario } from "../../lib/order-check";

const inputs = (s: Scenario) => Object.fromEntries(keys.map((k) => [k, String(s[k])]));
const initial = inputs(sample);
const examples = [
  { title: "Quick check", seconds: 30 },
  { title: "Break-even", seconds: 54 },
  { title: "Long check", seconds: 60 },
];
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const hours = (n: number) => (n > 0 && n < 0.01 ? "<0.01" : number.format(n)) + " h";

export function OrderCheck() {
  const [values, setValues] = useState(initial);
  const scenario = Object.fromEntries(keys.map((k) => [
    k, values[k].trim() === "" ? NaN : Number(values[k]),
  ])) as Scenario;
  const result = keys.every((k) => valid(k, scenario[k])) ? estimate(scenario) : null;

  const scale = result ? Math.max(result.before, result.after) || 1 : 1;
  const width = (value: number) => ({ width: (100 * value) / scale + "%" });

  return (
    <div className="lab">
      <div className="lab-controls">
        <div className="lab-row">
          <h2><SlidersHorizontal size={18} aria-hidden /> Assumptions</h2>
          <button type="button" className="lab-reset" onClick={() => setValues(initial)}>
            <RotateCcw size={15} aria-hidden /> Reset sample
          </button>
        </div>
        <p className="lab-caption">Load a fictional example or enter your own values.</p>
        <div className="lab-presets" role="group" aria-label="Load example assumptions">
          {examples.map(({ title, seconds }) => {
            const preset = { ...sample, seconds };
            return (
              <button type="button" key={title}
                aria-pressed={keys.every((k) => scenario[k] === preset[k])}
                onClick={() => setValues(inputs(preset))}>
                {title}
              </button>
            );
          })}
        </div>
        {keys.map((key) => {
          const [label, min, max, unit] = fields[key];
          const invalid = !valid(key, scenario[key]);
          const update = (value: string) => setValues((prev) => ({ ...prev, [key]: value }));
          return (
            <div className="lab-field" key={key}>
              <div className="lab-row">
                <label htmlFor={"input-" + key}>{label}</label>
                <div className="lab-number">
                  <input id={"input-" + key} aria-label={label + (unit ? " (" + unit + ")" : "")}
                    type="number" min={min} max={max} step="1" value={values[key]}
                    onChange={(e) => update(e.target.value)} aria-invalid={invalid}
                    aria-describedby={invalid ? "error-" + key : undefined} />
                  {unit && <span>{unit}</span>}
                </div>
              </div>
              {key !== "orders" && (
                <input type="range" min={min} max={max} value={invalid ? sample[key] : scenario[key]}
                  aria-label={label + " (" + unit + ") slider"}
                  onChange={(e) => update(e.target.value)} />
              )}
              {invalid && <p id={"error-" + key} role="alert">Enter a whole number from {min} to {max}.</p>}
            </div>
          );
        })}
      </div>
      <section className="lab-output" aria-labelledby="outcome-title">
        <h2 id="outcome-title"><Clock3 size={18} aria-hidden /> Monthly staff time</h2>
        {!result ? <p role="status">Correct the highlighted inputs to compare workloads.</p> : (
          <>
            <div className="lab-reading" aria-live="polite" aria-atomic="true">
              <p className={result.net < 0 ? "lab-loss" : ""}>
                {result.net === 0 ? "Break-even" : hours(Math.abs(result.net)) + (result.net > 0 ? " saved" : " added")}
              </p>
              <p>{result.net > 0 ? "A pilot could test whether the check prevents enough missed orders."
                : result.net < 0 ? "The check takes longer than the rework it prevents."
                : "Checking takes exactly as long as the rework it prevents."}</p>
            </div>
            <div className="lab-chart">
              <div className="lab-row">Current rework <strong>{hours(result.before)}</strong></div>
              <div className="lab-track" aria-hidden><span style={width(result.before)} /></div>
              <div className="lab-row">With order checks <strong>{hours(result.after)}</strong></div>
              <div className="lab-track" aria-hidden>
                <span style={width(result.residual)} /><span style={width(result.checks)} />
              </div>
              <div className="lab-key">
                <span>Rework {hours(result.residual)}</span><span>Checks {hours(result.checks)}</span>
              </div>
            </div>
            <div className="lab-row lab-limit">Break-even per order <strong>{result.threshold} sec</strong></div>
            <a className="lab-export" download="order-check-scenario.csv"
              href={"data:text/csv;charset=utf-8," + encodeURIComponent(report(scenario))}>
              <Download size={17} aria-hidden /> Export scenario CSV
            </a>
          </>
        )}
      </section>
      <details className="lab-method">
        <summary>How the estimate works</summary>
        <p>A missed ERP order can leave Shipping waiting for warehouse details. Current rework equals
          monthly orders × miss rate × minutes per miss. The check adds time to every order and prevents
          a share of misses. Break-even is the average rework avoided per order. Each miss counts once.
          This estimates staff effort only. Setup costs and delivery delays are excluded. Values round independently.</p>
      </details>
    </div>
  );
}
