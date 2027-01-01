import { useSyncExternalStore } from "react";
import { at, BALLS, ease, HOLLOWS, PUNCH, scenes, SPOKES, type Moment } from "@/lib/scenes";
import { fragment, vertex } from "@/lib/shader";

/** How quickly the object moves from one project to the next. Lower is slower and calmer. */
const PACE = 13;
/** How quickly the balls settle into a new arrangement. Lower is slower. */
const SETTLE = 7.5;
/** The same, just after a press, so whatever was happening gets out of the way. */
const HURRY = 22;

const listeners = new Set<() => void>();
const state = {
  /** 0 is the opening, 1 to 5 are the projects. */
  scene: 0,
  follow: true,
  preview: null as number | null,
  /** Which scene the page is showing, for the index and the captions. */
  shown: 0,
  previewedAt: 0,
  presses: 0,
  pressedAt: -100,
};

/** Where each scene sits in the page's scroll. Measured, because phone toolbars change the window height. */
const stops = () => [...document.querySelectorAll<HTMLElement>("[data-stop]")].map((el) => el.offsetTop);

/** What the rest of the site can ask of the object. */
export const stage = {
  /** Home follows the scroll; a project page holds one scene; null puts the object away. */
  page(scene: number | null, follow = false) {
    state.follow = follow;
    state.preview = null;
    if (scene !== null) state.scene = scene;
    state.presses = 0;
    state.pressedAt = -100;
    jump = true;
    if (scene !== null) show(scene);
  },
  /** Shows a scene while a name is pointed at. */
  preview(scene: number | null) {
    if (!state.follow || state.preview === scene) return;
    state.preview = scene;
    state.previewedAt = scrollY;
    jump = true;
  },
  /** Moves the page to a scene. The object follows at its own pace. */
  go(scene: number) {
    const all = stops();
    const to = Math.max(0, Math.min(all.length - 1, scene));
    if (state.preview !== null) {
      // Carry on from what is on screen, not from where the page was before the preview.
      progress = state.preview;
      pace = 0;
      state.preview = null;
    }
    scrollTo({ top: all[to] ?? 0, behavior: "instant" });
  },
  step(by: number) {
    stage.go((state.preview ?? Math.round(aimed())) + by);
  },
  press() {
    state.presses++;
    state.pressedAt = clock;
    jump = true;
  },
};

let jump = false;
let clock = 0;
/** Where the object is between scenes, and how fast it is moving. Below 0 means not started. */
let progress = -1;
let pace = 0;

/** The scene the page is scrolled to, with fractions in between. */
function aimed() {
  const all = stops();
  const size = all[1] ?? 1;
  return Math.max(0, Math.min(scenes.length - 1, scrollY / size));
}

function show(scene: number) {
  if (state.shown === scene) return;
  state.shown = scene;
  listeners.forEach((fn) => fn());
}
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const useShown = () => useSyncExternalStore(subscribe, () => state.shown, () => 0);

type Draw = (now: Float32Array, light: readonly [number, number], ratio: number) => void;

function lit(canvas: HTMLCanvasElement): Draw | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "a");
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (name: string) => gl.getUniformLocation(program, name);
  const [centre, half, light, unit, base, corner, join, box, door, paper, spokes, balls, sockets, fills] = ["uCentre", "uHalf", "uLight", "uUnit", "uBase", "uCorner", "uJoin", "uBox", "uDoor", "uPaper", "uSpokes", "uBalls", "uSockets", "uFills"].map(u) as WebGLUniformLocation[];

  return (now, lamp, ratio) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.SCISSOR_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const size = now[at.unit]! * ratio;
    if (size < 2) return;
    const x = now[at.x]! * ratio;
    const y = canvas.height - now[at.y]! * ratio;
    // Only the surface and its shadow need working out, not the whole window.
    const w = (now[at.halfW]! + 0.45) * size;
    const h = (now[at.halfH]! + 0.45) * size;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(x - w, y - h, w * 2, h * 2);
    gl.uniform2f(centre!, x, y);
    gl.uniform2f(half!, now[at.halfW]!, now[at.halfH]!);
    gl.uniform2f(light!, lamp[0], lamp[1]);
    gl.uniform1f(unit!, size);
    gl.uniform1f(base!, now[at.base]!);
    gl.uniform1fv(balls!, now.subarray(at.ball, at.socket));
    gl.uniform1f(corner!, now[at.corner]!);
    gl.uniform1f(join!, now[at.join]!);
    gl.uniform4fv(box!, now.subarray(at.box, at.door));
    gl.uniform4fv(door!, now.subarray(at.door, at.paper));
    gl.uniform1f(paper!, now[at.paper]!);
    gl.uniform1f(spokes!, now[at.spokes]!);
    gl.uniform4fv(sockets!, now.subarray(at.socket, at.fill));
    gl.uniform1fv(fills!, now.subarray(at.fill, at.x));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/** The same arrangement in flat shapes, for browsers without WebGL. */
