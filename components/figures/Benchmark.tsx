"use client";

import { useEffect, useReducer } from "react";
import { useSeen } from "./useSeen";

const columns = ["State", "Founded", "River", "Light rail"];
const rows = [
  ["Melbourne", "VIC", "1835", "Yarra", "Yes"],
  ["Sydney", "NSW", "1788", "Parramatta", "Yes"],
  ["Brisbane", "QLD", "1825", "Brisbane", "No"],
  ["Perth", "WA", "1829", "Swan", "No"],
  ["Adelaide", "SA", "1836", "Torrens", "Yes"],
] as const;

type Cell = { state: "waiting" | "running" | "done" | "failed"; left: number; tries: number };
type Action = { type: "tick" } | { type: "fail"; at: number } | { type: "restart" };

const WORKERS = 3;
/** One cell always fails on its first try, so the recovery is seen without having to cause it. */
const UNLUCKY = 6;
const fresh = (): Cell[] => Array.from({ length: rows.length * columns.length }, () => ({ state: "waiting", left: 0, tries: 0 }));

function reduce(cells: Cell[], action: Action): Cell[] {
  if (action.type === "restart") return fresh();
  if (action.type === "fail") return cells.map((c, i) => (i === action.at ? { ...c, state: "failed", left: 4 } : c));

  const next = cells.map((c, i): Cell => {
    if (c.state !== "running" && c.state !== "failed") return c;
    if (c.left > 1) return { ...c, left: c.left - 1 };
    if (c.state === "failed") return { ...c, state: "waiting", left: 0 };
    return i === UNLUCKY && c.tries === 1 ? { ...c, state: "failed", left: 4 } : { ...c, state: "done", left: 0 };
  });
  let free = WORKERS - next.filter((c) => c.state === "running").length;
  return next.map((c, i) => {
    if (c.state !== "waiting" || free <= 0) return c;
    free--;
    return { state: "running", left: 2 + ((i * 7) % 4), tries: c.tries + 1 };
  });
}

/** A table that fills in one job at a time. */
export default function Benchmark() {
  const [ref, seen] = useSeen<HTMLDivElement>();
  const [cells, send] = useReducer(reduce, null, fresh);
  const done = cells.filter((c) => c.state === "done").length;
  const finished = done === cells.length;

  useEffect(() => {
    if (!seen || finished) return;
    const timer = setInterval(() => send({ type: "tick" }), 240);
    return () => clearInterval(timer);
  }, [seen, finished]);

  return (
    <div ref={ref} className="fig bench">
      <div className="fig-top">
        <p>Compare five cities <span className="mu count">{done} of {cells.length}</span></p>
        <button type="button" className="pb small" disabled={!finished} onClick={() => send({ type: "restart" })}>Run again</button>
      </div>
      <table>
        <thead>
          <tr><th scope="col"><span className="sr">City</span></th>{columns.map((c) => <th scope="col" key={c}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([city, ...values], r) => (
            <tr key={city}>
              <th scope="row">{city}</th>
              {values.map((value, c) => {
                const at = r * columns.length + c;
                const { state, tries } = cells[at]!;
                return (
                  <td key={columns[c]} data-state={state} data-again={(state === "done" && tries > 1) || undefined}>
                    <button type="button" disabled={state !== "done"} aria-label={state === "done" ? `${value}. Fail this cell` : state} onClick={() => send({ type: "fail", at })}>
                      {state === "done" ? <span className="in">{value}</span> : state === "failed" ? <span className="in">Failed</span> : <i className="dot" />}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mu fig-note">Press any answer to make it fail. The rest of the table is left alone.</p>
    </div>
  );
}
