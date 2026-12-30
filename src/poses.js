// Poses for the 3D coach. Only hips, torso angle, feet and hands are written down;
// elbows and knees are solved, so limbs keep their length in every frame.
// x = forward, y = up, z = the figure's left. t = torso lean in degrees (90 = face down, -90 = on the back).
// Hands: r = relative to that shoulder, w = a fixed point in the room. A single entry is mirrored to both sides.
const HANG = { r: [0.03, -0.54, 0.05] };
const STAND = { p: [0, 0.944], t: 0, f: [0, 0.07, 0.11], h: HANG };
const D = Math.PI / 180;
// A straight body from ankle to shoulder (push-ups, planks)
const line = (ax, ay, shoulderY, rest) => { const a = Math.asin((shoulderY - ay) / 1.375); return { p: [ax + 0.875 * Math.cos(a), ay + 0.875 * Math.sin(a)], t: 90 - a / D, f: [ax, ay, 0.09], kd: [0, -1], ed: [-0.75, 0.1, 1], hd: -25, ...rest }; };
const kline = (kx, shoulderY, rest) => { const a = Math.asin((shoulderY - 0.08) / 0.94); return { p: [kx + 0.44 * Math.cos(a), 0.08 + 0.44 * Math.sin(a)], t: 90 - a / D, f: [kx - 0.38, 0.24, 0.09], kd: [0.3, -1], ed: [-0.75, 0.1, 1], hd: -25, ...rest }; };
// Forearm planks: elbows straight under the shoulders, forearms flat and pointing forward.
const forearms = (ax, floor, up) => { const y = floor + 0.29 + up; const a = Math.asin((y - 0.12) / 1.345); const sx = ax + 1.345 * Math.cos(a); return line(ax, 0.12, 0.12 + 1.375 * Math.sin(a), { h: { w: [sx + 0.267, floor, 0.18] }, ed: [-0.3, -1, 0.02] }); };
// On one side, chest to the viewer: feet stacked, elbow under the shoulder, the other arm up.
const onside = (lift) => { const a = Math.asin((0.42 + lift) / 1.375); const p = [-0.86 + 0.875 * Math.cos(a), 0.1 + 0.875 * Math.sin(a)]; const c = [p[0] + 0.5 * Math.cos(a), p[1] + 0.5 * Math.sin(a)]; const lo = [c[0] + 0.19 * Math.sin(a) - 0.03 * Math.cos(a), c[1] - 0.19 * Math.cos(a) - 0.03 * Math.sin(a)]; const leg = (hy, y) => p[0] - Math.sqrt(0.876 ** 2 - (hy - y) ** 2); return { p, t: 90 - a / D, tw: -90, f: [[leg(p[1] + 0.095, 0.155), 0.155, 0], [leg(p[1] - 0.095, 0.055), 0.055, 0]], kd: [0, 0, 1], h: [{ r: [-0.04, 0.545, 0] }, { w: [lo[0] + 0.02, 0.045, 0.265] }], ed: [0, -1, 0], hd: 0 }; };
const lean = (fx, t, rest) => ({ p: [fx + 0.872 * Math.sin(t * D), 0.07 + 0.872 * Math.cos(t * D)], t, f: [fx, 0.07, 0.1], ...rest }); // one straight line leaning from the ankles
const SUPINE = { p: [0, 0.12], t: -90, f: [0.42, 0.07, 0.12], kd: [0, 1], hd: 0, h: { w: [0.02, 0.05, 0.27] } };
const QUAD = { p: [0, 0.52], t: 90, f: [-0.42, 0.07, 0.1], kd: [0.4, -1], h: { w: [0.52, 0.05, 0.19] }, ed: [-1, 0, 0.3], hd: -20 };
const SIT = { p: [0, 0.12], t: 0, f: [0.85, 0.1, 0.09], kd: [0, 1] };

