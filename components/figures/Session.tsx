"use client";

import { useEffect, useRef, useState } from "react";
import { useSeen } from "./useSeen";

const TABS = ["Tab 1", "Tab 2", "Tab 3"];
/** Seconds a token lasts, and seconds a refresh takes. */
const LIFE = 8;
const REFRESH = 1.4;
/** Each tab sends at its own pace. Position runs from 0 (the tab) to 1 (the server). */
const PACE = [0.34, 0.42, 0.29];
const GATE = 0.5;

type Phase = "fresh" | "expired" | "refreshing";

/**
 * Three tabs share one session. A refresh token only works once, so when the access token runs out
 * a single request fetches a new one while the others wait for it.
 */
export default function Session() {
  const [ref, seen] = useSeen<HTMLDivElement>();
  const lanes = useRef<HTMLDivElement>(null);
  const world = useRef({ at: [0.1, 0.36, 0.7], life: LIFE * 0.7, leader: -1, left: 0, asked: false });
  const [phase, setPhase] = useState<Phase>("fresh");
  const [leader, setLeader] = useState(0);
  const [sent, setSent] = useState(0);
  const [refreshed, setRefreshed] = useState(0);

  const expire = () => {
    world.current.asked = true;
    world.current.life = 0;
    setPhase("expired");
  };

  useEffect(() => {
    if (!seen) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const box = lanes.current!;
    const balls = [...box.querySelectorAll<HTMLElement>("[data-ball]")];
    const fill = box.querySelector<HTMLElement>("[data-fill]")!;
    let last = performance.now();
    let shownFill = world.current.life / LIFE;
    let raf = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(now - last, 60) / 1000;
      last = now;
      const w = world.current;
      const width = box.clientWidth;
      const ball = balls[0]!.offsetWidth;
      // Where a ball stops: just short of the token.
      const stop = GATE - (fill.parentElement!.offsetWidth / 2 + ball * 0.5 + 6) / (width - ball);

      // With reduced motion, nothing moves until the button is pressed.
      if (!calm.matches || w.asked) {
        if (w.leader < 0) {
          const before = w.life;
          w.life = Math.max(0, w.life - dt);
          if (before > 0 && w.life === 0) setPhase("expired");
        } else if ((w.left -= dt) <= 0) {
          w.leader = -1;
          w.life = LIFE;
          w.asked = false;
          setPhase("fresh");
          setRefreshed((n) => n + 1);
        }
        w.at.forEach((x, i) => {
          if (w.leader === i) {
            w.at[i] = x + (GATE - x) * (1 - Math.exp(-dt * 9));
            return;
          }
          let next = x + PACE[i]! * dt;
          if (w.life === 0 && x <= stop + 0.001 && next >= stop) {
            next = stop;
            if (w.leader < 0) {
              w.leader = i;
              w.left = REFRESH;
              setLeader(i);
              setPhase("refreshing");
            }
          }
          if (next >= 1) {
            next = 0;
            setSent((n) => n + 1);
          }
          w.at[i] = next;
        });
      }

      shownFill += (w.life / LIFE - shownFill) * (1 - Math.exp(-dt * 10));
      fill.style.transform = `scaleY(${shownFill})`;
      balls.forEach((el, i) => {
        const x = w.at[i]!;
        // Grows out of the tab and shrinks into the server, so a request never just appears.
        const size = Math.min(1, x / 0.05, (1 - x) / 0.05);
        el.style.transform = `translateX(${x * (width - ball)}px) scale(${Math.max(size, 0)})`;
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen]);

  const status = {
    fresh: "The token is good, so every request goes straight through.",
    expired: "The token has run out. The next request to arrive will notice.",
    refreshing: `${TABS[leader]} fetches a new token. The other tabs wait for it.`,
  }[phase];

  return (
    <div ref={ref} className="fig session">
      <div className="fig-top">
        <p>Three tabs, one session</p>
        <button type="button" className="pb small" disabled={phase !== "fresh"} onClick={expire}>Expire the token</button>
      </div>
      <div className="wires" aria-hidden>
        <ul>{TABS.map((t) => <li key={t}>{t}</li>)}</ul>
        <div className="lanes" ref={lanes}>
          {TABS.map((t) => <div className="lane" key={t} />)}
          <div className="token" data-phase={phase} data-renewed={refreshed > 0 || undefined}><i data-fill /></div>
          <span className="label token-name">Token</span>
          {TABS.map((t, i) => <i className="request" key={t} data-ball data-lead={(phase === "refreshing" && leader === i) || undefined} style={{ "--row": i } as React.CSSProperties} />)}
        </div>
        <p>Server</p>
      </div>
      <p className="session-status">{status}</p>
      <dl className="tally">
        <div><dt className="label">Requests</dt><dd>{sent}</dd></div>
        <div><dt className="label">Refreshes</dt><dd>{refreshed}</dd></div>
        <div><dt className="label">Signed out</dt><dd>0</dd></div>
      </dl>
    </div>
  );
}