function flat(canvas: HTMLCanvasElement): Draw | null {
  const c = canvas.getContext("2d");
  if (!c) return null;
  const grey = (v: number) => `rgb(${[v, v, v].map((n) => Math.round(n * 255)).join()})`;
  return (now, _, ratio) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    const size = now[at.unit]! * ratio;
    if (size < 2) return;
    c.setTransform(size, 0, 0, -size, now[at.x]! * ratio, now[at.y]! * ratio);
    const [w, h, base] = [now[at.halfW]!, now[at.halfH]!, now[at.base]!];
    const disc = (x: number, y: number, r: number, fill: string) => {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(x, y, Math.max(r, 0), 0, 7);
      c.fill();
    };
    c.fillStyle = grey(base);
    c.beginPath();
    c.roundRect(-w, -h, w * 2, h * 2, now[at.corner]!);
    c.fill();
    const obj = base < 0.5 ? 0.94 : 0.06;
    const [dx, dy, dr, turn] = now.subarray(at.door) as unknown as [number, number, number, number];
    if (dr > 0.02) {
      disc(dx, dy, dr + 0.022, grey(base * 0.15));
      if (turn > 0.02) {
        const grow = 1 + now[at.paper]! * 0.42;
        c.fillStyle = grey(0.95);
        c.fillRect(dx + 0.17 - 0.22 * grow, dy - 0.29 * grow, 0.44 * grow, 0.58 * grow);
        c.fillStyle = grey(0.65);
        for (let i = 0; i < 5; i++) c.fillRect(dx + 0.17 - 0.155 * grow, dy + (0.15 - i * 0.075) * grow, 0.3 * grow, 0.025 * grow);
      }
      c.fillStyle = grey(base * 0.94);
      c.beginPath();
      c.ellipse(dx - dr + dr * Math.cos(turn), dy, Math.max(0, dr * Math.cos(turn)), dr, 0, 0, 7);
      c.fill();
    }
    c.strokeStyle = grey(obj);
    c.lineWidth = 0.048;
    c.globalAlpha = Math.max(0, Math.min(1, now[at.spokes]!));
    c.beginPath();
    for (let i = 1; i <= SPOKES; i++) {
      c.moveTo(now[at.ball]!, now[at.ball + 1]!);
      c.lineTo(now[at.ball + i * 5]!, now[at.ball + i * 5 + 1]!);
    }
    c.stroke();
    c.globalAlpha = 1;
    for (let i = 0; i < HOLLOWS; i++) {
      const [sx, sy, r, long] = now.subarray(at.socket + i * 4) as unknown as [number, number, number, number];
      if (r <= 0) continue;
      c.fillStyle = grey(base * 0.88 + (obj - base * 0.88) * now[at.fill + i]!);
      c.beginPath();
      c.roundRect(sx - long - r, sy - r, (long + r) * 2, r * 2, r);
      c.fill();
    }
    c.strokeStyle = grey(obj);
    c.lineWidth = 0.028;
    c.globalAlpha = Math.max(0, Math.min(1, now[at.join]!));
    c.beginPath();
    for (let i = at.ball; i < at.socket; i += 5) c.lineTo(now[i]!, now[i + 1]!);
    c.stroke();
    c.globalAlpha = Math.max(0, Math.min(1, now[at.box + 3]!));
    const side = now[at.box + 2]!;
    c.strokeRect(now[at.box]! - side, now[at.box + 1]! - side, side * 2, side * 2);
    c.globalAlpha = 1;
    for (let i = at.ball; i < at.socket; i += 5) disc(now[i]!, now[i + 1]!, now[i + 2]!, grey(obj + (1 - 2 * obj) * now[i + 4]!));
  };
}

