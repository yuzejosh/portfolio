/**
 * The site has one object: a surface holding nine balls. Each scene is an arrangement of those same nine,
 * so moving between projects rearranges them instead of swapping pictures.
 * Units: 1 is the height of the opening surface, centred on 0, y up.
 */
export const BALLS = 9;

/** Hollows in the surface: round slots, switches, and the lines of a table or a list. */
export const HOLLOWS = 16;
/** On the wheel of the safe. */
export const SPOKES = 5;

const ball0 = 15;
const socket0 = ball0 + BALLS * 5;
const fill0 = socket0 + HOLLOWS * 4;
const place0 = fill0 + HOLLOWS;
/** Offsets into the flat list of numbers that describes one moment of a scene. */
export const at = { halfW: 0, halfH: 1, base: 2, corner: 3, join: 4, box: 5, door: 9, paper: 13, spokes: 14, ball: ball0, socket: socket0, fill: fill0, x: place0, y: place0 + 1, unit: place0 + 2, size: place0 + 3 } as const;

export type Moment = {
  time: number;
  /** Seconds since the object was last pressed, and how many times it has been. */
  since: number;
  presses: number;
  /** Presses are answered with a bigger movement than the object makes by itself, unless less motion is asked for. */
  bold: boolean;
  /** CounterPunch only: where the glove is, and where the frame has got to. */
  glove: { x: number; y: number };
  frame: { x: number; y: number };
  dark: number;
};

type Out = Float32Array;

export const ease = (n: number) => {
  const c = Math.max(0, Math.min(1, n));
  return c * c * (3 - 2 * c);
};
const between = (t: number, a: number, b: number) => ease((t - a) / (b - a));
/** A knock at `from` that rings on and dies away. */
const ring = (t: number, from: number, speed: number, fade: number) => (t < from ? 0 : Math.sin((t - from) * speed) * Math.exp((from - t) * fade));

/** Seconds a press is answered for, before the object goes back to moving by itself. */
const ANSWER = 6;
/** Seconds into a press that the punch is thrown, after drawing back. */
export const PUNCH = 0.2;

const tones = { ink: [0.075, 0.93], graphite: [0.29, 0.22], mist: [0.9, 0.12] } as const;

function surface(out: Out, m: Moment, halfW: number, halfH: number, tone: keyof typeof tones, corner = Math.min(halfW, halfH)) {
  const [light, dark] = tones[tone];
  out[at.halfW] = halfW;
  out[at.halfH] = halfH;
  out[at.base] = light + (dark - light) * m.dark;
  out[at.corner] = corner;
}
/** `flip` turns a ball to the opposite shade; `lift` raises it off the surface. */
function ball(out: Out, i: number, x: number, y: number, r: number, lift = 0, flip = 0) {
  out.set([x, y, r, lift, flip], at.ball + i * 5);
}
/** `half` stretches it sideways from its middle; `fill` colours it in, from 0 to 1. */
function socket(out: Out, i: number, x: number, y: number, r: number, half = 0, fill = 0) {
  out.set([x, y, r, half], at.socket + i * 4);
  out[at.fill + i] = fill;
}

/** End to end: a knock at one side comes out at the other. Each press sends one more ball. */
function opening(out: Out, m: Moment) {
  surface(out, m, 1.5, 0.5, "ink");
  const r = 0.115;
  const moving = 1 + (m.presses % 4);
  const beat = (m.time / 1.15) % 2;
  const swing = Math.sin((beat % 1) * Math.PI) * 0.34;
  for (let i = 0; i < BALLS; i++) {
    const left = beat < 1 && i < moving;
    const right = beat >= 1 && i >= BALLS - moving;
    const offset = left ? -swing : right ? swing : 0;
    ball(out, i, (i - 4) * r * 2.01 + offset, 0, r, Math.abs(offset) * 0.5);
  }
}

