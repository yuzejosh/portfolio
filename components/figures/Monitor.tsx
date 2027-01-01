"use client";

import { useEffect, useRef, useState } from "react";
import { useSeen } from "./useSeen";

type Row = { id: number; path: string; status: number; ms: number };

const paths = ["/search", "/files", "/chat", "/session", "/export", "/files/42", "/profile"];
const faults = [
  { path: "/export", title: "TypeError: rows is undefined", where: "export.ts, line 48" },
  { path: "/chat", title: "TimeoutError: no reply in 30s", where: "stream.ts, line 112" },
  { path: "/files", title: "KeyError: owner_id", where: "files.py, line 87" },
];
const steps = ["Caught", "Report written", "Posted to the team"];
const SHOWN = 7;

const ordinary = (id: number): Row => ({ id, path: paths[(id * 3) % paths.length]!, status: 200, ms: 40 + ((id * 37) % 90) });

/** Traffic going past, and what happens when one request goes wrong. */
export default function Monitor() {
  const [ref, seen] = useSeen<HTMLDivElement>();
  const [rows, setRows] = useState<Row[]>(() => Array.from({ length: SHOWN }, (_, i) => ordinary(i)));
  const [report, setReport] = useState<{ n: number; step: number } | null>(null);
  const next = useRef(SHOWN);

  const add = (row: (id: number) => Row) => {
    const id = next.current++;
    setRows((all) => [...all.slice(1 - SHOWN), row(id)]);
  };
  const breakSomething = () => {
    const n = report ? report.n + 1 : 0;
    add((id) => ({ id, path: faults[n % faults.length]!.path, status: 500, ms: 0 }));
    setReport({ n, step: 0 });
  };

  useEffect(() => {
    if (!seen) return;
    const timer = setInterval(() => add(ordinary), 1100);
    return () => clearInterval(timer);
  }, [seen]);

  const busy = !!report && report.step < steps.length;
  useEffect(() => {
    if (!seen || !busy) return;
    const timer = setTimeout(() => setReport((r) => r && { ...r, step: r.step + 1 }), 800);
    return () => clearTimeout(timer);
  }, [seen, busy, report]);

  const fault = report && faults[report.n % faults.length]!;
  return (
    <div ref={ref} className="fig monitor">
      <div className="fig-top">
        <p>Requests</p>
        <button type="button" className="pb small" disabled={busy} onClick={breakSomething}>Break something</button>
      </div>
      <div className="halves">
        <ul className="log" aria-hidden>
          {rows.map((r) => (
            <li key={r.id} data-bad={r.status === 500 || undefined}>
              <i className="dot" /><span>{r.path}</span><span>{r.status}</span><span>{r.ms ? `${r.ms} ms` : ""}</span>
            </li>
          ))}
        </ul>
        <div className="card" aria-live="polite">
          {fault ? (
            <div key={report.n} className="report">
              <p>{fault.title}</p>
              <p className="mu">{fault.where}</p>
              <ol className="steps">
                {steps.map((s, i) => <li key={s} data-on={report.step > i || undefined}><i className="dot" />{s}</li>)}
              </ol>
            </div>
          ) : (
            <p className="mu">Nothing to report.</p>
          )}
        </div>
      </div>
    </div>
  );
}
