// ---------------------------------------------------------------------------
// makers.js: turns a design from the Workshop (see parts.js) into a model made of simple shapes.
// Like models.js, everybody faces +z, and p holds the parts that move.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { pivot, candyCane, gift } from '../../game/js/models.js';
import { add, start, sized, face, legs, arms, santaHat, star, thing } from './models.js';
import { vine, curl } from './creatures.js';
import { copyOf } from './build.js';
import { MADE_OF, POWERS, WEAPONS } from './parts.js';

const SIDES = [-1, 1], WHITE = 0xffffff, INK = 0x2a1a2e, GOLD = 0xffc93c, BONE = 0xf0e4c8, RED = 0xe2273b, PIT = 0x1a1020;
const darker = (c, k = 0.7) => new T.Color(c).multiplyScalar(k).getHex();
const MAGIC = { none: 0, freeze: 0x8fdcff, fire: 0xff7a2c, zap: 0xffe14a, boom: 0xff5fa8, hug: 0xff4460, shrink: 0xb48cff, scare: 0xe8d8ff, roots: 0x5cffd8, glitch: 0xff3fd0 };
const CYAN = 0x39f3ff, PINK = 0xff3fd0, bits = (g, n, put, s = 0.07) => { for (let i = 0; i < n; i++) { const k = s * (0.6 + i * 37 % 5 * 0.2); add(g, 'raw', [k * 1.6, k, k], [CYAN, PINK, WHITE][i % 3], put(i), { glow: 1 }); } };       // loose pixels
const BARK = 0x4c3552, BARK2 = 0x6a4a72, MEAT = 0x7a1a28, SAP = 0xff3b4a;

// ---------------------------------------------------------------- weapons ---
// It points along +z, away from the hand.
export function weaponModel(d) {
  const g = new T.Group(), m = MADE_OF[d.made], [A, B] = m.colors, o = m.glow ? { glow: 1 } : {}, along = { rot: [Math.PI / 2, 0, 0], ...o }, stick = (len, r = 0.045) => { if (d.made === 'candy') { const n = Math.round(len / 0.1); for (let i = 0; i < n; i++) add(g, 'cyl', [r, r, 0.1, 10], i % 2 ? A : B, [0, 0, 0.05 + i * 0.1], along); } else add(g, 'cyl', [r, r, len, 10], B, [0, 0, len / 2], along); };
  let tip = 0.8;
  if (d.weapon === 'sword') { if (d.made === 'candy') { g.add(candyCane(0.74, 0.06)); } else { stick(0.2); add(g, 'box', [0.3, 0.08, 0.07, 0.02], B, [0, 0, 0.2], o); add(g, 'box', [0.13, 0.05, 0.56, 0.02], A, [0, 0, 0.5], o); add(g, 'cone', [0.075, 0.16, 4], A, [0, 0, 0.85], along); } }
  if (d.weapon === 'hammer') { stick(0.8); add(g, 'cyl', [0.2, 0.2, 0.46, 18], A, [0, 0, 0.85], { rot: [0, 0, Math.PI / 2], ...o }); for (const s of SIDES) add(g, 'cyl', [0.22, 0.22, 0.09, 18], B, [s * 0.23, 0, 0.85], { rot: [0, 0, Math.PI / 2], ...o }); tip = 1.05; }
  if (d.weapon === 'spear') { stick(1.2, 0.04); add(g, 'cone', [0.11, 0.36, 4], A, [0, 0, 1.36], along); for (const s of SIDES) add(g, 'cone', [0.05, 0.22, 4], A, [s * 0.13, 0, 1.24], { rot: [Math.PI / 2, 0, -s * 0.5], ...o }); tip = 1.5; }
  if (d.weapon === 'dagger') { stick(0.14); add(g, 'box', [0.2, 0.07, 0.05, 0.02], B, [0, 0, 0.15], o); add(g, 'cone', [0.075, 0.4, 4], A, [0, 0, 0.36], along); tip = 0.5; }
  if (d.weapon === 'pan') { stick(0.5); add(g, 'cyl', [0.29, 0.25, 0.09, 22], A, [0, 0, 0.74], o); add(g, 'cyl', [0.23, 0.23, 0.02, 20], darker(A, 0.6), [0, 0.05, 0.74], o); add(g, 'sph', [0.13, 12], WHITE, [0.02, 0.05, 0.74], { scale: [1, 0.25, 1] }); add(g, 'sph', [0.06, 10], GOLD, [0.02, 0.09, 0.74]); tip = 1; }
  if (d.weapon === 'wand') { stick(0.5, 0.035); const s = star(new T.Group(), 0.17, A, m.glow || 0); s.position.z = 0.6; s.rotation.x = -1.2; g.add(s); tip = 0.62; }
  if (d.weapon === 'boomerang') { for (const s of SIDES) add(g, 'box', [0.12, 0.07, 0.5, 0.03], s < 0 ? A : B, [s * 0.14, 0, 0.32], { rot: [0, s * 0.75, 0], ...o }); tip = 0.15; }
  if (d.weapon === 'scythe') { stick(1.15, 0.04); vine(g, [[0, 0, 1.1], [-0.25, 0, 1.2], [-0.5, 0, 1.1], [-0.68, 0, 0.88], [-0.76, 0, 0.62]], 0.1, 0.012, A, 0, o); add(g, 'gem', [0.09], B, [0, 0, 1.12], o); tip = 1.2; }
  if (d.weapon === 'staff') { vine(g, [[0, 0, -0.1], [0.04, 0, 0.3], [-0.04, 0, 0.65], [0.05, 0, 0.95], [0.2, 0, 1.05], [0.24, 0, 0.9]], 0.05, 0.025, B, 0, o); vine(g, [[0.02, 0, 0.9], [-0.12, 0, 1.02], [-0.08, 0, 1.18], [0.06, 0, 1.2]], 0.035, 0.012, B, 0, o); add(g, 'sph', [0.1, 12], m.glow ? A : 0x5cffd8, [0.06, 0, 1.06], { glow: 1 }); tip = 1.05; }
  if (d.made === 'thorn') for (let i = 0; i < 6; i++) add(g, 'cone', [0.025, 0.14, 4], 0xd9ccb0, [Math.sin(i * 2.4) * 0.07, Math.cos(i * 2.4) * 0.07, tip * (0.3 + i * 0.12)], { rot: [Math.cos(i * 2.4) * 1.2, 0, -Math.sin(i * 2.4) * 1.2] });
  if (d.made === 'pixel') bits(g, 9, i => [Math.sin(i * 2.4) * 0.1, Math.cos(i * 2.4) * 0.1, tip * (0.2 + i * 0.09)], 0.05);
  if (d.made === 'shadow') for (let i = 0; i < 4; i++) add(g, 'sph', [0.028, 6], 0xb48cff, [Math.sin(i * 1.7) * 0.1, Math.cos(i * 1.7) * 0.1, tip * (0.35 + i * 0.2)], { glow: 1 });
  if (d.power !== 'none') { add(g, 'gem', [0.075, 1], MAGIC[d.power], [0, 0.07, tip * 0.55], { glow: 1 }); for (let i = 0; i < 3; i++) add(g, 'gem', [0.035], MAGIC[d.power], [Math.sin(i * 2.1) * 0.13, Math.cos(i * 2.1) * 0.13, tip * (0.7 + i * 0.12)], { glow: 1 }); }
  return g;
}
export const weaponColor = d => MAGIC[d.power] || MADE_OF[d.made].colors[0];