const gait = (o) => (u) => {
  const leg = (q) => { q = ((q % 1) + 1) % 1; const s = o.stride; if (q < 0.5) return [s - 4 * s * q, 0.07]; const w = (q - 0.5) * 2; return [-s + 2 * s * w, 0.07 + o.lift * Math.sin(Math.PI * w) * (o.back ? 1.25 - 0.6 * w : 1)]; };
  const a = leg(u), b = leg(u + 0.5); const sw = Math.cos(u * 2 * Math.PI);
  const arm = (k) => ({ r: o.bent ? [0.17 + 0.2 * k, -0.26 + 0.1 * Math.abs(k) * (k > 0 ? 1.4 : -0.4), -0.02] : [0.03 + o.arm * k, -0.53 + 0.03 * Math.abs(k), 0.04] });
  return { p: [0, o.y + o.bob * Math.cos(u * 4 * Math.PI)], t: o.t, f: [[a[0], a[1], 0.08], [b[0], b[1], 0.08]], h: [arm(-sw), arm(sw)], ed: [-1, -0.2, 0.3] };
};
// Running leaves the ground: each foot is down for about a third of the stride, lands close to the body and pushes off behind it.
const runner = (o) => (u) => {
  const DOWN = 0.36; const leg = (q) => { q = ((q % 1) + 1) % 1; if (q < DOWN) { const k = q / DOWN; return [o.land - (o.land + o.push) * k, 0.07 + 0.07 * k ** 4]; } const w = (q - DOWN) / (1 - DOWN); const e = w * w * (3 - 2 * w); return [-o.push + (o.land + o.push) * e + 0.1 * Math.sin(Math.PI * w) * w, 0.07 + 0.07 * (1 - w) ** 4 + o.lift * Math.sin(Math.PI * w * (1.45 - 0.45 * w))]; };
  const a = leg(u), b = leg(u + 0.5); const sw = Math.cos((u - 0.06) * 2 * Math.PI); const arm = (k) => ({ r: [0.14 + 0.21 * k, -0.25 + 0.1 * Math.abs(k) * (k > 0 ? 1.5 : -0.3), -0.04 - 0.03 * k] });
  return { p: [0, 0.915 - o.bob * Math.cos((u - DOWN / 2) * 4 * Math.PI)], t: o.t, f: [[a[0], a[1], 0.07], [b[0], b[1], 0.07]], h: [arm(-sw), arm(sw)], ed: [-1, -0.2, 0.3], hd: -o.t * 0.6 };
};
const glide = (u) => { const a = u * 2 * Math.PI; const ft = (q) => [0.24 * Math.cos(q), 0.2 + 0.07 * Math.sin(q), 0.1]; const s = Math.cos(a); return { p: [0, 1.04], t: 4, f: [ft(a), ft(a + Math.PI)], h: [{ w: [0.36 - 0.13 * s, 1.36, 0.22] }, { w: [0.36 + 0.13 * s, 1.36, 0.22] }], ed: [-0.4, -1, 0.3] }; };
const march = (u) => { const up = (q) => Math.max(0, Math.sin(q * 2 * Math.PI)); const a = up(u), b = up(u + 0.5); const sw = Math.sin(u * 2 * Math.PI); return { p: [0, 0.944], t: 0, f: [[0.16 * a, 0.07 + 0.42 * a, 0.1], [0.16 * b, 0.07 + 0.42 * b, 0.1]], h: [{ r: [0.12 - 0.2 * sw, -0.42, 0.04] }, { r: [0.12 + 0.2 * sw, -0.42, 0.04] }], ed: [-1, -0.2, 0.3] }; };
const jack = (u) => { const s = Math.abs(Math.sin(u * 2 * Math.PI)); const L = u < 0.5; const an = (-88 + 165 * s) * D; return { p: [0, 0.944 - 0.045 * s, (L ? 0.1 : -0.1) * s], t: 0, f: [[0, 0.07, 0.1 + (L ? 0.36 * s : 0)], [0, 0.07, 0.1 + (L ? 0 : 0.36 * s)]], h: { r: [0.05, 0.54 * Math.sin(an), 0.03 + 0.54 * Math.cos(an)] }, ed: [0, -0.3, -1] }; };
const bike = (u) => { const a = u * 2 * Math.PI; const ped = (q) => [0.2 + 0.16 * Math.cos(q), 0.4 - 0.16 * Math.sin(q), 0.1]; return { p: [-0.12, 1.02], t: 32, f: [ped(a), ped(a + Math.PI)], h: { w: [0.56, 1.06, 0.2] }, ed: [-0.5, -1, 0.4], hd: -15 }; };

