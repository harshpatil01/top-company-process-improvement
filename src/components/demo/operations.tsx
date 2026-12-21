import { useEffect, useState } from "react";
import { Activity, ArrowRight, Pause, Play, RotateCcw } from "lucide-react";
import { advance, baseStaff, durations, initial, names, SHIFT, startShift, waiting, workers } from "../../lib/live-shift";
import { OrderCheck } from "./order-check";

const modes = ["As-is", "To-be"];
const order = (id: number) => "#" + String(id).padStart(3, "0");
const percent = (n: number, total: number) => total ? Math.round(100 * n / total) + "%" : "—";

export function Operations() {
  const [live, setLive] = useState(true);
  const [shift, setShift] = useState(startShift);
  const [config, setConfig] = useState(initial);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(5);
  const [mode, setMode] = useState(0);
  const [focus, setFocus] = useState(1);
  const finished = shift.minute >= SHIFT;
  const line = shift.lines[mode];
  const queues = waiting(line, config);
  const peak = Math.max(...queues);
  const times = durations(config, mode === 1);

  const capacities = times.map((minutes, i) => workers(config, i) * 60 / minutes);
  const capacity = Math.min(...capacities);
  const constrained = names.filter((_, i) => capacities[i] === capacity);
  const longest = names.filter((_, i) => queues[i] === peak);
  const selected = line.stations[focus];
  const slots = workers(config, focus);
  const difference = shift.lines[1].completed - shift.lines[0].completed;

  useEffect(() => {
    if (!running || finished || !live) return;
    const timer = window.setInterval(() => setShift((s) => advance(s, config, speed)), 1000);
    return () => window.clearInterval(timer);
  }, [running, finished, live, config, speed]);

  function reset() {
    setRunning(false);
    setShift(startShift());
    setConfig(initial);
    setMode(0);
    setFocus(1);
    setSpeed(5);
  }

  return (
    <>
      <div className="sim-switch" role="group" aria-label="Simulation view">
        <button aria-pressed={live} onClick={() => setLive(true)}>Shift simulation</button>
        <button aria-pressed={!live} onClick={() => { setRunning(false); setLive(false); }}>Order check</button>
      </div>
      <div hidden={!live} className="shift-view">
        <div className="shift-clock">
          <div className="shift-time">
            <Activity size={20} aria-hidden />
            <strong>{finished ? "Shift ended" : running ? "Running" : shift.minute ? "Paused" : "Ready"}</strong>
            <span>{Math.floor(shift.minute / 60)}h {String(shift.minute % 60).padStart(2, "0")}m / 8h</span>
          </div>
          <div className="shift-tools">
            <button disabled={finished} className="shift-start" onClick={() => setRunning(!running)}>
              {running && !finished ? <Pause size={15} /> : <Play size={15} />}
              {finished ? "Finished" : running ? "Pause" : shift.minute ? "Resume" : "Start"}
            </button>
            <button disabled={finished} onClick={() => setShift((s) => advance(s, config, 30))}>+30 min</button>
            {shift.minute === 0 && !running && (
              <button onClick={() => setShift((s) => advance(s, config, 60))}>Run first hour</button>
            )}
            <select aria-label="Simulated minutes per second" value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}>
              {[1, 5, 10].map((n) => <option key={n} value={n}>{n}×</option>)}
            </select>
            <button onClick={reset}><RotateCcw size={14} /> Reset</button>
          </div>
          <div className="shift-rail"><span style={{ width: shift.minute / SHIFT * 100 + "%" }} /></div>
        </div>

        <section className="flow-map" aria-label="Order flow">
          <div className="shift-row">
            <h2>Order flow</h2>
            <div role="group" aria-label="Process to inspect">
              {modes.map((label, i) => <button key={label} aria-pressed={mode === i}
                onClick={() => setMode(i)}>{label}</button>)}
            </div>
          </div>
          <p className="shift-note">{shift.arrivals} received · {shift.arrivals - line.completed} in process · {line.completed} shipped</p>
          <ol className="flow-stages" aria-label="Inspect a department">
            {names.map((name, i) => {
              const jobs = line.stations[i].jobs;
              const count = workers(config, i);
              const hot = peak > 0 && queues[i] === peak;
              return (
                <li key={name}>
                  <button aria-pressed={focus === i} data-hot={hot} onClick={() => setFocus(i)}>
                    <span className="flow-id">0{i + 1} <span>{times[i]} min</span></span>
                    <strong>{name}</strong>
                    <span className="flow-slots" aria-hidden="true">
                      {Array.from({ length: count }, (_, n) =>
                        <i key={jobs[n]?.id ?? "free" + n} data-filled={!!jobs[n]} />
                      )}
                    </span>
                    <span>{Math.min(count, jobs.length)}/{count} busy</span>
                    <b key={queues[i]}>{queues[i]} waiting</b>
                  </button>
                  {i < names.length - 1 && <ArrowRight size={16} aria-hidden="true" />}
                </li>
              );
            })}
          </ol>
          <div className="flow-finding" data-warning={peak > 0}>
            <strong>{peak ? "Longest queue" : "Capacity check"}</strong>
            <span>{peak
              ? longest.join(" and ") + " · " + peak + (peak === 1 ? " order waiting" : " orders waiting") + (longest.length > 1 ? " per department." : ".")
              : config.demand > capacity
                ? constrained.join(" and ") + " can handle " + capacity.toFixed(1) + " orders/h at current staffing. Demand is " + config.demand + "/h."
                : "No queue. Estimated line capacity is " + capacity.toFixed(1) + " orders/h at current staffing."}</span>
          </div>
          <div className="flow-inspect">
            <div>
              <h3>{names[focus]}</h3>
              <p>{capacities[focus].toFixed(1)} orders/h capacity · {percent(selected.busy, selected.capacity)} utilised</p>
            </div>
            <div className="shift-jobs" aria-label="Orders in department">
              {selected.jobs.slice(0, Math.max(slots, 5)).map((job, j) => (
                <span key={job.id} data-busy={j < slots}>{order(job.id)}</span>
              ))}
              {selected.jobs.length > 5 && <small>+{selected.jobs.length - 5} waiting</small>}
              {!selected.jobs.length && <small>No orders here</small>}
            </div>
          </div>
        </section>

        <div className="shift-grid">
          <div>
            <section className="shift-summary" aria-label="Scenario comparison">
              <h2>Shift comparison</h2>
              <p>Engineering takes 8 minutes per order as-is and 5 minutes to-be. Both runs share the same orders and staff.</p>
              <strong className="flow-result">{!shift.minute
                ? "Run the first hour to compare shipments."
                : difference === 0 ? "Both processes have shipped the same number of orders."
                  : "The revised process has shipped " + Math.abs(difference) + (difference > 0 ? " more" : " fewer") + (Math.abs(difference) === 1 ? " order." : " orders.")}</strong>
              <div className="shift-results">
                {shift.lines.map((l, i) => (
                  <div key={i}>
                    <h3>{modes[i]}</h3>
                    <dl>
                      <div><dt>Shipped</dt><dd>{l.completed}</dd></div>
                      <div><dt>Mean lead time</dt><dd>{l.completed ? (l.elapsed / l.completed).toFixed(1) + " min" : "—"}</dd></div>
                      <div><dt>Within 60 min</dt><dd>{percent(l.onTime, l.completed)}</dd></div>
                      <div><dt>Labour cost</dt><dd>€{l.cost.toFixed(2)}</dd></div>
                    </dl>
                  </div>
                ))}
              </div>
              <p>Lead time and on-time share cover shipped orders only. Unfinished orders remain visible at shift end.</p>
            </section>
            <p className="shift-note">Latest shipments · {modes[mode]} · {line.last.map(order).join("  ") || "None yet"}</p>
          </div>
          <fieldset className="shift-settings" disabled={finished}>
            <legend className="sr-only">Shared shift conditions</legend>
            <h2>Shift controls</h2>
            <p className="shift-note">Changes affect both processes from the next minute.</p>
            <label className="shift-demand">Orders per hour <strong>{config.demand}</strong>
              <input type="range" min="0" max="30" value={config.demand}
                onChange={(e) => setConfig({ ...config, demand: Number(e.target.value) })} />
            </label>
            <h3>Scheduled staff</h3>
            {names.map((name, i) => {
              const adjust = (delta: number) => setConfig({ ...config,
                staff: config.staff.map((n, j) => j === i ? n + delta : n) });
              return (
                <div className="shift-row" key={name}>{name}
                  <div>
                    <button aria-label={"Remove worker from " + name} disabled={config.staff[i] <= 1}
                      onClick={() => adjust(-1)}>−</button>
                    <strong>{config.staff[i]}</strong>
                    <button aria-label={"Add worker to " + name} disabled={config.staff[i] >= 5}
                      onClick={() => adjust(1)}>+</button>
                  </div>
                </div>
              );
            })}
            <h3>Interventions</h3>
            {(["delay", "absent", "erp"] as const).map((key, i) => (
              <label key={key}><input type="checkbox" checked={config[key]}
                onChange={(e) => setConfig({ ...config, [key]: e.target.checked })} />
                {["Supplier delay · Purchasing +8 min", "Production absence · 1 fewer worker",
                  "ERP automation · Warehouse −3 min"][i]}</label>
            ))}
          </fieldset>
        </div>


        <details className="lab-method">
          <summary>Simulation rules and limitations</summary>
          <p>This fictional six-stage model runs in one-minute steps. At 1×, one second advances one minute.
            Orders arrive evenly, starting after the first demand interval. Select a department to see its orders. Teal IDs occupy worker slots. Capacity is available workers times 60 divided by minutes per order.
            Each available worker handles one order at a time, oldest first. Staff reductions can pause jobs.
            New processing times apply when a task starts. Utilisation divides busy worker-minutes by available
            worker-minutes. The largest waiting queue flags a possible bottleneck, not a proven cause.</p>
          <p>Available labour costs €30 per worker-hour, including idle time. Both runs share staffing costs.
            Supplier delays tie up a buyer. Automation costs, materials and overtime are excluded.
            These assumptions are independent of the BPMN diagrams. Switching to Order check pauses the shift.
            Reset clears both runs and restores staffing of {baseStaff.join(", ")} in department order.</p>
        </details>
      </div>
      <div hidden={live}><OrderCheck /></div>
    </>
  );
}
