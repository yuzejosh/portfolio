"use client";

import type { Project } from "@/lib/site";
import { stage } from "@/lib/stage";

/** The object itself can be pressed. The labelled button beside the text does the same thing. */
export function Slot() {
  return <button type="button" className="slot" data-slot tabIndex={-1} aria-hidden onClick={stage.press} />;
}

export function Play({ play }: { play: Project["play"] }) {
  return (
    <div className="play">
      <button type="button" className="pb" onClick={stage.press}>{play.label}</button>
      <p className="mu">{play.note}</p>
    </div>
  );
}