const LEG = ['thigh', 'glute'];
export const POSES = {
  sit: { k: [STAND, { p: [-0.34, 0.56], t: 32, f: [0, 0.07, 0.13], h: { r: [0.5, -0.1, 0] }, hd: -10 }], hl: LEG, props: [['box', [-0.5, 0.22], [0.42, 0.44, 0.5]], ['box', [-0.7, 0.66], [0.04, 0.46, 0.5]]] },
  squat: { k: [{ ...STAND, f: [0, 0.07, 0.17] }, { p: [-0.26, 0.5], t: 38, f: [0, 0.07, 0.17], h: { r: [0.5, 0, -0.03] }, kd: [1, 0, 0.35], hd: -15 }], hl: LEG },
  goblet: { k: [{ ...STAND, f: [0, 0.07, 0.17], h: { r: [0.2, -0.18, -0.13] } }, { p: [-0.22, 0.5], t: 26, f: [0, 0.07, 0.17], h: { r: [0.24, -0.13, -0.13] }, kd: [1, 0, 0.4], hd: -10 }], ed: [0, -1, 0.3], hl: LEG, props: [['dbv']] },
  backsquat: { k: [{ ...STAND, f: [0, 0.07, 0.17], h: { r: [-0.07, 0.03, 0.16] } }, { p: [-0.26, 0.52], t: 38, f: [0, 0.07, 0.17], h: { r: [-0.04, 0.08, 0.16] }, kd: [1, 0, 0.35], hd: -15 }], ed: [-0.4, -1, 0.1], hl: LEG, props: [['bar', 1]] },
  split: { k: [{ p: [-0.1, 0.84], t: 2, f: [[0.3, 0.07, 0.1], [-0.55, 0.16, 0.1]], h: { r: [0.05, -0.41, 0] } }, { p: [-0.1, 0.53], t: 4, f: [[0.3, 0.07, 0.1], [-0.55, 0.16, 0.1]], h: { r: [0.05, -0.41, 0] }, kd: [[1, 0], [0.4, -1]] }], ed: [-0.4, 0, 1], kd: [[1, 0], [0.4, -1]], hl: LEG, tuck: 1 },
  lunge: { k: [STAND, { p: [-0.3, 0.53], t: 8, f: [[0, 0.07, 0.1], [-0.8, 0.16, 0.1]], h: { r: [0.2, -0.3, -0.05] } }], kd: [[1, 0], [0.4, -1]], ed: [-0.5, -1, 0.2], hl: LEG, tuck: 1 },
  dblunge: { k: [STAND, { p: [-0.3, 0.53], t: 8, f: [[0, 0.07, 0.1], [-0.8, 0.16, 0.1]], h: HANG }], kd: [[1, 0], [0.4, -1]], hl: LEG, tuck: 1, props: [['db']] },
  stepup: { k: [{ ...STAND, p: [-0.02, 0.944], f: [[0, 0.07, 0.1], [0, 0.07, 0.1]] }, { p: [0.08, 0.92], t: 12, f: [[0.42, 0.33, 0.1], [0, 0.07, 0.1]], h: { r: [0.1, -0.5, 0.05] } }, { p: [0.42, 1.19], t: 0, f: [[0.42, 0.33, 0.1], [0.42, 0.33, 0.1]], h: HANG }], hl: LEG, props: [['box', [0.52, 0.13], [0.5, 0.26, 0.6]]] },
  goodmorning: { k: [{ ...STAND, h: { r: [0.17, -0.12, -0.24] } }, { p: [-0.26, 0.88], t: 72, f: [0, 0.07, 0.11], h: { r: [0.16, -0.14, -0.24] }, hd: -10 }], ed: [0.3, -1, 0.3], hl: ['thigh', 'glute'] },
  rdl: { k: [{ ...STAND, h: { r: [0.13, -0.52, 0.01] } }, { p: [-0.27, 0.86], t: 74, f: [0, 0.07, 0.11], h: { r: [-0.07, -0.54, 0] }, hd: -10 }], hl: ['thigh', 'glute'], props: [['db', 'z']] },
  deadlift: { k: [{ ...STAND, h: { w: [0.16, 0.89, 0.24] } }, { p: [-0.35, 0.535], t: 62, f: [0, 0.07, 0.11], h: { w: [0.13, 0.215, 0.24] }, hd: -20 }], hl: ['thigh', 'glute', 'back'], props: [['bar', 1]] },
  bridge: { k: [SUPINE, { ...SUPINE, p: [-0.06, 0.37], t: -120 }], ed: [0, 0, 1], hl: ['glute', 'thigh'] },
  bridgehold: { k: [{ ...SUPINE, p: [-0.06, 0.36], t: -119 }, { ...SUPINE, p: [-0.06, 0.38], t: -121 }], ed: [0, 0, 1], hl: ['glute'], sec: 4 },
  wallpush: { k: [lean(-0.12, 10, { h: { w: [0.65, 1.3, 0.23] } }), lean(-0.12, 20, { h: { w: [0.65, 1.3, 0.23] } })], ed: [-0.7, -0.8, 0.6], hl: ['chest', 'uarm'], props: [['box', [0.72, 0.95], [0.06, 1.9, 1.1]]], view: -1 },
  incpush: { k: [line(-0.8, 0.12, 1.06, { h: { w: [0.27, 0.54, 0.24] } }), line(-0.8, 0.12, 0.72, { h: { w: [0.27, 0.54, 0.24] } })], hl: ['chest', 'uarm'], props: [['box', [0.4, 0.25], [0.42, 0.5, 0.8]]] },
  kneepush: { k: [kline(-0.4, 0.58, { h: { w: [0.38, 0.05, 0.25] } }), kline(-0.4, 0.24, { h: { w: [0.38, 0.05, 0.25] } })], hl: ['chest', 'uarm'] },
  push: { k: [line(-0.86, 0.12, 0.6, { h: { w: [0.41, 0.05, 0.25] } }), line(-0.86, 0.12, 0.25, { h: { w: [0.41, 0.05, 0.25] } })], hl: ['chest', 'uarm'] },
  floorpress: { k: [{ ...SUPINE, h: { w: [-0.42, 0.38, 0.4] } }, { ...SUPINE, h: { w: [-0.48, 0.66, 0.2] } }], ed: [0.5, -1, 1], hl: ['chest', 'uarm'], props: [['db', 'z']] },
  bench: { k: [{ ...SUPINE, p: [0, 0.57], f: [0.5, 0.07, 0.22], h: { w: [-0.44, 0.78, 0.42] } }, { ...SUPINE, p: [0, 0.57], f: [0.5, 0.07, 0.22], h: { w: [-0.48, 1.11, 0.2] } }], ed: [0.4, -1, 0.8], hl: ['chest', 'uarm'], props: [['db', 'z'], ['box', [-0.38, 0.4], [1.05, 0.1, 0.32]], ['box', [-0.75, 0.18], [0.08, 0.36, 0.3]], ['box', [0, 0.18], [0.08, 0.36, 0.3]]] },
  press: { k: [{ ...STAND, h: { r: [0.1, 0.08, 0.06] } }, { ...STAND, h: { r: [0.02, 0.54, -0.03] } }], ed: [0.3, -1, 0.5], hl: ['shoulder', 'uarm'], props: [['db', 'z']] },
  bandpress: { k: [{ ...STAND, h: { r: [0.1, 0.05, 0.06] } }, { ...STAND, h: { r: [0.02, 0.54, 0] } }], ed: [0.3, -1, 0.5], hl: ['shoulder', 'uarm'], props: [['band', 'feet']] },
  armraise: { k: [STAND, { ...STAND, h: { r: [0.42, -0.32, 0.02] } }, { ...STAND, h: { r: [0.54, 0.06, 0.02] } }], hl: ['shoulder'] },
  seatedrow: { k: [{ ...SIT, t: 6, h: { w: [0.56, 0.42, 0.1] } }, { ...SIT, t: -4, h: { r: [0.1, -0.28, 0.0] } }], ed: [-1, -0.3, 0.25], hl: ['back', 'uarm'], props: [['band', 'feet']] },
  pullapart: { k: [{ ...STAND, h: { r: [0.52, -0.06, -0.08] } }, { ...STAND, h: { r: [0.14, -0.04, 0.5] } }], ed: [-0.4, -0.3, 1], hl: ['shoulder', 'back'], props: [['band', 'hands']] },
  row: { k: [{ p: [-0.2, 0.84], t: 66, f: [[-0.3, 0.07, 0.12], [0.02, 0.07, 0.1]], h: [{ r: [0.02, -0.54, 0] }, { w: [0.4, 0.5, 0.12] }], hd: -10 }, { p: [-0.2, 0.84], t: 66, f: [[-0.3, 0.07, 0.12], [0.02, 0.07, 0.1]], h: [{ r: [-0.22, -0.16, 0.02] }, { w: [0.4, 0.5, 0.12] }], hd: -10 }], ed: [-0.6, 0.8, 0.3], hl: ['back', 'uarm'], props: [['db', 'r'], ['box', [0.52, 0.23], [0.5, 0.46, 0.36]]] },
  pulldown: { k: [{ p: [0, 0.56], t: -6, f: [0.42, 0.07, 0.14], h: { r: [0.1, 0.5, 0.18] } }, { p: [0, 0.56], t: -12, f: [0.42, 0.07, 0.14], h: { r: [0.2, 0.02, 0.18] } }], ed: [-0.2, -1, 0.5], hl: ['back', 'uarm'], props: [['bar', 0], ['box', [-0.02, 0.22], [0.4, 0.44, 0.4]]] },
  pullup: { k: [{ p: [0, 1.12], t: 0, f: [-0.12, 0.3, 0.07], h: { w: [0.03, 2.15, 0.27] } }, { p: [-0.07, 1.5], t: -6, f: [-0.14, 0.68, 0.07], h: { w: [0.03, 2.15, 0.27] } }], ed: [0, -1, 0.6], hl: ['back', 'uarm'], props: [['rail', [0.03, 2.15]]] },
  snowangel: { k: [{ p: [0, 0.12], t: 88, f: [-0.875, 0.09, 0.1], kd: [0, -1], h: { r: [-0.53, 0.04, 0.05] } }, { p: [0, 0.12], t: 84, f: [-0.875, 0.09, 0.1], kd: [0, -1], h: { r: [-0.02, 0.06, 0.53] } }, { p: [0, 0.12], t: 84, f: [-0.875, 0.09, 0.1], kd: [0, -1], h: { r: [0.42, 0.06, 0.3] } }], hd: -10, ed: [0, 0.3, 1], hl: ['back', 'shoulder'], high: 1 },
  deadbug: { k: [{ ...SUPINE, f: [[0.44, 0.56, 0.1], [0.44, 0.56, 0.1]], h: { r: [0, 0.54, 0] } }, { ...SUPINE, f: [[0.84, 0.2, 0.1], [0.44, 0.56, 0.1]], h: [{ r: [0, 0.54, 0] }, { r: [-0.5, 0.12, 0] }] }, { ...SUPINE, f: [[0.44, 0.56, 0.1], [0.44, 0.56, 0.1]], h: { r: [0, 0.54, 0] } }, { ...SUPINE, f: [[0.44, 0.56, 0.1], [0.84, 0.2, 0.1]], h: [{ r: [-0.5, 0.12, 0] }, { r: [0, 0.54, 0] }] }], loop: 1, sec: 6, hl: ['core'] },
  birddog: { k: [QUAD, { ...QUAD, f: [[-0.42, 0.07, 0.1], [-0.84, 0.56, 0.1]], h: [{ r: [0.52, 0.08, 0] }, { w: [0.52, 0.05, 0.19] }] }, QUAD, { ...QUAD, f: [[-0.84, 0.56, 0.1], [-0.42, 0.07, 0.1]], h: [{ w: [0.52, 0.05, 0.19] }, { r: [0.52, 0.08, 0] }] }], loop: 1, sec: 6, hl: ['core', 'back', 'glute'] },
  incplank: { k: [forearms(-0.85, 0.54, 0), forearms(-0.85, 0.54, 0.012)], sec: 4, hl: ['core'], props: [['box', [0.45, 0.25], [0.56, 0.5, 0.8]]] },
  plank: { k: [forearms(-0.86, 0.045, 0), forearms(-0.86, 0.045, 0.012)], sec: 4, hl: ['core'] },
  sideplank: { k: [onside(0), onside(0.015)], sec: 4, hl: ['core'], side: 1, view: 0.55 },
  curl: { k: [{ ...STAND, h: { r: [0.05, -0.54, 0.03] } }, { ...STAND, h: { r: [0.28, -0.3, 0.03] } }, { ...STAND, h: { r: [0.15, -0.06, 0.02] } }], ed: [-0.6, -0.6, 0.1], hl: ['uarm'], props: [['db', 'z']] },
  triceps: { k: [{ ...STAND, h: { r: [0.02, 0.55, -0.15] } }, { ...STAND, h: { r: [-0.17, 0.4, -0.15] } }, { ...STAND, h: { r: [-0.2, 0.14, -0.15] } }], ed: [0.5, 1, 0.1], hl: ['uarm'], props: [['dbv']] },
  calf: { k: [STAND, { ...STAND, p: [0.03, 1.033], f: [0.03, 0.16, 0.11] }], hl: ['calf'] },
  march: { fn: march, sec: 1.5, hl: LEG }, jack: { fn: jack, sec: 2.4, hl: ['shoulder', 'thigh'] },
  walk: { fn: gait({ stride: 0.24, lift: 0.1, y: 0.924, bob: -0.02, t: 2, arm: 0.2 }), sec: 1.25, hl: ['thigh', 'calf'] },
  brisk: { fn: gait({ stride: 0.29, lift: 0.11, y: 0.92, bob: -0.022, t: 5, bent: 1 }), sec: 0.95, hl: ['thigh', 'calf'] },
  run: { fn: runner({ land: 0.17, push: 0.36, lift: 0.3, bob: 0.03, t: 7 }), sec: 0.78, hl: ['thigh', 'calf', 'glute'] },
  fastrun: { fn: runner({ land: 0.22, push: 0.44, lift: 0.42, bob: 0.038, t: 10 }), sec: 0.66, hl: ['thigh', 'calf', 'glute'] },
  bike: { fn: bike, sec: 1.1, hl: ['thigh', 'calf'], props: [['bike']] },
  treadwalk: { fn: gait({ stride: 0.25, lift: 0.1, y: 0.922, bob: -0.02, t: 3, arm: 0.2 }), sec: 1.15, hl: ['thigh', 'calf', 'glute'], props: [['treadmill']] },
  treadrun: { fn: runner({ land: 0.16, push: 0.33, lift: 0.27, bob: 0.026, t: 6 }), sec: 0.8, hl: ['thigh', 'calf', 'glute'], props: [['treadmill']] },
  elliptical: { fn: glide, sec: 1.5, hl: ['thigh', 'glute', 'uarm'], props: [['glider']] },
  rower: { k: [{ p: [0.26, 0.42], t: 26, f: [0.72, 0.36, 0.09], h: { w: [0.78, 0.72, 0.06] } }, { p: [-0.1, 0.42], t: -14, f: [0.72, 0.36, 0.09], h: { r: [0.16, -0.26, -0.1] } }], kd: [0, 1], ed: [-1, -0.2, 0.3], sec: 2.6, hl: ['back', 'thigh', 'uarm'], props: [['rower']] },
  legpress: { k: [{ p: [-0.12, 0.46], t: -48, f: [0.42, 0.74, 0.12], h: { w: [-0.05, 0.42, 0.26] } }, { p: [-0.12, 0.46], t: -48, f: [0.55, 0.92, 0.12], h: { w: [-0.05, 0.42, 0.26] } }], kd: [-0.5, 1, 0.1], hl: LEG, props: [['sled']] },
  kbdeadlift: { k: [{ ...STAND, f: [0, 0.07, 0.17], h: { r: [0.1, -0.52, -0.15] } }, { p: [-0.32, 0.55], t: 60, f: [0, 0.07, 0.17], h: { w: [0.11, 0.24, 0.05] }, hd: -20, kd: [1, 0, 0.3] }], hl: ['thigh', 'glute', 'back'], props: [['kb']] },
  swing: { k: [{ p: [-0.3, 0.76], t: 62, f: [0, 0.07, 0.17], h: { r: [-0.34, -0.42, -0.15] }, hd: -20, kd: [1, 0, 0.2] }, { ...STAND, f: [0, 0.07, 0.17], h: { r: [0.54, -0.04, -0.15] } }], sec: 1.9, hl: ['thigh', 'glute'], props: [['kb']] },
  barrow: { k: [{ p: [-0.27, 0.84], t: 64, f: [0, 0.07, 0.12], h: { r: [0, -0.52, 0.02] }, hd: -10 }, { p: [-0.27, 0.84], t: 64, f: [0, 0.07, 0.12], h: { r: [-0.16, -0.22, 0.04] }, hd: -10 }], ed: [-1, 0.7, 0.28], hl: ['back', 'uarm'], props: [['bar', 1]] },
  barbench: { k: [{ ...SUPINE, p: [0, 0.57], f: [0.5, 0.07, 0.22], h: { w: [-0.4, 0.8, 0.32] } }, { ...SUPINE, p: [0, 0.57], f: [0.5, 0.07, 0.22], h: { w: [-0.48, 1.1, 0.3] } }], ed: [0.4, -1, 0.8], hl: ['chest', 'uarm'], props: [['bar', 1], ['box', [-0.38, 0.4], [1.05, 0.1, 0.32]], ['box', [-0.75, 0.18], [0.08, 0.36, 0.3]], ['box', [0, 0.18], [0.08, 0.36, 0.3]]] },
  lateral: { k: [STAND, { ...STAND, h: { r: [0.06, -0.36, 0.4] } }, { ...STAND, h: { r: [0.06, -0.02, 0.54] } }], ed: [-0.5, 0, 0.3], hl: ['shoulder'], props: [['db', 'z']], front: 1 },
  catcow: { k: [{ ...QUAD, arch: -0.09, hd: -45 }, { ...QUAD, arch: 0.1, hd: 40 }], sec: 5, hl: ['back', 'core'] },
  child: { k: [QUAD, { p: [-0.36, 0.3], t: 106, f: [-0.44, 0.07, 0.12], kd: [0.5, -1, 0.4], h: { w: [0.6, 0.05, 0.19] }, hd: -14 }], ed: [-1, 0, 0.3], sec: 6, hl: ['back'] },
  hipflexor: { k: [{ p: [0, 0.56], t: 0, f: [[0.42, 0.07, 0.1], [-0.44, 0.09, 0.1]], h: { w: [0.36, 0.56, 0.08] } }, { p: [0.14, 0.5], t: -4, f: [[0.42, 0.07, 0.1], [-0.44, 0.09, 0.1]], h: { w: [0.4, 0.55, 0.08] } }], kd: [[1, 0.6], [0.2, -1]], ed: [-1, -0.2, 0.4], sec: 5, hl: ['thigh', 'glute'] },
  hamstring: { k: [{ ...SIT, h: { w: [0.3, 0.2, 0.12] } }, { ...SIT, t: 48, h: { w: [0.74, 0.2, 0.12] }, hd: 15 }], ed: [-0.6, 0, 0.7], sec: 5, hl: ['thigh', 'back'] },
  stretch: { k: [{ ...STAND, h: { r: [0.04, 0.54, 0.02] } }, { p: [-0.05, 0.935], t: 22, f: [0, 0.07, 0.11], h: { r: [0.52, 0.1, 0] } }, { p: [-0.15, 0.9], t: 64, f: [0, 0.07, 0.11], h: { r: [0.34, -0.41, 0] } }, { p: [-0.22, 0.88], t: 112, f: [0, 0.07, 0.11], h: { r: [0.06, -0.5, -0.02] }, hd: 20 }], sec: 7, hl: ['back', 'thigh'] },
};