// ------------------------------------------------------------------ heroes ---
function hero(d, scarf) {
  const m = start(), { p } = m, A = d.color, B = d.color2, robe = d.coat === 'robe', big = d.coat === 'puffy' ? 1.15 : 1;
  legs(p, { trouser: darker(B, 0.8), boot: 0x6b4526, curl: d.coat === 'tunic' });
  if (['tunic', 'bark', 'rags'].includes(d.coat)) add(p.body, 'cyl', [0.19, 0.3, 0.42, 18], A, [0, 0.5, 0]);
  if (robe) { add(p.body, 'cyl', [0.18, 0.36, 0.6, 20], A, [0, 0.42, 0]); add(p.body, 'cyl', [0.365, 0.37, 0.06, 20], B, [0, 0.14, 0]); }
  if (d.coat === 'armour') { add(p.body, 'box', [0.5, 0.42, 0.42, 0.1], A, [0, 0.52, 0]); add(p.body, 'box', [0.51, 0.06, 0.43, 0.02], B, [0, 0.42, 0]); for (const s of SIDES) { add(p.body, 'dome', [0.16], A, [s * 0.3, 0.66, 0]); add(p.body, 'cone', [0.06, 0.15, 5], B, [s * 0.36, 0.82, 0], { rot: [0, 0, -s * 0.5] }); } }
  if (d.coat === 'puffy') for (let i = 0; i < 3; i++) add(p.body, 'tor', [0.2 - i * 0.02, 0.12], i % 2 ? B : A, [0, 0.38 + i * 0.13, 0], { rot: [Math.PI / 2, 0, 0] });
  if (d.coat === 'skirt') { add(p.body, 'cyl', [0.18, 0.21, 0.26, 18], A, [0, 0.58, 0]); add(p.body, 'cone', [0.42, 0.3, 20], B, [0, 0.42, 0]); for (let i = 0; i < 10; i++) { const a = i * 0.628; add(p.body, 'sph', [0.05, 8], A, [Math.sin(a) * 0.4, 0.28, Math.cos(a) * 0.4]); } }
  if (d.coat === 'bark') { for (let i = 0; i < 9; i++) { const a = i * 0.698, r = 0.29; vine(p.body, [[Math.sin(a) * r, 0.28, Math.cos(a) * r], [Math.sin(a + 0.25) * 0.27, 0.45, Math.cos(a + 0.25) * 0.27], [Math.sin(a) * 0.21, 0.68, Math.cos(a) * 0.21]], 0.05, 0.03, i % 2 ? BARK : BARK2); } for (const s of SIDES) for (let i = 0; i < 3; i++) add(p.body, 'cone', [0.04, 0.24 - i * 0.04, 5], BONE, [s * (0.24 + i * 0.07), 0.78 - i * 0.05, 0], { rot: [0, 0, -s * (0.3 + i * 0.35)] }); }
  if (d.coat === 'rags') for (let i = 0; i < 16; i++) { const a = i * 0.3927, r = 0.29; add(p.body, 'cone', [0.075, 0.26 + (i * 7 % 5) * 0.035, 4], i % 3 ? darker(A, i % 2 ? 0.7 : 0.9) : B, [Math.sin(a) * r, 0.24, Math.cos(a) * r], { rot: [Math.PI, a, 0], scale: [1, 1, 0.4] }); }
  const front = y => robe ? 0.36 - (y - 0.12) * 0.3 : d.coat === 'armour' ? 0.215 : d.coat === 'puffy' ? 0.31 : d.coat === 'skirt' ? 0.21 : 0.3 - (y - 0.29) * 0.262;
  if (d.pattern === 'stripes' && d.coat !== 'puffy') for (const y of [0.45, 0.56]) { const r = front(y) + 0.008; if (d.coat === 'armour') add(p.body, 'box', [0.515, 0.05, 0.435, 0.02], WHITE, [0, y + 0.08, 0]); else add(p.body, 'cyl', [r - 0.012, r, 0.05, 20], WHITE, [0, y, 0]); }
  if (d.pattern === 'spots') for (const [x, y] of [[-0.1, 0.4], [0.09, 0.48], [-0.06, 0.58], [0.13, 0.36]]) add(p.body, 'sph', [0.045, 10], WHITE, [x, y, Math.sqrt(Math.max(0.01, front(y) ** 2 - x * x * (d.coat === 'armour' ? 0 : 1)))], { scale: [1, 1, 0.4] });
  if (d.pattern === 'star') star(pivot(p.body, 0, 0.52, front(0.52) + 0.02), 0.11, GOLD);
  if (d.pattern === 'glitch') bits(p.body, 13, i => { const y = 0.34 + i * 0.022, a = (i * 2.4) % 1.8 - 0.9; return [Math.sin(a) * (front(y) + 0.01), y, Math.cos(a) * (front(y) + 0.01)]; }, 0.055);
  if (d.pattern === 'buttons') for (const y of [0.38, 0.48, 0.58]) add(p.body, 'sph', [0.034, 8], GOLD, [0, y, front(y) + 0.01]);
  if (d.pattern === 'veins') for (let i = 0; i < 5; i++) { const x = -0.14 + i * 0.07; vine(p.body, [0.34, 0.42, 0.5, 0.6].map((y, j) => { const X = x + Math.sin(i * 2 + j * 1.7) * 0.03; return [X, y, Math.sqrt(Math.max(0.01, front(y) ** 2 - (d.coat === 'armour' ? 0 : X * X))) + 0.006]; }), 0.013, 0.008, SAP, 0, { glow: 1 }); }
  if (d.pattern === 'bones') { for (const y of [0.4, 0.48, 0.56]) for (const s of SIDES) { const at = x => Math.sqrt(Math.max(0.01, front(y) ** 2 - (d.coat === 'armour' ? 0 : x * x))) + 0.012; vine(p.body, [[s * 0.02, y + 0.02, at(0.02)], [s * 0.1, y + 0.02, at(0.1)], [s * 0.17, y - 0.02, at(0.17)]], 0.02, 0.014, BONE); } add(p.body, 'box', [0.035, 0.24, 0.03], BONE, [0, 0.49, front(0.45) + 0.008]); }
  arms(p, { sleeve: A, cuff: B, hand: d.skin, big });
  // The scarf is always orange for the first elf and blue for the second, so you can tell who is who.
  add(p.body, 'tor', [0.17, 0.075], scarf, [0, 0.72, 0.01], { rot: [Math.PI / 2, 0, 0] }); add(p.body, 'box', [0.1, 0.24, 0.06, 0.02], scarf, [0.11, 0.6, 0.25], { rot: [-0.2, 0, 0.15] });
  p.cape = pivot(p.body, 0, 0.7, -0.14);
  if (d.back === 'cape') add(p.cape, 'box', [0.46, 0.5, 0.05, 0.02], B, [0, -0.22, -0.14], { rot: [0.3, 0, 0] });
  if (d.back === 'pixel') for (const s of SIDES) for (let i = 0; i < 9; i++) add(p.cape, 'raw', [0.13, 0.13, 0.05], [CYAN, PINK, 0x7a5cff][i % 3], [s * (0.16 + i % 3 * 0.15), 0.22 - Math.floor(i / 3) * 0.15 + i % 3 * 0.07, -0.17 - i % 3 * 0.03], { glow: 0.8 });
  if (d.back === 'bag') { add(p.cape, 'box', [0.36, 0.38, 0.2, 0.08], B, [0, -0.12, -0.18]); add(p.cape, 'box', [0.24, 0.14, 0.06, 0.03], A, [0, -0.18, -0.29]); }
  if (d.back === 'jet') for (const s of SIDES) { add(p.cape, 'cap', [0.09, 0.26], 0xa9b2c2, [s * 0.11, -0.1, -0.2]); add(p.cape, 'cone', [0.09, 0.14, 10], RED, [s * 0.11, 0.16, -0.2]); add(p.cape, 'cone', [0.07, 0.24, 8], 0xffa02c, [s * 0.11, -0.4, -0.2], { rot: [Math.PI, 0, 0], glow: 1 }); }
  if (d.back === 'tendrils') for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2); vine(p.cape, curl(s * 0.06, 0, -0.1, s * (0.4 + k * 0.12), -0.12, 0.62 - k * 0.42), 0.055, 0.014, k % 2 ? BARK2 : BARK, 2); }
  if (d.back === 'bone') for (const s of SIDES) for (let i = 0; i < 4; i++) { const a = 1.15 - i * 0.45, l = 0.75 - i * 0.1; vine(p.cape, [[s * 0.06, 0, -0.12], [s * Math.cos(a) * l * 0.55, Math.sin(a) * l * 0.55 + 0.07, -0.16], [s * Math.cos(a) * l, Math.sin(a) * l, -0.12]], 0.035, 0.01, BONE); }
  if (['angel', 'bat'].includes(d.back)) for (const s of SIDES) wing(pivot(p.cape, s * 0.06, 0, -0.12), s, d.back === 'bat', d.back === 'bat' ? B : WHITE, d.back === 'bat' ? 0.66 : 0.95);
  p.head = pivot(p.body, 0, 1.02, 0.02); add(p.head, 'sph', [0.33, 22], d.skin, [0, 0, 0], { scale: [1, 0.94, 0.95] });
  face(p.head, 0.295, { y: -0.01, gap: 0.125, r: 0.075, cross: ['cross', 'glow'].includes(d.face) ? -0.5 : 0, mouth: ['beard', 'mask', 'stitched'].includes(d.face) ? '' : 'smile', cheeks: !['mask', 'glow', 'stitched'].includes(d.face) }); add(p.head, 'sph', [d.face === 'nose' ? 0.085 : 0.04, 12], d.face === 'nose' ? RED : darker(d.skin, 0.85), [0, -0.06, 0.33], { glow: d.face === 'nose' ? 1 : 0 });
  if (d.face === 'glow') for (const s of SIDES) { add(p.head, 'sph', [0.09, 12], PIT, [s * 0.125, 0, 0.3], { scale: [1, 1.15, 0.5] }); add(p.head, 'sph', [0.05, 10], 0x5cffd8, [s * 0.125, 0, 0.338], { scale: [1, 1.2, 0.5], glow: 1 }); }
  if (d.face === 'stitched') { vine(p.head, [[-0.13, -0.13, 0.29], [0, -0.15, 0.315], [0.13, -0.12, 0.29]], 0.012, 0.012, PIT); for (let i = -2; i <= 2; i++) add(p.head, 'box', [0.014, 0.075, 0.02], PIT, [i * 0.055, -0.14 + Math.abs(i) * 0.008, 0.318 - i * i * 0.006]); vine(p.head, [[0.2, 0.19, 0.2], [0.22, 0.08, 0.24], [0.2, -0.03, 0.255]], 0.01, 0.01, MEAT); for (let i = 0; i < 3; i++) add(p.head, 'box', [0.07, 0.012, 0.02], PIT, [0.215, 0.14 - i * 0.07, 0.235 + i * 0.012]); }
  if (d.face === 'glasses') { for (const s of SIDES) add(p.head, 'box', [0.2, 0.15, 0.05, 0.04], INK, [s * 0.125, 0, 0.35]); add(p.head, 'box', [0.62, 0.035, 0.04], INK, [0, 0.03, 0.31]); }
  if (d.face === 'beard') { for (const [x, y, r] of [[0, -0.22, 0.15], [-0.15, -0.15, 0.12], [0.15, -0.15, 0.12], [0, -0.35, 0.1]]) add(p.head, 'sph', [r, 12], WHITE, [x, y, 0.2]); }
  if (d.face === 'visor') { add(p.head, 'box', [0.56, 0.2, 0.2, 0.06], INK, [0, 0.01, 0.24]); add(p.head, 'raw', [0.48, 0.11, 0.02], CYAN, [0, 0.01, 0.35], { glow: 1 }); for (const s of SIDES) add(p.head, 'raw', [0.07, 0.11, 0.025], PINK, [s * 0.1, 0.01, 0.352], { glow: 1 }); }
  if (d.face === 'mask') { add(p.head, 'dome', [0.355, 1.42], INK, [0, -0.02, 0.02], { rot: [Math.PI, 0, 0] }); add(p.head, 'tor', [0.325, 0.035], RED, [0, 0.13, 0], { rot: [Math.PI / 2, 0, 0] }); }
  if (d.hat !== 'bunny') for (const s of SIDES) add(p.head, 'cone', [0.085, 0.3, 10], d.skin, [s * 0.4, 0, 0], { rot: [0, 0, -s * 1.3], scale: [1, 1, 0.55] });
  hats(p, d.hat, A, B);
  p.sword = pivot(p.armR, -0.02, -0.31, 0); p.sword.add(weaponModel(d)); p.sword.rotation.x = -0.9;
  return sized(m, 1.12);
}
function hats(p, hat, A, B) {
  const h = p.head, cap = c => add(h, 'dome', [0.365, 1.6], c, [0, 0.03, -0.035], { rot: [-0.45, 0, 0] });
  if (hat === 'hood') { cap(A); add(h, 'cone', [0.2, 0.34], A, [0, 0.38, -0.16], { rot: [-0.6, 0, 0] }); add(h, 'sph', [0.08, 12], GOLD, [0, 0.52, -0.28]); }
  if (hat === 'santa') { cap(A); santaHat(p, 0.2, 1.25, A); }
  if (hat === 'witch') { add(h, 'cyl', [0.5, 0.5, 0.04, 24], A, [0, 0.2, -0.03], { rot: [-0.15, 0, 0] }); add(h, 'cone', [0.3, 0.5, 18], A, [0, 0.46, -0.07], { rot: [-0.15, 0, 0] }); add(h, 'cone', [0.13, 0.32, 12], A, [0.07, 0.74, -0.14], { rot: [-0.3, 0, -0.6] }); add(h, 'cyl', [0.28, 0.3, 0.08, 20], B, [0, 0.27, -0.04], { rot: [-0.15, 0, 0] }); star(pivot(h, 0, 0.3, 0.26), 0.09, GOLD); }
  if (hat === 'top') { add(h, 'cyl', [0.42, 0.42, 0.04, 22], INK, [0, 0.22, -0.03], { rot: [-0.12, 0, 0] }); add(h, 'cyl', [0.28, 0.26, 0.42, 20], INK, [0, 0.44, -0.06], { rot: [-0.12, 0, 0] }); add(h, 'cyl', [0.275, 0.275, 0.09, 20], A, [0, 0.29, -0.04], { rot: [-0.12, 0, 0] }); }
  if (hat === 'crown') { cap(A); crown(pivot(h, 0, 0.28, -0.02), 0.27); }
  if (hat === 'viking') { add(h, 'dome', [0.36, 1.5], 0xa9b2c2, [0, 0.05, -0.02], { rot: [-0.3, 0, 0] }); add(h, 'tor', [0.33, 0.045], GOLD, [0, 0.13, 0], { rot: [Math.PI / 2 - 0.25, 0, 0] }); for (const s of SIDES) vine(h, [[s * 0.28, 0.22, 0], [s * 0.45, 0.28, 0], [s * 0.53, 0.42, 0.02], [s * 0.5, 0.58, 0.04]], 0.075, 0.015, BONE); }
  if (hat === 'antlers') { cap(A); antlers(pivot(h, 0, 0.24, -0.05), 0.9); }
  if (hat === 'bunny') { cap(A); for (const s of SIDES) { add(h, 'cap', [0.08, 0.36], A, [s * 0.15, 0.56, -0.08], { rot: [0, 0, -s * 0.2] }); add(h, 'cap', [0.045, 0.28], 0xffb0c8, [s * 0.15, 0.56, -0.03], { rot: [0, 0, -s * 0.2] }); } }
  if (hat === 'pumpkin') { for (let i = 0; i < 8; i++) { const a = i * 0.785; add(h, 'sph', [0.2, 12], i % 2 ? 0xff8a1f : 0xf07818, [Math.sin(a) * 0.19, 0.26, Math.cos(a) * 0.19 - 0.05], { scale: [1, 0.85, 1] }); } add(h, 'cyl', [0.04, 0.06, 0.18, 8], 0x3f7a2c, [0, 0.48, -0.05], { rot: [0, 0, 0.3] }); }
  if (hat === 'skull') { add(h, 'dome', [0.385, 1.6], BONE, [0, 0.05, -0.02], { rot: [-0.32, 0, 0] }); for (const s of SIDES) { add(h, 'sph', [0.095, 12], PIT, [s * 0.13, 0.27, 0.235], { scale: [1, 1.1, 0.5], rot: [-0.7, 0, 0] }); add(h, 'sph', [0.028, 8], SAP, [s * 0.13, 0.275, 0.28], { glow: 1 }); } for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.24; add(h, 'cone', [0.034, 0.11, 5], BONE, [Math.sin(a) * 0.35, 0.115, Math.cos(a) * 0.35], { rot: [Math.PI, 0, 0] }); } }
  if (hat === 'thorns') { cap(A); for (const k of [0, 1.6]) vine(h, Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 6.283; return [Math.sin(a) * 0.35, 0.17 + Math.sin(a * 3 + k) * 0.045, Math.cos(a) * 0.35 - 0.02]; }), 0.04, 0.04, k ? BARK2 : BARK, 2); for (let i = 0; i < 9; i++) { const a = i * 0.698; add(h, 'cone', [0.03, 0.26 + i % 2 * 0.1, 5], BARK2, [Math.sin(a) * 0.35, 0.33, Math.cos(a) * 0.35 - 0.02], { rot: [Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35] }); } add(h, 'gem', [0.06], SAP, [0, 0.2, 0.37], { glow: 1 }); }
  if (hat === 'hooded') { const c = darker(A, 0.35); add(h, 'dome', [0.4, 1.95], c, [0, 0.03, -0.05], { rot: [-0.62, 0, 0] }); add(h, 'cone', [0.24, 0.42, 12], c, [0, 0.36, -0.22], { rot: [-0.85, 0, 0] }); for (let i = 0; i < 9; i++) { const a = 1.9 + i * 0.31; add(h, 'cone', [0.09, 0.26 + i % 3 * 0.07, 4], c, [Math.sin(a) * 0.34, -0.24, Math.cos(a) * 0.34], { rot: [Math.PI, a, 0], scale: [1, 1, 0.5] }); } }
  if (hat === 'antenna') { cap(A); antenna(pivot(h, 0, 0.36, -0.08), 0.32); }
  if (hat === 'hair') cap(A); if (hat === 'hair') for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.06 + (i % 5) * 0.055; add(h, 'cone', [0.09, 0.32, 6], i % 3 ? A : B, [Math.sin(a) * r, 0.32 - r * 0.35, Math.cos(a) * r - 0.07], { rot: [Math.cos(a) * r * 3 - 0.2, 0, -Math.sin(a) * r * 3] }); }
}
const antenna = (g, l) => { for (const s of SIDES) { add(g, 'cyl', [0.018, 0.022, l, 7], 0x8fa3c4, [s * l * 0.32, l * 0.45, 0], { rot: [0, 0, -s * 0.6] }); add(g, 'raw', [0.09, 0.09, 0.09], s < 0 ? CYAN : PINK, [s * l * 0.62, l * 0.9, 0], { glow: 1 }); } add(g, 'dome', [0.12], 0x55657a, [0, -0.03, 0]); };
const crown = (g, r) => { add(g, 'cyl', [r, r * 0.95, 0.12, 20], GOLD, [0, 0, 0]); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; add(g, 'cone', [r * 0.2, r * 0.65, 5], GOLD, [Math.sin(a) * r * 0.92, 0.12, Math.cos(a) * r * 0.92]); add(g, 'sph', [r * 0.12, 7], [RED, 0x4dc3ff, 0x4be07a][i % 3], [Math.sin(a) * r, 0, Math.cos(a) * r], { glow: 1 }); } };
const antlers = (g, k) => { for (const s of SIDES) { vine(g, [[s * 0.08 * k, 0, 0], [s * 0.22 * k, 0.2 * k, 0], [s * 0.24 * k, 0.42 * k, 0], [s * 0.38 * k, 0.58 * k, 0]], 0.045 * k, 0.018, 0x8a5a34); vine(g, [[s * 0.22 * k, 0.2 * k, 0], [s * 0.4 * k, 0.28 * k, 0.03], [s * 0.46 * k, 0.4 * k, 0.03]], 0.035 * k, 0.014, 0x8a5a34); } };
const wing = (g, s, bat, c, r) => { if (bat) { for (let i = 0; i < 4; i++) { const a = 1.2 - i * 0.5, l = r * [1, 1.05, 0.9, 0.65][i]; vine(g, [[0, 0, 0], [s * Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.5 + 0.05, 0], [s * Math.cos(a) * l, Math.sin(a) * l, 0]], 0.028, 0.01, darker(c, 0.6)); if (i < 3) add(g, 'cone', [r * 0.25, l * 0.95, 3], c, [s * Math.cos(a - 0.24) * l * 0.5, Math.sin(a - 0.24) * l * 0.5, -0.01], { rot: [0, 0, (s > 0 ? a - 0.24 : Math.PI - a + 0.24) + Math.PI / 2], scale: [1, 1, 0.1] }); } } else for (let i = 0; i < 5; i++) { const a = 1.1 - i * 0.38, l = r * (1 - i * 0.13); add(g, 'sph', [l * 0.5, 12], i % 2 ? darker(c, 0.93) : c, [s * Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.5, -i * 0.012], { rot: [0, 0, s * a], scale: [1, 0.34, 0.2] }); } };

