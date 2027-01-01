"use client";

import Link from "next/link";
import { projects, site } from "@/lib/site";
import { stage, useShown } from "@/lib/stage";

function Lines({ lines }: { lines: readonly string[] }) {
  return lines.map((line, i) => (
    <span className="line" key={line}><span style={{ "--i": i } as React.CSSProperties}>{line} </span></span>
  ));
}

/** One screen. Scrolling turns the object into each project in turn, and the caption follows. */
export default function Home() {
  const shown = useShown();
  const project = projects[shown - 1];

  return (
    <div className="track">
      {[null, ...projects].map((p) => <i className="stop" data-stop key={p?.id ?? "start"} />)}
      <div className="view">
        {project ? (
          <Link className="slot" data-slot href={`/work/${project.id}`} tabIndex={-1} aria-hidden />
        ) : (
          <button type="button" className="slot" data-slot tabIndex={-1} aria-hidden onClick={stage.press} />
        )}
        <div className="captions">
          <div className="caption" data-on={!project || undefined}>
            <p className="mu">{site.now}</p>
            <h1 className="big"><Lines lines={site.statement} /></h1>
            <p className="mu hint">Scroll to see what I have built</p>
          </div>
          {projects.map((p) => (
            <div className="caption" key={p.id} data-on={p === project || undefined}>
              <p className="mu">{p.name}</p>
              <h2 className="big"><Lines lines={p.line} /></h2>
              <Link className="pb" href={`/work/${p.id}`} aria-label={`Open ${p.name}`}>Open</Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
