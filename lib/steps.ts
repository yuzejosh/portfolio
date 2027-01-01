import { projects } from "@/lib/site";
import { stage } from "@/lib/stage";

/** A pause this long, in ms, means the next movement is a new gesture. */
const QUIET = 110;
/** How far to keep scrolling, in px, for each project after the first. Lower passes them faster. */
const NOTCH = 900;
/** Movement above this, in px per event, counts no further, so a wild flick stays readable. */
const FASTEST = 90;

/**
 * Home always rests on a project. A gesture moves one straight away, and carrying on clicks
 * through more. A trackpad keeps sending movement after the fingers lift: that fading tail is
 * ignored, so where you land depends on what your hand did. Touch screens use scroll snapping.
 */
export function listenForSteps() {
  let startedAt = 0;
  let movedAt = -QUIET;
  let heading = 0;
  let total = 0;
  let quietest = 0;
  /** The recent top speed, slowly forgotten. A tail fades faster than this does. */
  let loudest = 0;
  /** True from the start of a gesture until it has moved the page. */
  let fresh = true;

  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey) return; // Pinch to zoom.
    e.preventDefault();
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
    const size = Math.abs(delta);
    if (size < 1) return;
    const way = Math.sign(delta);

    // A mouse wheel that clicks reports 120 a click, where a trackpad reports three times its distance.
    const turned = Math.abs((e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY ?? 0);
    if (turned && turned % 120 === 0 && Math.abs(turned - size * 3) > 1) {
      stage.step(way);
      return;
    }

    const now = performance.now();
    const rested = now - movedAt;
    loudest = Math.max(loudest * Math.exp(-rested / 1000), size);
    const again = now - startedAt > 300 && size > quietest * 1.8 + 14;
    if (rested > QUIET || way !== heading || again) {
      fresh = true;
      startedAt = now;
      total = 0;
      loudest = size;
    }
    quietest = now - startedAt < 300 ? size : Math.min(quietest, size);
    movedAt = now;
    heading = way;

    if (size < loudest * 0.5) return;
    total += Math.min(size, FASTEST);
    if (total < (fresh ? 4 : NOTCH)) return;
    stage.step(way);
    total = 0;
    fresh = false;
  };

  const key = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const onControl = e.target instanceof Element && e.target.closest("a, button, input");
    const by = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key] ?? (e.key === " " && !onControl ? (e.shiftKey ? -1 : 1) : 0);
    if (by) stage.step(by);
    else if (e.key === "Home") stage.go(0);
    else if (e.key === "End") stage.go(projects.length);
    else return;
    e.preventDefault();
  };

  addEventListener("wheel", wheel, { passive: false });
  addEventListener("keydown", key);
  return () => {
    removeEventListener("wheel", wheel);
    removeEventListener("keydown", key);
  };
}