// -------------------------------------------------------------------- pets ---
// Four legs (a penguin has two), a big head, and a tail. A hat sits on "top".
const TOP = { cat: 0.19, dog: 0.19, bunny: 0.18, fox: 0.19, penguin: 0.2, deer: 0.19, dragon: 0.18 };
function pet(d) {
  const m = start(), { p } = m, A = d.color, B = d.color2, bird = d.animal === 'penguin', b = p.body; p.legs = [];
  if (bird) { add(b, 'sph', [0.24, 18], A, [0, 0.3, 0], { scale: [1, 1.15, 0.9] }); add(b, 'sph', [0.2, 16], B, [0, 0.27, 0.075], { scale: [0.9, 1.1, 0.8] }); for (const s of SIDES) { const l = pivot(b, s * 0.1, 0.08, 0.02); p.legs.push(l); add(l, 'box', [0.13, 0.05, 0.2, 0.025], 0xffa02c, [0, -0.05, 0.05]); const w = pivot(b, s * 0.22, 0.4, 0); p[s < 0 ? 'wingR' : 'wingL'] = w; add(w, 'sph', [0.13, 12], A, [s * 0.03, -0.1, 0], { scale: [0.35, 1.1, 0.7] }); } }
  else {
    add(b, 'sph', [0.2, 16], A, [0, 0.3, 0], { scale: [0.95, 0.95, 1.4] }); add(b, 'sph', [0.15, 14], B, [0, 0.25, 0.06], { scale: [0.9, 0.85, 1.4] }); if (d.animal === 'cat') for (const z of [-0.14, -0.03, 0.08]) add(b, 'tor', [0.165, 0.022, 3], darker(A, 0.72), [0, 0.325, z], { scale: [1.05, 1, 1] });
    for (const z of [0.17, -0.17]) for (const s of SIDES) { const l = pivot(b, s * 0.11, 0.2, z); p.legs.push(l); add(l, 'cap', [0.05, 0.1], A, [0, -0.09, 0]); add(l, 'sph', [0.06, 10], d.animal === 'deer' ? 0x4a3328 : B, [0, -0.16, 0.02], { scale: [1, 0.7, 1.2] }); }
    const t = p.tail = pivot(b, 0, 0.36, -0.26); if (d.animal === 'cat') { vine(t, [[0, 0, 0], [0, 0.1, -0.14], [0, 0.28, -0.17], [0, 0.4, -0.08]], 0.042, 0.03, A); add(t, 'sph', [0.045, 10], B, [0, 0.41, -0.07]); } if (d.animal === 'dog') { vine(t, [[0, 0, 0], [0, 0.12, -0.08], [0, 0.22, -0.05]], 0.045, 0.02, A); } if (['bunny', 'deer'].includes(d.animal)) add(t, 'sph', [d.animal === 'deer' ? 0.06 : 0.09, 12], B, [0, 0, -0.02]);
    if (d.animal === 'fox') { add(t, 'sph', [0.13, 14], A, [0, 0.05, -0.16], { scale: [0.8, 0.8, 1.6], rot: [0.5, 0, 0] }); add(t, 'sph', [0.09, 12], B, [0, 0.14, -0.33], { scale: [0.8, 0.8, 1.2], rot: [0.5, 0, 0] }); }
    if (d.animal === 'dragon') { vine(t, [[0, 0, 0], [0, -0.1, -0.16], [0, -0.1, -0.32], [0, 0.02, -0.42]], 0.07, 0.02, A); add(t, 'cone', [0.06, 0.12, 4], B, [0, 0.07, -0.44], {}); for (let i = 0; i < 4; i++) add(b, 'cone', [0.045, 0.12, 5], B, [0, 0.52 - Math.abs(i - 1.5) * 0.02, 0.16 - i * 0.12]); for (const s of SIDES) { const w = pivot(b, s * 0.12, 0.44, -0.02); p[s < 0 ? 'wingR' : 'wingL'] = w; vine(w, [[0, 0, 0], [s * 0.16, 0.16, -0.03], [s * 0.34, 0.2, -0.06]], 0.022, 0.012, darker(A, 0.75)); for (const [x, y, r, k] of [[0.1, 0.02, 0.1, 0.2], [0.2, 0.05, 0.095, 0], [0.29, 0.09, 0.075, -0.2]]) add(w, 'cone', [r, 0.24, 4], B, [s * x, y, -0.04], { rot: [Math.PI, 0, s * k], scale: [1, 1, 0.18] }); } }
  }
  const h = p.head = pivot(b, 0, bird ? 0.66 : 0.52, bird ? 0.02 : 0.24); add(h, 'sph', [0.21, 18], A, [0, 0, 0], { scale: [1.05, 0.95, 0.95] }); face(h, 0.185, { y: 0.025, gap: 0.085, r: 0.046, mouth: bird ? '' : 'smile' });
  if (bird) { add(h, 'sph', [0.17, 14], B, [0, -0.02, 0.055], { scale: [1.05, 0.9, 0.85] }); add(h, 'cone', [0.05, 0.13, 8], 0xffa02c, [0, -0.045, 0.24], { rot: [Math.PI / 2, 0, 0] }); }
  else { add(h, 'sph', [d.animal === 'dragon' || d.animal === 'dog' ? 0.1 : 0.075, 12], B, [0, -0.065, 0.165], { scale: [1.15, 0.75, 0.95] }); add(h, 'sph', [0.028, 8], { cat: 0xff7a9c, bunny: 0xff7a9c, deer: RED }[d.animal] || INK, [0, -0.035, d.animal === 'dog' || d.animal === 'dragon' ? 0.262 : 0.24], { glow: d.animal === 'deer' ? 1 : 0 }); }
  for (const s of SIDES) {
    if (['cat', 'fox'].includes(d.animal)) { add(h, 'cone', [0.085, 0.17, 4], A, [s * 0.125, 0.2, 0], { rot: [0, 0, -s * 0.25] }); add(h, 'cone', [0.045, 0.11, 4], d.animal === 'fox' ? INK : 0xffb0c8, [s * 0.125, 0.195, 0.035], { rot: [0, 0, -s * 0.25] }); } if (d.animal === 'cat') for (const k of [-1, 0, 1]) add(h, 'box', [0.13, 0.008, 0.008], WHITE, [s * 0.16, -0.06 + k * 0.022, 0.19], { rot: [0, s * 0.4, s * k * 0.18] });
    if (d.animal === 'dog') add(h, 'sph', [0.1, 12], darker(A, 0.7), [s * 0.2, 0, 0], { scale: [0.45, 1.25, 0.8], rot: [0, 0, s * 0.25] }); if (d.animal === 'bunny') { add(h, 'cap', [0.05, 0.22], A, [s * 0.09, 0.3, -0.03], { rot: [0, 0, -s * 0.18] }); add(h, 'cap', [0.027, 0.17], 0xffb0c8, [s * 0.09, 0.3, 0.012], { rot: [0, 0, -s * 0.18] }); }
    if (d.animal === 'deer') add(h, 'cone', [0.06, 0.17, 8], A, [s * 0.22, 0.06, -0.02], { rot: [0, 0, -s * 1.2], scale: [1, 1, 0.5] }); if (d.animal === 'dragon') add(h, 'cone', [0.04, 0.16, 6], B, [s * 0.11, 0.2, -0.05], { rot: [-0.4, 0, -s * 0.3] });
  }
  if (d.animal === 'deer' && d.wears !== 'antlers') antlers(pivot(h, 0, 0.14, -0.04), 0.38);
  const c = pivot(h, 0, TOP[d.animal], -0.01), g = pivot(c, 0, 0, 0); g.scale.setScalar(0.52); g.rotation.x = -0.1; const w = d.wears; if (w === 'santa') santaHat({ head: g }, 0, 1); if (w === 'elf') { add(g, 'cone', [0.27, 0.5, 14], 0x23a558, [0, 0.2, 0]); add(g, 'tor', [0.26, 0.06], RED, [0, -0.02, 0], { rot: [Math.PI / 2, 0, 0] }); add(g, 'sph', [0.08, 12], GOLD, [0, 0.48, 0]); } if (w === 'crown') crown(g, 0.24);
  if (w === 'party') { add(g, 'cone', [0.22, 0.55, 14], 0xff5fa8, [0, 0.22, 0]); for (let i = 0; i < 6; i++) add(g, 'sph', [0.04, 8], i % 2 ? GOLD : 0x4dc3ff, [Math.sin(i * 2.1) * (0.18 - i * 0.022), 0.03 + i * 0.07, Math.cos(i * 2.1) * (0.18 - i * 0.022)]); add(g, 'sph', [0.08, 10], WHITE, [0, 0.52, 0]); } if (w === 'top') { add(g, 'cyl', [0.36, 0.36, 0.04, 20], INK, [0, -0.02, 0]); add(g, 'cyl', [0.22, 0.2, 0.36, 18], INK, [0, 0.17, 0]); add(g, 'cyl', [0.215, 0.21, 0.08, 18], RED, [0, 0.05, 0]); } if (w === 'antlers') antlers(g, 1);
  if (w === 'witch') { add(g, 'cyl', [0.4, 0.4, 0.04, 20], 0x6a3fc0, [0, -0.02, 0]); add(g, 'cone', [0.23, 0.55, 16], 0x6a3fc0, [0, 0.25, 0]); add(g, 'cyl', [0.225, 0.235, 0.07, 18], GOLD, [0, 0.03, 0]); } if (w === 'bow') { for (const s of SIDES) add(g, 'cone', [0.14, 0.26, 10], 0xff5fa8, [s * 0.13, 0.04, 0.08], { rot: [0, 0, s * Math.PI / 2], scale: [1, 1, 0.55] }); add(g, 'sph', [0.075, 10], 0xff9fc8, [0, 0.04, 0.1]); }
  const n = pivot(b, 0, bird ? 0.5 : 0.4, bird ? 0.02 : 0.16), r = bird ? 0.19 : 0.145; if (!bird) n.rotation.x = 0.55; if (d.neck !== 'none') add(n, 'tor', [r, d.neck === 'scarf' ? 0.05 : 0.022], d.neck === 'lights' ? 0x1f7a3c : RED, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] }); if (d.neck === 'bell') add(n, 'sph', [0.05, 12], GOLD, [0, -0.05, r + 0.03]); if (d.neck === 'scarf') add(n, 'box', [0.09, 0.2, 0.04, 0.02], RED, [0.08, -0.12, r + 0.02]);
  if (d.neck === 'lights') for (let i = 0; i < 9; i++) add(n, 'sph', [0.03, 8], [0xff4b5c, 0xffd23c, 0x4be07a, 0x4da6ff][i % 4], [Math.sin(i * 0.698) * (r + 0.02), 0, Math.cos(i * 0.698) * (r + 0.02)], { glow: 1 });
  return m;
}
export const petDesign = d => copyOf('my-pet:' + ['animal', 'wears', 'neck', 'color', 'color2'].map(k => d[k]).join(), () => pet(d));