const ease = (x) => x * x * (3 - 2 * x);
const v3 = (a) => [a[0], a[1], a[2] || 0];
const mix = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
const S = { hip: 0.1, sh: 0.19, spine: 0.5, thigh: 0.44, shin: 0.44, uarm: 0.29, farm: 0.27 };

function ik(a, c, l1, l2, pole) { // two-bone solve, bending toward the pole direction
  let d = c.map((x, i) => x - a[i]); let L = Math.hypot(...d); const max = (l1 + l2) * 0.999;
  if (L > max) { c = a.map((x, i) => x + (d[i] / L) * max); d = c.map((x, i) => x - a[i]); L = max; }
  L = Math.max(L, Math.abs(l1 - l2) + 0.02); const n = d.map((x) => x / L); const along = (l1 * l1 - l2 * l2 + L * L) / (2 * L); const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  const dot = pole.reduce((s, x, i) => s + x * n[i], 0); let q = pole.map((x, i) => x - dot * n[i]); const Q = Math.hypot(...q) || 1; q = q.map((x) => x / Q);
  return [a.map((x, i) => x + n[i] * along + q[i] * h), c];
}
const bodyAxes = (t, tw = 0) => { const c = Math.cos(t * D), s = Math.sin(t * D), ct = Math.cos(tw * D), st = Math.sin(tw * D); const up = [s, c, 0], fw0 = [c, -s, 0], lt0 = [0, 0, 1]; return { up, fw: fw0.map((x, i) => x * ct - lt0[i] * st), lt: lt0.map((x, i) => x * ct + fw0[i] * st) }; };
const at = (o, ...vs) => o.map((x, i) => x + vs.reduce((s, [v, k]) => s + v[i] * k, 0));
const pair = (v, isPt) => (Array.isArray(v) && (Array.isArray(v[0]) || (v[0] && typeof v[0] === 'object')) ? v : [v, v]).map((x) => (isPt ? v3(x) : x));

