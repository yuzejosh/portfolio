"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import Index from "@/components/Index";
import { projects } from "@/lib/site";
import { listenForSteps } from "@/lib/steps";
import { runStage, stage } from "@/lib/stage";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Everything that stays put between pages: the index on the left and the object on the right. */
export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const canvas = useRef<HTMLCanvasElement>(null);
  const project = projects.findIndex((p) => pathname === `/work/${p.id}`);
  const page = pathname === "/" ? "home" : project >= 0 ? "work" : "other";
  const previous = useRef<number | null>(null);
  const keyed = useRef(false);

  // Whether the last thing used was the keyboard.
  useEffect(() => {
    const key = () => { keyed.current = true; };
    const touch = () => { keyed.current = false; };
    addEventListener("keydown", key, true);
    addEventListener("pointerdown", touch, true);
    return () => {
      removeEventListener("keydown", key, true);
      removeEventListener("pointerdown", touch, true);
    };
  }, []);

  useEffect(() => runStage(canvas.current!), []);

  useIsoLayoutEffect(() => {
    if (page === "work") stage.page(project + 1);
    else if (page === "home") {
      // Closing a project returns to its place in the scroll.
      if (previous.current !== null) stage.go(previous.current);
      stage.page(previous.current ?? 0, true);
      // The Close button has gone, so keyboard users carry on from the project's name.
      if (keyed.current && previous.current && document.activeElement === document.body) {
        document.querySelector<HTMLElement>(`.list a[href="/work/${projects[previous.current - 1]!.id}"]`)?.focus({ preventScroll: true });
      }
    } else stage.page(null);
    previous.current = page === "work" ? project + 1 : page === "home" ? null : 0;
  }, [page, project]);

  useEffect(() => (page === "home" ? listenForSteps() : undefined), [page]);

  useEffect(() => {
    if (page === "home") return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") router.push("/", { scroll: false });
    };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [page, router]);

  return (
    <div className="site" data-page={page}>
      <canvas ref={canvas} className="stage" aria-hidden />
      <Index page={page} project={project} />
      <main key={pathname}>{children}</main>
    </div>
  );
}