/** Runs the object on this canvas until the returned function is called. */
export function runStage(canvas: HTMLCanvasElement) {
  const draw = lit(canvas) ?? flat(canvas);
  if (!draw) return () => {};

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const target = new Float32Array(at.size);
  const other = new Float32Array(at.size);
  const now = new Float32Array(at.size);
  const before = new Float32Array(at.size);
  // After a jump, what is on screen differs from the target by `gap`, which then springs to nothing.
  const gap = new Float32Array(at.size);
  const speed = new Float32Array(at.size);

  const light: [number, number] = [-0.45, 0.62];
  const glove = { x: 0, y: 0 };
  const frame = { x: 0, y: 0 };
  let pointer: { x: number; y: number } | null = null;
  let stopSize = 0;
  let theme = document.documentElement.dataset.theme === "dark" ? 1 : 0;
  let last = performance.now();
  let first = true;
  let raf = 0;
  let box = "";

  const move = (e: PointerEvent) => { pointer = { x: e.clientX, y: e.clientY }; };
  const leave = (e: PointerEvent) => { if (e.type === "pointerleave" || e.pointerType !== "mouse") pointer = null; };
  addEventListener("pointermove", move, { passive: true });
  addEventListener("pointerdown", move, { passive: true });
  addEventListener("pointerup", leave);
  addEventListener("pointercancel", leave);
  document.documentElement.addEventListener("pointerleave", leave);

  const write = (out: Float32Array, scene: number, m: Moment) => {
    out.fill(0);
    scenes[scene]!(out, m);
  };

  const tick = (stamp: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(stamp - last, 60) / 1000;
    last = stamp;
    const calm = still.matches;
    const follow = (ms: number) => (calm ? 1 : 1 - Math.exp((-dt * 1000) / ms));
    // With reduced motion the object rests, and only moves in answer to being pressed.
    if (!calm || clock - state.pressedAt < 6) clock += dt;
    theme += ((document.documentElement.dataset.theme === "dark" ? 1 : 0) - theme) * follow(160);

    // Where it sits: over the page's [data-slot], or shrunk away where there is none.
    const slot = document.querySelector<HTMLElement>("[data-slot]");
    const ground = canvas.getBoundingClientRect();
    const place = slot?.getBoundingClientRect();
    if (place) {
      const x = place.left - ground.left + place.width / 2;
      const y = place.top - ground.top + place.height / 2;
      const unit = Math.min(place.width / 3.04, place.height / 1.62);
      const key = `${innerWidth},${innerHeight}`;
      // A resized window should not send the object flying.
      if (box !== key && box) gap.fill(0, at.x), speed.fill(0, at.x);
      box = key;
      other[at.x] = x;
      other[at.y] = y;
      other[at.unit] = unit;
    } else {
      other[at.x] = target[at.x]!;
      other[at.y] = target[at.y]!;
      other[at.unit] = 0;
    }
    const [x, y, unit] = [other[at.x]!, other[at.y]!, other[at.unit]!];

    // The glove follows the cursor when it is over the surface, and wanders otherwise.
    const swing = { x: Math.sin(clock * 0.9) * 0.62, y: Math.sin(clock * 1.7) * 0.2 };
    if (pointer && unit) {
      const px = (pointer.x - ground.left - x) / unit;
      const py = -(pointer.y - ground.top - y) / unit;
      if (Math.abs(px) < 1.4 && Math.abs(py) < 0.76) Object.assign(swing, { x: px, y: py });
    }
    const jab = clock - state.pressedAt;
    const side = state.presses % 2 ? 1 : -1;
    const bold = !calm;
    if (!bold && jab < 0.9) swing.x += Math.sin((jab / 0.9) * Math.PI) * (state.presses % 2 ? 1.5 : -1.5);
    swing.x = Math.max(-0.88, Math.min(0.88, swing.x));
    swing.y = Math.max(-0.3, Math.min(0.3, swing.y));
    // Pressed: the glove draws back, then goes all the way across.
    const punching = bold && jab < 0.7;
    if (punching) Object.assign(swing, { x: side * (jab < PUNCH ? -0.62 : 0.74), y: 0 });
    for (const axis of ["x", "y"] as const) {
      glove[axis] += (swing[axis] - glove[axis]) * follow(punching ? 38 : 80);
      frame[axis] += (glove[axis] - frame[axis]) * follow(punching ? 60 : 110);
    }

    const moment: Moment = { time: clock + 1.2, since: clock - state.pressedAt, presses: state.presses, bold, glove, frame, dark: theme };
    const lastScene = scenes.length - 1;
    if (state.follow) {
      // Scrolling always wins over a name that happens to be under the cursor.
      if (state.preview !== null && Math.abs(scrollY - state.previewedAt) > 40) {
        state.preview = null;
        jump = true;
      }
      // A resized window keeps the project it was showing.
      const size = stops()[1] ?? 0;
      if (stopSize && size && size !== stopSize) stage.go(state.shown);
      stopSize = size;
      const aim = aimed();
      if (progress < 0 || calm) {
        progress = aim;
        pace = 0;
      } else {
        const off = progress - aim;
        const push = (pace + PACE * off) * dt;
        const fade = Math.exp(-PACE * dt);
        progress = aim + (off + push) * fade;
        pace = (pace - PACE * push) * fade;
      }
      show(state.preview ?? Math.round(aim));
    } else {
      progress = -1;
      stopSize = 0;
    }

    if (state.follow && state.preview === null) {
      const from = Math.max(0, Math.min(Math.floor(progress), lastScene - 1));
      const part = progress - from;
      write(target, from, moment);
      if (part > 0.15) {
        write(other, from + 1, moment);
        const mix = (i: number, k: number) => { target[i]! += (other[i]! - target[i]!) * k; };
        // Every project rests for a while either side of its stop. In between, the balls leave one after another.
        const whole = ease((part - 0.2) / 0.6);
        for (let i = 0; i < at.ball; i++) mix(i, whole);
        for (let i = at.socket; i < at.x; i++) mix(i, whole);
        for (let b = 0; b < BALLS; b++) {
          const own = ease((part - 0.15 - b * 0.022) / 0.52);
          for (let i = 0; i < 5; i++) mix(at.ball + b * 5 + i, own);
        }
      }
    } else write(target, state.preview ?? state.scene, moment);
    // The surface gives when pressed. Scenes can also nudge it, in their own units.
    const give = bold && jab < 1.2 ? 1 - 0.05 * Math.sin(Math.min(1, jab / 0.07) * Math.PI / 2) * Math.exp(-jab * 7) * Math.cos(jab * 13) : 1;
    target[at.x] = x + target[at.x]! * unit;
    target[at.y] = y + target[at.y]! * unit;
    target[at.unit] = unit * give;

    if (jump || first) {
      jump = false;
      for (let i = 0; i < at.size; i++) {
        gap[i] = calm ? 0 : now[i]! - target[i]!;
        speed[i] = calm || first || !dt ? 0 : (now[i]! - before[i]!) / dt;
      }
      if (first) {
        // Arrives already in place, growing to size.
        gap.fill(0);
        if (!calm) gap[at.unit] = -target[at.unit]!;
        first = false;
      }
    }
    before.set(now);
    for (let i = 0; i < at.size; i++) {
      const ball = i >= at.ball && i < at.socket ? Math.floor((i - at.ball) / 5) : 0;
      const k = bold && jab < 0.8 ? HURRY : SETTLE - ball * 0.28;
      // Critically damped: arrives without wobbling, whatever the frame rate.
      const push = (speed[i]! + k * gap[i]!) * dt;
      const fade = Math.exp(-k * dt);
      gap[i] = (gap[i]! + push) * fade;
      speed[i] = (speed[i]! - k * push) * fade;
      now[i] = target[i]! + gap[i]!;
    }

    // The lamp leans towards the cursor; without one it drifts slowly.
    let aim = [-0.45 + Math.sin(clock * 0.35) * 0.22, 0.62 + Math.cos(clock * 0.27) * 0.12] as const;
    if (pointer && !calm) {
      const dx = (pointer.x - ground.left - x) / 420;
      const dy = -(pointer.y - ground.top - y) / 420;
      const far = Math.max(1, Math.hypot(dx, dy) / 0.8);
      aim = [dx / far, dy / far];
    }
    light[0] += (aim[0] - light[0]) * follow(220);
    light[1] += (aim[1] - light[1]) * follow(220);

    const ratio = Math.min(devicePixelRatio, 2);
    const w = Math.round(canvas.clientWidth * ratio);
    const h = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    draw(now, light, ratio);
  };
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    removeEventListener("pointermove", move);
    removeEventListener("pointerdown", move);
    removeEventListener("pointerup", leave);
    removeEventListener("pointercancel", leave);
    document.documentElement.removeEventListener("pointerleave", leave);
  };
}