// Every joint for one written pose
function solve(P, A) {
  const p = v3(P.p); const ax = bodyAxes(P.t || 0, P.tw); const chest = at(p, [ax.up, S.spine]); const mid = at(p, [ax.up, S.spine / 2], [ax.fw, -(P.arch || 0)]);
  const hAx = bodyAxes((P.t || 0) + (P.hd ?? A.hd ?? 0), P.tw); const head = at(chest, [hAx.up, 0.215], [hAx.fw, 0.025]);
  const f = pair(P.f, 1), h = pair(P.h), kd = pair(P.kd || A.kd || [1, 0, 0.12], 1), ed = pair(P.ed || A.ed || [-1, -0.3, 0.2], 1);
  const o = { p, mid, chest, head, sides: [] };
  [1, -1].forEach((s, i) => {
    const m = (v) => [v[0], v[1], v[2] * s]; const hip = at(p, [ax.lt, S.hip * s]), sh = at(chest, [ax.lt, S.sh * s], [ax.up, -0.03]);
    const foot = P.tw ? f[i] : [f[i][0], f[i][1], f[i][2] * s + 0]; const H = h[i]; const hand = H.w ? (P.tw ? v3(H.w) : m(v3(H.w))) : at(sh, [[1, 0, 0], H.r[0]], [[0, 1, 0], H.r[1]], [[0, 0, 1], (H.r[2] || 0) * s]);
    o.sides.push({ hip, sh, foot, hand, kd: P.tw ? kd[i] : m(kd[i]), ed: P.tw ? ed[i] : m(ed[i]) });
  });
  return o;
}
const blend = (a, b, u) => ({ p: mix(a.p, b.p, u), mid: mix(a.mid, b.mid, u), chest: mix(a.chest, b.chest, u), head: mix(a.head, b.head, u), sides: a.sides.map((s, i) => Object.fromEntries(Object.keys(s).map((k) => [k, mix(s[k], b.sides[i][k], u)]))) });