/** A table that fills in one cell at a time. One can fail and run again without touching the rest. */
function benchmarking(out: Out, m: Moment) {
  surface(out, m, 1.16, 0.74, "mist", 0.2);
  const pressed = m.since < ANSWER;
  const idle = m.since - ANSWER;
  const failed = pressed ? (m.presses * 4) % BALLS : (Math.floor(idle / 13) * 5 + 4) % BALLS;
  const t = pressed ? m.since : idle % 13;
  const bold = pressed && m.bold;
  const place = (i: number) => [-0.16 + (i % 3) * 0.44, 0.17 - Math.floor(i / 3) * 0.34] as const;
  const [fx, fy] = place(failed);

  // Column names, a rule, and row names.
  for (let i = 0; i < 3; i++) {
    socket(out, 9 + i, place(i)[0], 0.52, 0.026, 0.09, 0.3);
    socket(out, 12 + i, -0.74 + [0.02, -0.02, 0.05][i]!, place(i * 3)[1], 0.026, 0.17 + [0.02, -0.02, 0.05][i]!, 0.3);
  }
  socket(out, 15, 0, 0.385, 0.006, 0.96, 0.18);

  // Pressed: it swells up shaking, drops out, and a new one springs into the gap.
  const swell = bold ? between(t, 0, 0.16) - between(t, 0.55, 0.74) : 0;
  const gone = bold ? between(t, 0.55, 0.8) - between(t, 1.35, 1.55) : between(t, 0.05, 0.35) - between(t, 1.5, 2.1);
  const shove = bold ? swell * 0.05 + ring(t, 1.42, 17, 5) * 0.04 : 0;
  for (let i = 0; i < BALLS; i++) {
    const [x, y] = place(i);
    socket(out, i, x, y, 0.127);
    if (!pressed) {
      // By itself: the table empties and fills again, and one cell needs a second try.
      const turn = 4.2 + i * 0.42;
      const there = 1 - between(t, 3.4 + i * 0.04, 3.7 + i * 0.04) + between(t, turn, turn + 0.3);
      const lost = i === failed ? between(t, turn + 0.75, turn + 1) - between(t, 8.7, 9) : 0;
      const wrong = i === failed ? between(t, turn + 0.4, turn + 0.55) - between(t, turn + 1, turn + 1.1) : 0;
      ball(out, i, x, y, 0.113 * (there - lost) + wrong * (1 - lost) * 0.03, wrong * 0.4, wrong);
    } else if (i === failed) {
      const r = 0.113 * (1 - gone) + swell * 0.09 + (bold ? ring(t, 1.5, 17, 5) * 0.06 : 0);
      ball(out, i, x + Math.sin(t * 58) * 0.016 * swell, y, Math.max(0, r), gone * 0.5 + swell * 0.9, swell);
    } else {
      const far = Math.hypot(x - fx, y - fy);
      const push = (shove * 0.34) / (far * far);
      ball(out, i, x + (x - fx) * push, y + (y - fy) * push, 0.113);
    }
  }
}

/** A chart under an alert line. An error spikes through it, gets a box round it, and is brought back down. */
function monitoring(out: Out, m: Moment) {
  surface(out, m, 1.4, 0.74, "graphite", 0.26);
  const pressed = m.since < ANSWER;
  const idle = m.since - ANSWER;
  const wrong = pressed ? 2 + ((m.presses * 2) % 5) : 2 + ((Math.floor(idle / 6.5) * 3 + 1) % 5);
  const t = pressed ? m.since : idle % 6.5;
  const bold = pressed && m.bold;
  const up = bold ? between(t, 0, 0.16) : between(t, 0.2, 0.75);
  const down = between(t, 2.3, bold ? 2.65 : 2.95);
  const off = up - down;
  const seen = bold ? 0.35 : 0.9;
  const locked = between(t, seen, seen + 0.4);
  // What the box says: caught, held, let go.
  const throb = bold ? ring(t, seen + 0.36, 16, 4) * 0.05 : 0;
  const LINE = 0.14;
  for (let i = 0; i < 9; i++) socket(out, i, (i - 4) * 0.285, LINE, 0.011, 0.075, 0.55);
  if (bold) out[at.y] = ring(t, 0.1, 22, 7) * 0.04;
  out[at.join] = 1;
  for (let i = 0; i < BALLS; i++) {
    const x = (i - 4) * 0.275;
    const u = i * 0.95 + m.time * 0.9;
    const level = -0.27 + Math.sin(u) * 0.1 + Math.sin(u * 2.3 + 1) * 0.055;
    if (i !== wrong) {
      const far = Math.abs(i - wrong);
      const shock = bold ? ((ring(t, 0.04 + far * 0.05, 14, 3.6) + ring(t, 2.6 + far * 0.05, 14, 4) * 0.7) * 0.13) / far : 0;
      ball(out, i, x, level - shock, 0.062, Math.abs(shock));
      continue;
    }
    const over = bold ? ring(t, 0.14, 17, 6) * 0.07 : 0;
    const land = bold ? ring(t, 2.62, 15, 5) * 0.09 : 0;
    const y = level + (0.42 - level) * off + over - land;
    ball(out, i, x, y, 0.062 + off * (bold ? 0.055 : 0.035), off * 0.5, off);
    const size = 0.17 + (1 - locked) * (bold ? 0.2 : 0.14) + throb;
    out.set([x, y, size, locked * (1 - between(t, 2.85, 3.2))], at.box);
  }
}

/** One ball is the glove; the other eight are the frame that tracks it. */
function counterpunch(out: Out, m: Moment) {
  surface(out, m, 1.4, 0.76, "ink");
  const t = m.bold ? m.since : 100;
  const reach = between(t, PUNCH, PUNCH + 0.12) - between(t, 0.6, 1.05);
  // On landing the frame bursts open and closes round the glove again, and the surface takes the hit.
  const burst = 0.33 * (1 + Math.max(-0.05, ring(t, PUNCH + 0.08, 15, 4.5)) * 0.6);
  out[at.x] = ring(t, PUNCH + 0.1, 24, 8) * 0.09 * (m.presses % 2 ? 1 : -1);
  for (let i = 0; i < BALLS; i++) {
    if (i === 4) ball(out, i, m.glove.x, m.glove.y, 0.19 + reach * 0.07, 0.25 + reach * 0.5);
    else ball(out, i, m.frame.x + ((i % 3) - 1) * burst, m.frame.y + (1 - Math.floor(i / 3)) * burst, 0.034 + reach * 0.012);
  }
}