// ---------------------------------------------------------------- monsters ---
// How big each body is: the middle (c), half its width, height and depth (w, h, d).
const BODY = { pixel: { c: 0.36, w: 0.36, h: 0.36, d: 0.3 }, round: { c: 0.38, w: 0.4, h: 0.38, d: 0.37 }, tall: { c: 0.52, w: 0.27, h: 0.52, d: 0.26 }, box: { c: 0.34, w: 0.35, h: 0.34, d: 0.33 }, tree: { c: 0.42, w: 0.44, h: 0.6, d: 0.4 }, bug: { c: 0.28, w: 0.36, h: 0.27, d: 0.52 }, ghost: { c: 0.46, w: 0.36, h: 0.46, d: 0.34 }, bones: { c: 0.42, w: 0.28, h: 0.42, d: 0.2 }, snow: { c: 0.46, w: 0.36, h: 0.5, d: 0.35 }, knot: { c: 0.4, w: 0.4, h: 0.38, d: 0.36 }, shade: { c: 0.5, w: 0.34, h: 0.52, d: 0.32 } };
const LIFT = { feet: 0.24, four: 0.36, spider: 0.34, wheels: 0.24, slime: 0.04, float: 0.3, roots: 0.2 };
function monster(d) {
  const m = start(), { p } = m, A = d.color, B = d.color2, q = BODY[d.body], up = LIFT[d.legs], y = up + q.c, g = p.body;
  // a spot on the outside of the body: a goes round, k goes from -1 (bottom) to 1 (top)
  const on = (a, k, out = 1) => { const r = d.body === 'tree' || d.body === 'shade' ? (1 - k) * 0.5 + 0.15 : ['box', 'pixel'].includes(d.body) ? Math.min(1.25, 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)))) * (Math.abs(k) > 0.95 ? 0.8 : 1) : d.body === 'tall' || d.body === 'ghost' ? Math.min(1, Math.sqrt(1 - k * k) * 1.35) : Math.sqrt(1 - k * k); return [Math.sin(a) * q.w * r * out, y + k * q.h * out, Math.cos(a) * q.d * r * out]; };
  if (d.body === 'round') add(g, 'sph', [1, 20], A, [0, y, 0], { scale: [q.w, q.h, q.d] });
  if (d.body === 'tall') add(g, 'cap', [0.27, 0.5], A, [0, y, 0]);
  if (d.body === 'box') { add(g, 'box', [0.7, 0.68, 0.66, 0.07], A, [0, y, 0]); add(g, 'box', [0.14, 0.7, 0.68, 0.02], B, [0, y, 0]); add(g, 'box', [0.72, 0.13, 0.68, 0.02], B, [0, y + 0.24, 0]); }
  // Built out of blocks. Two rows have slipped to the side, and some blocks have come loose.
  if (d.body === 'pixel') { for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (r % 4 || c % 4) add(g, 'raw', [0.145, 0.145, 0.56], (r * 7 + c * 3) % 5 ? (r + c) % 2 ? A : darker(A, 0.88) : B, [(c - 2) * 0.146 + (r === 1 ? 0.07 : r === 3 ? -0.05 : 0), y + (r - 2) * 0.146, 0]); bits(g, 6, i => [(i % 2 ? 1 : -1) * (0.46 + i * 0.02), y - 0.25 + i * 0.11, i % 3 * 0.12 - 0.1], 0.08); }
  if (d.body === 'tree') for (let i = 0; i < 3; i++) { add(g, 'cone', [0.5 - i * 0.11, 0.56, 14], i % 2 ? darker(A, 0.88) : A, [0, up + 0.26 + i * 0.3, 0]); for (let k = 0; k < 6; k++) { const a = k * 1.05 + i; add(g, 'sph', [0.055, 8], k % 2 ? B : GOLD, [Math.sin(a) * (0.42 - i * 0.1), up + 0.1 + i * 0.3, Math.cos(a) * (0.42 - i * 0.1)]); } }
  if (d.body === 'bug') { add(g, 'sph', [1, 18], A, [0, y, -0.14], { scale: [q.w, q.h, 0.38] }); add(g, 'sph', [1, 16], darker(A, 0.85), [0, y + 0.02, 0.24], { scale: [0.27, 0.23, 0.26] }); }
  if (d.body === 'ghost') { add(g, 'dome', [0.36, 1.57], A, [0, y + 0.1, 0], { scale: [1, 1, 0.95] }); add(g, 'cyl', [0.36, 0.38, 0.5, 18], A, [0, y - 0.14, 0], { scale: [1, 1, 0.95] }); for (let i = 0; i < 8; i++) { const a = i * 0.785; add(g, 'cone', [0.14, 0.28, 7], i % 2 ? A : B, [Math.sin(a) * 0.27, y - 0.46, Math.cos(a) * 0.26], { rot: [Math.PI, 0, 0] }); } }
  if (d.body === 'bones') { vine(g, [[0, y - 0.42, -0.04], [0, y - 0.1, -0.09], [0, y + 0.2, -0.05], [0, y + 0.44, 0]], 0.065, 0.06, BONE); for (let i = 0; i < 4; i++) for (const s of SIDES) vine(g, [[0, y + 0.3 - i * 0.14, -0.08], [s * 0.26, y + 0.26 - i * 0.14, 0], [s * 0.22, y + 0.2 - i * 0.14, 0.15], [s * 0.05, y + 0.18 - i * 0.14, 0.2]], 0.04, 0.022, BONE); add(g, 'gem', [0.13, 1], A, [0, y + 0.05, 0.03], { glow: 1 }); add(g, 'sph', [0.17, 10], BONE, [0, y - 0.38, 0], { scale: [1.2, 0.6, 0.8] }); }
  if (d.body === 'snow') { add(g, 'sph', [0.36, 18], A, [0, up + 0.32, 0], { scale: [1, 0.92, 1] }); add(g, 'sph', [0.27, 16], A, [0, up + 0.76, 0]); add(g, 'tor', [0.22, 0.06], B, [0, up + 0.58, 0], { rot: [Math.PI / 2, 0, 0] }); }
  if (d.body === 'knot') { add(g, 'sph', [0.27, 14], darker(A, 0.4), [0, y, 0]); add(g, 'gem', [0.16, 1], B, [0, y, 0.17], { glow: 1 }); for (let i = 0; i < 13; i++) { const a = i * 2.4, t = i * 0.5, r = 0.34; vine(g, Array.from({ length: 9 }, (_, j) => { const w = a + j * 0.62, k = Math.sin(t + j * 0.55) * 0.92, c = Math.sqrt(1 - k * k); return [Math.sin(w) * c * r, y + k * r, Math.cos(w) * c * r]; }), 0.075 - i % 3 * 0.014, 0.04, [A, darker(A, 0.75), darker(A, 1.25)][i % 3], i % 4 ? 0 : 3); } }
  if (d.body === 'shade') { add(g, 'cone', [0.4, 1.05, 14], darker(A, 0.8), [0, y, 0]); for (let i = 0; i < 18; i++) { const a = i * 0.349, h = (i * 37 % 10) / 10, x = Math.sin(a), z = Math.cos(a); vine(g, [[x * 0.08, y + 0.46, z * 0.08], [x * 0.24, y + 0.05, z * 0.24], [x * (0.4 + h * 0.08), y - 0.42, z * (0.4 + h * 0.08)], [x * (0.44 + h * 0.12), y - 0.56 - h * 0.14, z * (0.44 + h * 0.12)]], 0.06, 0.012, i % 3 ? A : B); } }
  if (d.body !== 'bones') {
    if (d.skin === 'glitch') bits(g, 20, i => on(i * 2.4 + 0.4, -0.7 + i * 0.07, 1.02), 0.085);
    if (d.skin === 'veins') for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.35; vine(g, Array.from({ length: 6 }, (_, j) => on(a + Math.sin(j * 1.6 + i) * 0.22, -0.75 + j * 0.28, d.body === 'knot' ? 1.06 : 1.01)), 0.017, 0.009, B, 0, { glow: 1 }); }
    if (d.skin === 'vines') for (let i = 0; i < 4; i++) vine(g, Array.from({ length: 13 }, (_, j) => on(i * 1.6 + j * 0.42, -0.8 + j * 0.125, 1.03)), 0.045, 0.02, i % 2 ? BARK : 0x3f4a34, 2);
    if (d.skin === 'spots') for (let i = 0; i < 13; i++) add(g, 'sph', [0.05 + i % 3 * 0.02, 10], B, on(i * 2.4 + 0.5, -0.6 + i * 0.105), { scale: [1, 1, 1] });
    if (d.skin === 'warts') for (let i = 0; i < 11; i++) add(g, 'sph', [0.045 + i % 3 * 0.018, 9], B, on(i * 2.4 + 0.9, -0.5 + i * 0.12), { glow: 1 });
    if (d.skin === 'fur') for (let i = 0; i < 44; i++) { const k = -0.8 + i * 0.037, a = i * 2.4; if (Math.cos(a) > 0.6 && k > -0.3 && d.head === 'none') continue; add(g, 'cone', [0.055, 0.2, 4], i % 3 ? A : B, on(a, k, 1.04), { rot: [Math.PI / 2 + Math.cos(a) * 0.9, 0, -Math.sin(a) * 1.4] }); }
    if (d.skin === 'stripes') for (const k of [-0.45, 0, 0.45]) { const pts = Array.from({ length: 13 }, (_, i) => on(i / 12 * 6.283, k, 1.0)); vine(g, pts, 0.04, 0.04, B); }
  }
  // the head, or a face on the front of the body
  const headed = d.head !== 'none', top = d.body === 'snow' ? up + 1.02 : d.body === 'bug' ? y + 0.12 : y + q.h * 0.92, H = p.head = headed ? pivot(g, 0, top + (d.body === 'bug' ? 0.12 : 0.17), d.body === 'bug' ? 0.46 : 0.04) : pivot(g, 0, d.body === 'snow' ? up + 0.78 : d.body === 'tree' ? y + 0.02 : y + q.h * (d.body === 'bones' ? 0.95 : 0.22), 0);
  let z = headed ? 0.26 : { snow: 0.25, bug: 0.47, tree: 0.33, bones: 0.2 }[d.body] ?? q.d * 0.97, crownAt = headed ? 0.24 : d.body === 'bug' ? 0.16 : top - H.position.y, wide = headed ? 0.27 : d.body === 'snow' ? 0.25 : d.body === 'tree' ? 0.12 : q.w * 0.8;
  if (d.head === 'ball') add(H, 'sph', [0.3, 20], A, [0, 0, 0], { scale: [1.05, 0.95, 0.95] });
  if (d.head === 'screen') { add(H, 'box', [0.66, 0.5, 0.42, 0.07], 0xb9c2d0, [0, 0.02, 0]); add(H, 'box', [0.56, 0.4, 0.04, 0.03], 0x0c2a36, [0, 0.02, 0.21]); for (let i = 0; i < 4; i++) add(H, 'raw', [0.14 + i * 37 % 4 * 0.05, 0.018, 0.01], i % 2 ? PINK : CYAN, [-0.14 + i * 0.07, 0.17 - i * 0.1, 0.236], { glow: 1 }); }
  if (d.head === 'cube') add(H, 'box', [0.56, 0.5, 0.52, 0.07], A);
  if (d.head === 'skull') { add(H, 'sph', [0.29, 18], BONE, [0, 0.04, 0]); add(H, 'box', [0.32, 0.18, 0.26, 0.05], BONE, [0, -0.19, 0.08]); for (const s of SIDES) add(H, 'sph', [0.1, 12], PIT, [s * 0.115, 0.03, 0.23], { scale: [1, 1.1, 0.5] }); }
  if (d.head === 'pumpkin') { for (let i = 0; i < 8; i++) { const a = i * 0.785; add(H, 'sph', [0.19, 12], i % 2 ? B : darker(B, 0.88), [Math.sin(a) * 0.15, 0, Math.cos(a) * 0.13], { scale: [1, 1.35, 1] }); } add(H, 'cyl', [0.035, 0.05, 0.15, 7], 0x3f7a2c, [0, 0.29, 0], { rot: [0, 0, 0.3] }); z = 0.3; }
  if (d.head === 'long') { add(H, 'sph', [0.27, 18], A); p.jaw = pivot(H, 0, -0.1, 0.12); add(H, 'box', [0.3, 0.15, 0.46, 0.06], A, [0, -0.02, 0.34]); for (const s of SIDES) add(H, 'sph', [0.03, 7], PIT, [s * 0.08, 0.06, 0.55]); add(p.jaw, 'box', [0.27, 0.08, 0.42, 0.035], darker(A, 0.8), [0, -0.04, 0.2]); }
  if (d.head === 'moon') { add(H, 'sph', [0.3, 20], 0xcfc3a0, [0, 0, 0]); for (const v of [[[-0.2, 0.22, 0.13], [-0.12, 0.13, 0.26], [-0.19, 0.03, 0.25], [-0.13, -0.09, 0.265]], [[0.1, 0.28, 0.08], [0.16, 0.19, 0.18], [0.24, 0.13, 0.15]], [[0.2, -0.1, 0.22], [0.13, -0.2, 0.2], [0.17, -0.26, 0.07]]]) vine(H, v, 0.014, 0.006, PIT); for (const [x, q, r] of [[-0.2, -0.13, 0.05], [0.22, 0.02, 0.04], [0.02, 0.24, 0.05]]) add(H, 'sph', [r, 9], 0xa89a7a, [x, q, Math.sqrt(0.085 - x * x - q * q) + 0.0], { scale: [1, 1, 0.3] }); }
  if (d.head === 'plant') {                                // a snapping plant: two big leaves that shut like a trap
    vine(H, [[0, -0.26, -0.06], [0, -0.12, -0.16], [0, 0, -0.18]], 0.07, 0.06, 0x3f4a34); p.jaw = pivot(H, 0, -0.02, -0.16);
    for (const [q, k] of [[H, 1], [p.jaw, -1]]) { const o = pivot(q, 0, k > 0 ? 0.02 : 0, k > 0 ? -0.16 : 0); o.rotation.x = k * -0.42; add(o, 'sph', [0.3, 18], A, [0, k * 0.05, 0.27], { scale: [1.15, 0.36, 1] }); add(o, 'sph', [0.27, 16], 0xc2486a, [0, k * 0.015, 0.29], { scale: [1.12, 0.26, 1] }); for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.27; add(o, 'cone', [0.016, 0.19, 5], darker(A, 1.35), [Math.sin(a) * 0.34, -k * 0.06, 0.27 + Math.cos(a) * 0.3], { rot: [k > 0 ? Math.PI - 0.35 : 0.35, 0, k * Math.sin(a) * 0.3] }); } for (let i = 0; i < 5; i++) add(o, 'sph', [0.028, 7], B, [Math.sin(i * 2.4) * 0.17, k * 0.12, 0.27 + Math.cos(i * 2.4) * 0.15], { glow: 1 }); }
    z = 0.3;
  }
  eyes(H, d, z, wide, A); mouth(H, d, z, wide, p.jaw);
  // on top
  const K = p.crown = pivot(H, 0, crownAt, headed || d.body !== 'bug' ? -0.02 : 0.24);
  if (d.top === 'horns') for (const s of SIDES) vine(K, [[s * wide * 0.55, -0.08, 0], [s * (wide * 0.8 + 0.06), 0.08, 0], [s * (wide * 0.8 + 0.1), 0.26, 0.03], [s * (wide * 0.6 + 0.04), 0.4, 0.08]], 0.075, 0.014, BONE);
  if (d.top === 'antlers') antlers(K, 1); if (d.top === 'crown') crown(pivot(K, 0, 0.02, 0), 0.2); if (d.top === 'santa') { const o = { head: K }; santaHat(o, 0, 0.95, RED); }
  if (d.top === 'spikes') for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i * 0.022; add(K, 'cone', [0.055, 0.3 - i * 0.012, 5], i % 2 ? B : BONE, [Math.sin(a) * r * 1.2, 0.04 - r * 0.3, Math.cos(a) * r], { rot: [Math.cos(a) * r * 4, 0, -Math.sin(a) * r * 4] }); }
  if (d.top === 'mushroom') { add(K, 'dome', [0.42, 1.6], B, [0, 0, 0], { scale: [1, 0.7, 1] }); add(K, 'cyl', [0.41, 0.25, 0.06, 18], 0xf0e0c8, [0, -0.02, 0]); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.1 + i % 3 * 0.12; add(K, 'sph', [0.055, 9], WHITE, [Math.sin(a) * r, 0.28 - r * r * 1.1, Math.cos(a) * r], { scale: [1, 0.5, 1] }); } }
  if (d.top === 'antenna') antenna(pivot(K, 0, 0, 0), 0.42);
  if (d.top === 'twigs') for (const s of SIDES) { vine(K, [[s * wide * 0.4, -0.1, 0], [s * wide * 0.9, 0.12, -0.02], [s * wide * 0.8, 0.36, 0], [s * wide * 1.35, 0.6, 0.02]], 0.055, 0.01, BARK, 2); vine(K, [[s * wide * 0.9, 0.13, 0], [s * wide * 1.5, 0.22, 0.05], [s * wide * 1.6, 0.42, 0.05]], 0.035, 0.008, BARK2); vine(K, [[s * wide * 0.8, 0.36, 0], [s * wide * 0.3, 0.5, 0.03], [s * wide * 0.4, 0.66, 0.02]], 0.03, 0.008, BARK2); }
  if (d.top === 'candles') for (let i = 0; i < 5; i++) { const x = (i - 2) * wide * 0.42, l = 0.12 + (i * 3 % 5) * 0.04, q = -x * x * 0.8; add(K, 'cyl', [0.04, 0.05, l, 8], 0xd9ccb0, [x, q + l / 2 - 0.03, i % 2 * 0.09 - 0.03]); add(K, 'sph', [0.03, 7], 0xd9ccb0, [x + 0.04, q + 0.02, 0.05]); add(K, 'cone', [0.028, 0.11, 7], B, [x, q + l + 0.03, i % 2 * 0.09 - 0.03], { glow: 1 }); }
  if (d.top === 'flame') { p.flame = pivot(K, 0, 0, 0); for (const [r, h, c, x] of [[0.17, 0.5, 0xff5a1f, 0], [0.1, 0.36, 0xffa02c, 0.1], [0.1, 0.32, 0xffa02c, -0.1], [0.09, 0.28, 0xfff1a8, 0]]) add(p.flame, 'cone', [r, h, 9], c, [x, h * 0.4, c === 0xfff1a8 ? 0.1 : 0], { glow: 1 }); }
  if (d.top === 'ears') for (const s of SIDES) { add(K, 'cap', [0.075, 0.32], A, [s * wide * 0.5, 0.2, 0], { rot: [0, 0, -s * 0.22] }); add(K, 'cap', [0.04, 0.24], 0xffb0c8, [s * wide * 0.5, 0.2, 0.05], { rot: [0, 0, -s * 0.22] }); }
  // arms
  const ay = y + q.h * (d.body === 'bug' ? 0.1 : 0.25), ax = q.w * (d.body === 'tree' ? 0.75 : 0.95);
  if (d.arms === 'wings') for (const s of SIDES) wing(p[s < 0 ? 'wingR' : 'wingL'] = pivot(g, s * ax * 0.6, ay + 0.1, -q.d * 0.5), s, true, B, 0.7);
  else if (d.arms !== 'none') for (const s of SIDES) { const a = p[s < 0 ? 'armR' : 'armL'] = pivot(g, s * ax, ay, d.body === 'bug' ? 0.3 : 0.02);
    if (d.arms === 'hands') { add(a, 'cap', [0.065, 0.2], A, [s * 0.05, -0.13, 0], { rot: [0, 0, s * 0.3] }); add(a, 'sph', [0.1, 12], B, [s * 0.1, -0.29, 0]); }
    if (d.arms === 'claws') { vine(a, [[0, 0, 0], [s * 0.13, -0.1, 0], [s * 0.13, -0.28, 0.05]], 0.075, 0.06, A); for (const k of [-1, 0, 1]) add(a, 'cone', [0.032, 0.2, 5], BONE, [s * 0.13 + k * 0.06, -0.38, 0.09], { rot: [2.75, 0, k * 0.25] }); }
    if (d.arms === 'thorns') for (const k of [0, 1]) vine(a, [[0, k * -0.08, 0], [s * 0.18, 0.05 - k * 0.12, 0.05], [s * (0.26 - k * 0.04), -0.16, 0.12 - k * 0.1], [s * (0.36 - k * 0.1), -0.33, 0.14], [s * (0.28 - k * 0.05), -0.45, 0.2]], 0.06 - k * 0.012, 0.012, k ? B : BARK, 1);
    if (d.arms === 'bone') { vine(a, [[0, 0, 0], [s * 0.16, -0.05, 0], [s * 0.13, -0.28, 0.08]], 0.035, 0.026, BONE); add(a, 'sph', [0.05, 8], BONE, [s * 0.16, -0.05, 0]); for (let k = -1; k <= 2; k++) vine(a, [[s * 0.13, -0.29, 0.08], [s * 0.13 + k * 0.045, -0.4, 0.13], [s * 0.13 + k * 0.05, -0.5, 0.1]], 0.016, 0.006, BONE); }
    if (d.arms === 'tentacles') for (const k of [0, 1]) { vine(a, curl(0, -k * 0.12, 0, s * (0.35 + k * 0.05), 0.15, -0.3 + k * 0.32), 0.07, 0.02, k ? B : A); } }
  // legs
  if (d.legs === 'feet') for (const s of SIDES) { const l = p[s < 0 ? 'legL' : 'legR'] = pivot(g, s * q.w * 0.42, up + 0.06, 0); add(l, 'cyl', [0.075, 0.085, 0.24, 10], darker(A, 0.8), [0, -0.11, 0]); add(l, 'box', [0.2, 0.12, 0.29, 0.05], B, [0, -up, 0.05]); }
  if (d.legs === 'four' || d.legs === 'spider') { p.legs = []; const L = d.legs === 'four' ? [[-1, 1], [1, 1], [-1, -1], [1, -1]] : [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]]; for (const [s, k] of L) { const l = pivot(g, s * q.w * 0.6, up + 0.08, k * q.d * 0.62); if (d.legs === 'four') { add(l, 'cyl', [0.08, 0.065, up, 10], darker(A, 0.85), [0, -up * 0.45, 0]); add(l, 'sph', [0.09, 10], B, [0, -up - 0.02, 0.03], { scale: [1, 0.65, 1.2] }); } else vine(l, [[0, 0, 0], [s * 0.26, 0.2, k * 0.08], [s * 0.42, -0.08, k * 0.14], [s * 0.48, -up - 0.06, k * 0.16]], 0.05, 0.02, darker(A, 0.75), 2); p.legs.push(l); } }
  if (d.legs === 'wheels') for (const s of SIDES) for (const k of SIDES) { const w = pivot(g, s * q.w * 0.8, 0.17, k * q.d * 0.55); (p.wheels ??= []).push(w); add(w, 'cyl', [0.17, 0.17, 0.11, 16], INK, [0, 0, 0], { rot: [0, 0, Math.PI / 2] }); add(w, 'cyl', [0.09, 0.09, 0.13, 6], B, [0, 0, 0], { rot: [0, 0, Math.PI / 2] }); }
  if (d.legs === 'slime') { add(g, 'sph', [1, 18], darker(A, 0.85), [0, 0.07, 0], { scale: [q.w * 1.3, 0.12, q.d * 1.35] }); for (let i = 0; i < 6; i++) { const a = i * 1.1; add(g, 'sph', [0.08 + i % 2 * 0.04, 10], darker(A, 0.85), [Math.sin(a) * q.w * 1.3, 0.06, Math.cos(a) * q.d * 1.4], { scale: [1, 0.55, 1] }); } }
  if (d.legs === 'roots') { p.legs = []; for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.5, x = Math.sin(a), Z = Math.cos(a), l = pivot(g, x * q.w * 0.4, up + 0.12, Z * q.d * 0.4); vine(l, [[0, 0, 0], [x * 0.16, 0.02, Z * 0.16], [x * 0.24, -0.16, Z * 0.24], [x * 0.4, -up - 0.08, Z * 0.4]], 0.07, 0.018, i % 2 ? BARK : BARK2, 2); p.legs.push(l); } }
  // the back
  if (d.back === 'tendrils') for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2); vine(g, curl(s * 0.08, y + 0.05 + k * 0.08, -q.d * 0.8, s * (0.5 + k * 0.1), -0.18, 0.75 - k * 0.4), 0.065, 0.016, k % 2 ? B : BARK, 2); }
  if (d.back === 'shrooms') for (let i = 0; i < 7; i++) { const [X, Y, Z] = on(Math.PI + (i % 3 - 1) * 0.75, 0.8 - i * 0.17, 1), r = 0.09 + i % 3 * 0.035; add(g, 'dome', [r, 1.6], i % 2 ? B : MEAT, [X * 1.12, Y + 0.05, Z * 1.12], { scale: [1.1, 0.7, 1.1], rot: [-0.7, 0, 0] }); add(g, 'sph', [0.022, 6], 0x5cffd8, [X * 1.18, Y + 0.06 + r * 0.6, Z * 1.22], { glow: 1 }); }
  if (d.back === 'spikes') for (let i = 0; i < 5; i++) { const k = 0.85 - i * 0.36, v = d.body === 'bug' ? [0, y + 0.24 - Math.abs(i - 1.5) * 0.03, 0.08 - i * 0.13] : on(Math.PI, k); add(g, 'cone', [0.075, 0.26, 5], B, v, { rot: [d.body === 'bug' ? -0.3 : -1.9 + k * 1.1, 0, 0] }); }
  if (d.back === 'tail') { p.tail = pivot(g, 0, y - q.h * 0.3, -q.d * 0.85); vine(p.tail, [[0, 0, 0], [0, -0.04, -0.22], [0, 0.1, -0.42], [0, 0.32, -0.48], [0, 0.5, -0.4]], 0.09, 0.03, A); add(p.tail, 'cone', [0.09, 0.2, 5], B, [0, 0.56, -0.35], { rot: [0.6, 0, 0] }); }
  if (d.back === 'shell') { add(g, 'sph', [1, 18], B, [0, y + (d.body === 'bug' ? 0.12 : 0), -q.d * (d.body === 'bug' ? 0.3 : 0.45)], { scale: [q.w * 1.12, q.h * 0.95, q.d * 0.85] }); for (let i = 0; i < 6; i++) { const a = i * 1.05; add(g, 'gem', [0.1], darker(B, 0.7), [Math.sin(a) * q.w * 0.62, y + Math.cos(a) * q.h * 0.55 + (d.body === 'bug' ? 0.12 : 0), -q.d * 1.12], { scale: [1, 1, 0.5] }); } }
  if (d.back === 'sack') { add(g, 'sph', [0.27, 14], 0xa8743a, [0, y + 0.1, -q.d - 0.14], { scale: [1, 1.1, 0.8] }); const b = gift(RED, GOLD, 0.22); b.position.set(0.05, y + 0.32, -q.d - 0.14); g.add(b); }
  return m;
}
function eyes(H, d, z, wide, A) {
  let y = d.head === 'long' ? 0.13 : 0.05; const skull = d.head === 'skull', c = skull || d.eyes === 'slits' ? 0xffd21f : WHITE; if (d.head === 'long') z = 0.2; if (d.head === 'plant') { y = 0.26; z = 0.2; }
  const eye = (x, h, r, deep = z) => { const back = deep - Math.min(0.12, x * x * 0.9); add(H, 'sph', [r, 14], c, [x, h, back], { scale: [1, 1.05, 0.6], glow: skull ? 1 : 0 }); add(H, 'sph', [r * 0.5, 10], INK, [x, h, back + r * 0.5], { scale: [1, 1.2, 0.5] }); add(H, 'sph', [r * 0.18, 6], WHITE, [x + r * 0.2, h + r * 0.25, back + r * 0.72], { glow: 1 }); };
  if (d.eyes === 'two') for (const s of SIDES) eye(s * 0.115, y, 0.085);
  if (d.eyes === 'one') eye(0, y + 0.02, 0.16);
  if (d.eyes === 'three') { for (const s of SIDES) eye(s * 0.125, y, 0.07); eye(0, y + 0.14, 0.075, z - 0.03); }
  if (d.eyes === 'many') for (const [x, h, r] of [[-0.08, 0, 0.065], [0.09, 0.01, 0.075], [-0.18, 0.06, 0.045], [0.19, 0.07, 0.04], [-0.03, 0.12, 0.05], [0.09, 0.14, 0.035], [-0.12, 0.15, 0.035]]) eye(x, y + h, r, z - Math.max(0, h) * 0.25);
  if (d.eyes === 'stalks') for (const s of SIDES) { vine(H, [[s * 0.1, y, z - 0.12], [s * 0.15, y + 0.22, z - 0.03], [s * 0.18, y + 0.36, z + 0.02]], 0.035, 0.03, A); add(H, 'sph', [0.1, 14], WHITE, [s * 0.18, y + 0.4, z + 0.03]); add(H, 'sph', [0.05, 10], INK, [s * 0.18, y + 0.4, z + 0.12]); }
  if (d.eyes === 'error') for (const s of SIDES) for (const k of SIDES) add(H, 'raw', [0.19, 0.05, 0.03], s < 0 ? CYAN : PINK, [s * 0.12, y, z + 0.02 + (k + 1) * 0.004], { rot: [0, 0, k * 0.785], glow: 1 });
  if (d.eyes === 'pits') for (const s of SIDES) { add(H, 'sph', [0.095, 12], PIT, [s * 0.12, y, z - 0.02], { scale: [1, 1.3, 0.5], rot: [0, 0, s * 0.2] }); add(H, 'sph', [0.024, 7], SAP, [s * 0.12, y - 0.01, z + 0.03], { glow: 1 }); vine(H, [[s * 0.12, y - 0.1, z], [s * 0.125, y - 0.18, z - 0.005], [s * 0.12, y - 0.25, z - 0.03]], 0.014, 0.006, MEAT); }
  if (d.eyes === 'slits') for (const s of SIDES) { add(H, 'sph', [0.1, 12], PIT, [s * 0.12, y, z - 0.03], { scale: [1.1, 0.8, 0.5], rot: [0, 0, s * 0.45] }); add(H, 'sph', [0.075, 12], c, [s * 0.12, y, z + 0.005], { scale: [1.2, 0.5, 0.5], rot: [0, 0, s * 0.45], glow: 1 }); add(H, 'sph', [0.022, 6], PIT, [s * 0.12, y, z + 0.045], { scale: [0.7, 1.7, 0.6] }); }
}
function mouth(H, d, z, wide, jaw) {
  if (d.head === 'plant') return;                          // it is all mouth already
  const long = d.head === 'long', y = long ? -0.09 : d.head === 'skull' ? -0.2 : -0.13; if (long) z = 0.56; if (d.head === 'skull') z = 0.2;
  if (d.mouth === 'smile') add(H, 'tor', [0.09, 0.022, Math.PI], 0x7a2030, [0, y + 0.03, z], { rot: [0, 0, Math.PI] });
  if (d.mouth === 'teeth') { add(H, 'sph', [0.13, 12], PIT, [0, y - 0.02, z - 0.05], { scale: [1.3, 0.62, 0.6] }); for (let i = 0; i < 6; i++) { const x = -0.125 + i * 0.05; add(H, 'cone', [0.026, 0.09, 4], WHITE, [x, y + 0.03, z + 0.025 - x * x], { rot: [Math.PI, 0, 0] }); if (i < 5) add(H, 'cone', [0.024, 0.08, 4], WHITE, [x + 0.025, y - 0.07, z + 0.02 - x * x]); } if (jaw) for (const s of SIDES) for (let i = 0; i < 4; i++) add(jaw, 'cone', [0.02, 0.08, 4], WHITE, [s * 0.12, 0.03, 0.08 + i * 0.1]); }
  if (d.mouth === 'stitched') { vine(H, [[-0.15, y + 0.02, z - 0.03], [0, y - 0.02, z + 0.005], [0.15, y + 0.03, z - 0.03]], 0.014, 0.014, PIT); for (let i = -3; i <= 3; i++) add(H, 'box', [0.014, 0.085, 0.02], PIT, [i * 0.045, y + i * i * 0.004, z + 0.012 - i * i * 0.003], { rot: [0, 0, i % 2 ? 0.25 : -0.2] }); }
  if (d.mouth === 'maw') { add(H, 'sph', [0.17, 14], PIT, [0, y - 0.05, z - 0.04], { scale: [1.15, 0.95, 0.5] }); add(H, 'sph', [0.09, 10], MEAT, [0, y - 0.09, z], { scale: [1.2, 0.6, 0.5] }); for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283, r = 0.165; add(H, 'cone', [0.02, 0.11 + i % 3 * 0.02, 4], BONE, [Math.sin(a) * r * 1.1, y - 0.05 + Math.cos(a) * r * 0.88, z + 0.02], { rot: [0.35, 0, Math.PI - a] }); } }
  if (d.mouth === 'fangs') { add(H, 'box', [0.2, 0.03, 0.03], 0x7a2030, [0, y, z]); for (const s of SIDES) add(H, 'cone', [0.032, 0.17, 6], WHITE, [s * 0.075, y - 0.08, z + 0.02], { rot: [Math.PI, 0, 0] }); }
  if (d.mouth === 'beak') { add(H, 'cone', [0.1, 0.26, 4], 0xffa02c, [0, y + 0.03, z + 0.09], { rot: [Math.PI / 2 + 0.15, 0, 0] }); add(H, 'cone', [0.07, 0.18, 4], 0xe07a14, [0, y - 0.04, z + 0.05], { rot: [Math.PI / 2 + 0.3, 0, 0] }); }
  if (d.mouth === 'tongue') { add(H, 'sph', [0.1, 12], PIT, [0, y, z - 0.03], { scale: [1.2, 0.7, 0.5] }); add(H, 'cap', [0.05, 0.2], 0xff5a7a, [0, y - 0.12, z + 0.05], { rot: [-0.35, 0, 0], scale: [1.2, 1, 0.5] }); }
}