export function frame(A, u) { // u runs 0..1 over the loop
  let o;
  if (A.fn) o = solve(A.fn(u), A);
  else {
    const K = A.k; const seq = A.loop ? [...K, K[0]] : [...K, ...K.slice(0, -1).reverse()]; const n = seq.length - 1;
    const x = Math.min(0.99999, u) * n; const i = Math.floor(x); let q = x - i;
    // ease only at the turning points, so 3-pose moves flow through the middle
    if (K.length === 2 || A.loop) q = ease(Math.min(1, Math.max(0, (q - 0.08) / 0.84)));
    else if (i === 0 || i === K.length - 1) q = q * q * (2 - q) ; else q = 1 - (1 - q) * (1 - q) * (1 + q);
    const lerpPose = (a, b) => { const t = (a.t || 0) + ((b.t || 0) - (a.t || 0)) * q; return { t }; };
    const a = seq[i], b = seq[i + 1]; const A0 = solve(a, A), B0 = solve(b, A); o = blend(A0, B0, q);
    // rebuild the torso from the blended angle so it never shrinks mid-swing
    const { t } = lerpPose(a, b); const ax = bodyAxes(t, a.tw); const arch = (a.arch || 0) + ((b.arch || 0) - (a.arch || 0)) * q; const hd = (a.hd ?? A.hd ?? 0) + ((b.hd ?? A.hd ?? 0) - (a.hd ?? A.hd ?? 0)) * q; const hx = bodyAxes(t + hd, a.tw);
    o.chest = at(o.p, [ax.up, S.spine]); o.mid = at(o.p, [ax.up, S.spine / 2], [ax.fw, -arch]); o.head = at(o.chest, [hx.up, 0.215], [hx.fw, 0.025]);
    const ha = pair(a.h), hb = pair(b.h);
    [1, -1].forEach((s, j) => { const r = o.sides[j]; r.hip = at(o.p, [ax.lt, S.hip * s]); r.sh = at(o.chest, [ax.lt, S.sh * s], [ax.up, -0.03]); if (ha[j].r && hb[j].r) { const m = mix(v3(ha[j].r), v3(hb[j].r), q); r.hand = [r.sh[0] + m[0], r.sh[1] + m[1], r.sh[2] + m[2] * s]; } });
  }
  for (const s of o.sides) { [s.knee, s.foot] = ik(s.hip, s.foot, S.thigh, S.shin, s.kd); [s.elbow, s.hand] = ik(s.sh, s.hand, S.uarm, S.farm, s.ed); }
  return o;
}