/** A safe. Someone asks, the lights fill as it is approved, the wheel turns, and a document comes out. */
function vault(out: Out, m: Moment) {
  surface(out, m, 1.04, 0.76, "mist", 0.2);
  const bold = m.bold && m.presses > 0 && m.since < 9;
  const t = m.presses ? m.since % 9 : m.time % 9;
  // When each part starts, and how long it takes: pressed, then by itself.
  const [light, gap, turn, turned, swing, swung] = bold ? [0.1, 0.32, 0.95, 0.65, 1.5, 0.45] : [1.6, 0.5, 2.9, 1, 3.8, 0.9];
  const shut = between(t, 7, 7.7);
  // Pressed: the wheel is tried first, and is locked.
  const tried = bold ? ring(t, 0.02, 24, 6) * 0.16 : 0;
  const wheel = tried + (between(t, turn, turn + turned) - between(t, 7.7, 8.3)) * Math.PI * 1.2;
  const bounce = bold ? ring(t, swing + swung - 0.05, 12, 4) * 0.12 : 0;
  const open = (between(t, swing, swing + swung) - shut) * 1.36 - Math.abs(bounce);
  const [cx, r] = [-0.18, 0.6];
  out.set([cx, 0, r, open], at.door);
  out[at.paper] = between(t, swing + swung * 0.7, swing + swung * 0.7 + (bold ? 0.4 : 0.8)) - between(t, 6.4, 7);
  out[at.spokes] = 1;
  if (bold) out[at.x] = ring(t, swing + swung - 0.05, 20, 7) * -0.04;

  // The wheel is fixed to the door, so it swings with it: `u` and `v` are measured on the door, from its middle.
  const sin = Math.sin(open);
  const on = (u: number, v: number, height: number) => {
    const along = u + r;
    const near = 1 / (1 - 0.25 * along * sin);
    return [cx - r + along * Math.cos(open) * near - height * sin, v * near, near] as const;
  };
  const place = (i: number, u: number, v: number, size: number) => {
    const [x, y, near] = on(u, v, 0.1);
    ball(out, i, x, y, size * near, 0.35);
  };
  place(0, 0, 0, 0.105);
  for (let i = 0; i < SPOKES; i++) {
    const a = Math.PI / 2 - wheel + (i * Math.PI * 2) / SPOKES;
    place(1 + i, Math.cos(a) * 0.33, Math.sin(a) * 0.33, 0.062);
  }
  for (let i = 0; i < 3; i++) {
    const from = light + i * gap;
    const lit = between(t, from, from + 0.14) - between(t, 8.3 + i * 0.08, 8.5 + i * 0.08);
    const pop = bold ? ring(t, from + 0.1, 17, 6) * 0.025 : 0;
    const y = (1 - i) * 0.2;
    socket(out, i, 0.75, y, 0.068);
    ball(out, 1 + SPOKES + i, 0.75, y, Math.max(0, 0.058 * lit + pop));
  }
}

/** A six-digit code. The spare three wait out of sight. */
function signin(out: Out, m: Moment) {
  surface(out, m, 1.5, 0.5, "graphite");
  const t = m.presses ? m.since % 7.4 : (m.time + 3) % 7.4;
  const bold = m.bold && m.presses > 0 && m.since < 7.4;
  for (let i = 0; i < BALLS; i++) {
    const slot = Math.min(i, 5);
    const x = (slot - 2.5) * 0.37 + (slot > 2 ? 0.13 : -0.13);
    const start = bold ? 0.12 + slot * 0.2 + (slot > 2 ? 0.14 : 0) : 0.35 + slot * 0.34 + (slot > 2 ? 0.25 : 0);
    const typed = between(t, start, start + (bold ? 0.12 : 0.3)) - between(t, 6.4 + slot * 0.05, 6.8 + slot * 0.05);
    // Pressed: each digit lands from above, and once all six are in the row jumps.
    const land = bold && i < 6 ? between(t, start, start + 0.12) - between(t, start + 0.12, start + 0.34) : 0;
    const from = 1.72 + slot * 0.065;
    const hop = bold && i < 6 ? between(t, from, from + 0.17) - between(t, from + 0.17, from + 0.42) : 0;
    if (i < 6) socket(out, i, x, 0, 0.142);
    ball(out, i, x, hop * 0.17, i < 6 ? 0.127 * typed + land * 0.06 + hop * 0.03 : 0, 0.4 * (1 - typed) + land * 0.8 + hop * 0.8);
  }
}

/** The opening, then one scene per project, in the order of `projects`. */
export const scenes = [opening, benchmarking, monitoring, counterpunch, vault, signin];
