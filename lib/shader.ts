export const vertex = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

/**
 * One soft surface with nine balls on it, lit from the side and seen from straight above.
 * Worked out from flat distances and normals (no ray marching). Brightness only: there is no colour.
 */
export const fragment = `
precision highp float;
uniform vec2 uCentre, uHalf, uLight;
uniform float uUnit, uBase, uCorner, uJoin, uBalls[45], uFills[16];
uniform float uPaper, uSpokes;
uniform vec4 uSockets[16], uBox, uDoor;
float g, px;
vec3 L;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float cover(float d) { return 1. - smoothstep(-px, px, d); }
float panel(vec2 p, vec2 b, float r) {
  return length(max(abs(p) - b + r, 0.)) - r;
}

float pad(vec2 p) {
  float R = uCorner;
  vec2 q = (p - clamp(p, R - uHalf, uHalf - R)) / R;
  float r = 1. - (1. - length(q)) * R / min(uHalf.x, uHalf.y);
  float broad = dot(p / uHalf, uLight);
  float rim = smoothstep(.84, 1., r) * dot(q, uLight);
  return uBase * (1. + .1 * broad) + (1. - uBase) * (.05 + .07 * broad) + rim * mix(.16, .1, uBase);
}

/** A sheet with a few lines of writing. */
void sheet(vec2 p, vec2 c, float turn, float size, float clip) {
  vec2 d = p - c;
  d = vec2(d.x * cos(turn) + d.y * sin(turn), d.y * cos(turn) - d.x * sin(turn)) / size;
  vec2 b = vec2(.22, .29);
  g *= 1. - .45 * clip * (1. - smoothstep(-.03, .07, panel(d + uLight * .05, b, .03)));
  float v = mix(.86, .97, uBase) + dot(d, uLight) * .08;
  float row = (.2 - d.y) / .075, k = floor(row);
  float wide = k < .5 ? .1 : k > 4.5 ? .13 : .31 - mod(k, 2.) * .04;
  float line = step(0., k) * step(k, 5.) * cover((abs(fract(row) - .5) - .17) * .075) * step(-.155, d.x) * step(d.x, wide - .155);
  v = mix(v, k < .5 ? .15 : .68, line);
  g = mix(g, v, cover(panel(d, b, .03) * size) * clip);
}

/** Where a point falls on the door, once the door has swung by turn. The hinge is on the left. */
vec3 onDoor(vec2 p, float turn) {
  float q = max((p.x - uDoor.x) / uDoor.z + 1., -.3), k = .25 * uDoor.z * sin(turn);
  float s = q / max(cos(turn) + k * q, .05);
  vec2 u = vec2(s - 1., (p.y - uDoor.y) / uDoor.z * (1. - k * s));
  return vec3(u, (length(u) - 1.) * uDoor.z * max(cos(turn), .25));
}

void safe(vec2 p) {
  float turn = uDoor.w, R = uDoor.z, ajar = sin(turn);
  vec2 o = p - uDoor.xy;
  float q = length(o) / R, hole = cover(length(o) - R - .022);
  g += (1. - smoothstep(0., .05, abs(length(o) - R - .05))) * dot(o / R, uLight) * -.07;
  g = mix(g, mix(.015, .13, uBase) + smoothstep(.75, 1.04, q) * max(dot(-o / R, uLight), 0.) * .22, hole);
  if (turn > .02) {
    sheet(p, uDoor.xy + vec2(.2, .03), -.16, .92, hole);
    sheet(p, uDoor.xy + vec2(.13, .0), .07, .95, hole);
    sheet(p, uDoor.xy + vec2(.17 + uPaper * .02, -.01), -.03 + uPaper * .03, 1. + uPaper * .42, max(hole, smoothstep(.0, .3, uPaper)));
  }
  // Its shadow, its edge, then its face.
  float fall = (length(onDoor(p - vec2(.09, -.03), turn).xy) - 1.) * R * mix(1., cos(turn), .4);
  g *= 1. - .4 * ajar * (1. - smoothstep(-.04, .13, fall));
  g = mix(g, uBase * .5 + .03, cover(onDoor(p - vec2(.075 * ajar, 0.), turn).z));
  vec3 d = onDoor(p, turn);
  float r = length(d.xy), face = uBase * (1.03 + .12 * dot(d.xy, uLight)) + (1. - uBase) * (.1 + .08 * dot(d.xy, uLight));
  face += smoothstep(.88, 1., r) * dot(d.xy, uLight) * .2;
  face -= (1. - smoothstep(0., .035, abs(r - .8))) * (.05 + .1 * dot(d.xy, uLight));
  g = mix(g, face * (1. - .3 * ajar), cover(d.z));
}

float shade(vec3 n, float alb) {
  float wrap = dot(n, L) * .5 + .5;
  vec3 r = 2. * n.z * n - vec3(0., 0., 1.);
  float s = max(dot(r, L), 0.);
  float edge = 1. - n.z;
  float v = alb * (.22 + .86 * wrap * wrap);
  v += pow(s, 70.) * .75 + pow(s, 9.) * mix(.2, .08, alb);
  return v + edge * edge * edge * uBase * .4 + edge * uBase * alb * .12;
}

void main() {
  vec2 p = (gl_FragCoord.xy - uCentre) / uUnit;
  px = .7 / uUnit;
  L = normalize(vec3(uLight * 1.15, .85));
  float body = cover(panel(p, uHalf, uCorner));

  // The surface rests just above the page.
  float fall = panel(p + vec2(uLight.x * .05, .1), uHalf - .08, max(uCorner - .08, .02));
  float under = .27 * exp(-max(fall + .02, 0.) * 10.);

  g = pad(p);
  if (uDoor.z > .02) safe(p);
  float obj = .94 - .88 * smoothstep(.4, .6, uBase);
  for (int i = 0; i < 16; i++) {
    vec4 s = uSockets[i];
    if (s.z < .003) continue;
    vec2 d = p - s.xy;
    d.x -= clamp(d.x, -s.w, s.w);
    d /= s.z;
    float q = length(d), inside = cover((q - 1.) * s.z), dip = dot(-d, uLight) * smoothstep(.1, 1., q);
    g += inside * (dip * .3 - .09) * mix(.6, 1., uBase);
    g = mix(g, mix(obj, .5, .12) + dip * .1, inside * uFills[i]);
  }
  // The line of a chart, from each ball to the next.
  if (uJoin > .01) {
    float near = 9.;
    for (int i = 0; i < 8; i++) {
      vec2 a = vec2(uBalls[i * 5], uBalls[i * 5 + 1]), b = vec2(uBalls[i * 5 + 5], uBalls[i * 5 + 6]) - a;
      near = min(near, length(p - a - b * clamp(dot(p - a, b) / max(dot(b, b), .0001), 0., 1.)));
    }
    g = mix(g, obj, cover(near - .014) * uJoin * .8);
  }
  // The wheel of the safe: a rod from the first ball to each of the next five.
  if (uSpokes > .01) {
    vec2 a = vec2(uBalls[0], uBalls[1]);
    float near = 9., under = 9., side = 0.;
    for (int i = 1; i < 6; i++) {
      vec2 b = vec2(uBalls[i * 5], uBalls[i * 5 + 1]) - a;
      float long2 = max(dot(b, b), .0001);
      vec2 d = p - a - b * clamp(dot(p - a, b) / long2, 0., 1.), e = p + uLight * .09 - a;
      if (length(d) < near) { near = length(d); side = dot(d, uLight); }
      under = min(under, length(e - b * clamp(dot(e, b) / long2, 0., 1.)));
    }
    g *= 1. - .3 * uSpokes * (1. - smoothstep(0., .07, under));
    g = mix(g, clamp(obj * .8 + .12 + side * 7., 0., 1.), cover(near - .024) * uSpokes);
  }
  // All shadows first, so no ball is darkened by a neighbour drawn after it.
  for (int i = 0; i < 9; i++) {
    float r = uBalls[i * 5 + 2], h = uBalls[i * 5 + 3];
    if (r < .004) continue;
    vec2 c = vec2(uBalls[i * 5], uBalls[i * 5 + 1]);
    float s = 1. - smoothstep(.3, 1.5 + h, length(p - c + uLight * (r * .6 + h * .22)) / r);
    g *= 1. - s * mix(.62, .5, uBase) / (1. + h);
  }
  for (int i = 0; i < 9; i++) {
    float r = uBalls[i * 5 + 2];
    if (r < .004) continue;
    vec2 d = (p - vec2(uBalls[i * 5], uBalls[i * 5 + 1])) / r;
    float q = dot(d, d);
    float alb = mix(obj, 1. - obj, uBalls[i * 5 + 4]);
    g = mix(g, shade(vec3(d, sqrt(max(1. - q, 0.))), alb), cover((sqrt(q) - 1.) * r));
  }
  // Four corners that close in on something.
  if (uBox.w > .01) {
    vec2 d = abs(p - uBox.xy);
    float edge = abs(panel(d, vec2(uBox.z), .05)) - .013;
    g = mix(g, obj, cover(edge) * step(uBox.z * .45, min(d.x, d.y)) * uBox.w);
  }
  g += (hash(gl_FragCoord.xy) - .5) * .012;
  gl_FragColor = vec4(vec3(clamp(g, 0., 1.)) * body, mix(under, 1., body));
}`;