// ------------------------------------------------------------ handing out ---
const key = (d, keys) => keys.map(k => d[k]).join(), HERO_KEYS = ['hat', 'face', 'coat', 'pattern', 'back', 'color', 'color2', 'skin', 'weapon', 'made', 'power'], LOOK_KEYS = ['body', 'head', 'eyes', 'mouth', 'top', 'arms', 'legs', 'back', 'skin', 'color', 'color2'];
export const heroDesign = (d, scarf) => copyOf(`my-hero:${scarf}:${key(d, HERO_KEYS)}`, () => hero(d, scarf));
const builtMonster = (d, scale = 1) => copyOf(`my-monster:${scale}:${key(d, LOOK_KEYS)}`, () => { const m = monster(d); if (scale !== 1) { sized(m, scale); const o = { head: m.p.crown }; santaHat(o, 0.02, 1.25, RED); m.p.hat = o.hat; } return m; });      // only bosses have the hat (it is hidden until they find it)
// A monster made out of your own drawing (drawn.js): nothing but the moving parts, with a sheet of cardboard in the middle.
let paper = null; export const drawnBy = o => { paper = o; };
const PLAIN = { body: 'round', head: 'none', eyes: 'none', mouth: 'smile', top: 'none', arms: 'none', legs: 'float', back: 'none', skin: 'plain', color: 0xffffff, color2: 0xffffff };
function drawnMonster(d, scale) {
  const b = paper?.size(d.drawing); if (!b) return null; const m = copyOf(`my-paper:${scale}:${d.drawing}`, () => { const n = monster(PLAIN), old = []; n.root.traverse(o => { if (o.isMesh) old.push(o); }); old.forEach(o => o.removeFromParent()); if (scale !== 1) { sized(n, scale); const o = { head: pivot(n.p.body, 0, b.h, 0) }; santaHat(o, 0.02, 1.25, RED); n.p.hat = o.hat; } return n; }); m.p.body.add(paper.sheet(d.drawing)); return m;
}
export const monsterDesign = (d, scale = 1) => (d.drawing && drawnMonster(d, scale)) || builtMonster(d, scale);
export const bodyWidth = d => (d.drawing && paper?.size(d.drawing) ? Math.min(0.55, paper.size(d.drawing).w / 2) : 0) || Math.max(BODY[d.body].w, BODY[d.body].d * 0.8) + 0.04;
