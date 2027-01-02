// ---------------------------------------------------------------------------
// creatures.js: the newer characters: the present, the card, the snowman friend, and
// everybody who lives in the Tanglewood. Built the same way as models.js: { root, p }.
//
// Tanglewood creatures are made of roots, leaves and lantern light. vine() is the shape they
// all share: a wiggly line of short sticks, thick at one end and thin at the other.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add as shape, pivot, candyCane } from '../../game/js/models.js';
import { add, star, start, sized, legs, santaHat, snowman } from './models.js';

const SIDES = [-1, 1], WOOD = 0x3b2a4a, WOOD2 = 0x5a3f6b, BARK = 0xe6dccb, MOSS = 0x2f6b5e, TEAL = 0x5cffd8, VIOLET = 0xb48cff, INK = 0x1a1228, WHITE = 0xffffff, GOLD = 0xffc93c, RED = 0xe2273b;
const UP = new T.Vector3(0, 1, 0), TUBE = new T.CylinderGeometry(0.8, 1, 1, 5, 1, true);      // no lids, because nobody sees the middle of a vine: much less to draw
export function vine(g, pts, r0, r1, color, thorns = 0, o = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = new T.Vector3(...pts[i]), b = new T.Vector3(...pts[i + 1]), d = b.clone().sub(a), len = d.length(), r = r0 + (r1 - r0) * i / (pts.length - 1), m = shape(g, 'cyl', [0.8, 1, 1, 6], color, a.add(b).multiplyScalar(0.5).toArray(), o); if (i && i < pts.length - 2) m.geometry = TUBE; m.scale.set(r, len * 1.12, r); m.quaternion.setFromUnitVectors(UP, d.normalize());
    if (thorns && i % thorns === 0) { const t = shape(g, 'cone', [0.5, 2.4, 4], r > 0.3 ? 0x4a3a50 : BARK, [m.position.x + Math.sin(i * 2.3) * r, m.position.y + r * 0.5, m.position.z + Math.cos(i * 2.3) * r]); t.scale.setScalar(r * 0.8); t.rotation.set(Math.cos(i * 2.3) * 1.2, 0, -Math.sin(i * 2.3) * 1.2); }
  }
  return g;
}
// Roots that creep away from a wall and split as they go: a list of pieces, each growing out of the one before.
export function creepingRoots(pieces) {
  let seed = 77, x = 0, z = 0, a = 0.5, turn = 0; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, step = 4, line = [[0, 0.04, 0]];
  const walk = (X, Z, A, n, long) => { const pts = [[X, 0.03, Z]]; let t = 0; for (let i = 0; i < n; i++) { t = t * 0.6 + (r() - 0.5) * 0.9; A += t; X += Math.sin(A) * long; Z += Math.cos(A) * long; pts.push([X, 0.02 + r() * 0.05, Z]); } return pts; };
  for (let i = 0; i < pieces * step + 1; i++) { turn = turn * 0.6 + (r() - 0.5) * 0.8 + (0.45 - a) * 0.25; a += turn; const long = 0.13 + r() * 0.07; x += Math.sin(a) * long; z += Math.cos(a) * long; line.push([x, 0.03 + r() * 0.05, z]); }
  return Array.from({ length: pieces }, (_, k) => {
    const g = new T.Group(), [X, , Z] = line[k * step], fat = i => 0.085 * (1 - i / (pieces * step + 6)), from = line.slice(k * step, k * step + step + 1).map(([px, y, pz]) => [px - X, y, pz - Z]); vine(g, from, fat(k * step), fat(k * step + step), WOOD2);
    for (let q = 0; q < 2 + k % 2; q++) { const [bx, , bz] = from[Math.floor(r() * step)], side = r() < 0.5 ? -1 : 1, twig = walk(bx, bz, 0.45 + side * (0.5 + r() * 0.9), 4 + Math.floor(r() * 6), 0.1 + r() * 0.07); vine(g, twig, fat(k * step) * (0.45 + r() * 0.25), 0.01, [WOOD, 0x6b2a4a, WOOD2][Math.floor(r() * 3)]); }
    return { x: X, z: Z, g };
  });
}
// A curl from (x, y, z): it grows up, leans over by (dx, dz) and rolls up at the tip.
export const curl = (x, y, z, dx, dz, h, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, a = Math.max(0, k - 0.55) * 7; return [x + dx * k + Math.sin(a) * dx * 0.35, y + h * Math.sin(k * 1.9) + (1 - Math.cos(a)) * h * -0.12, z + dz * k + Math.sin(a) * dz * 0.35]; });
const glow = (g, r, c, pos, o = {}) => add(g, 'sph', [r, 10], c, pos, { glow: 1, ...o });
const leaf = (g, pos, rot, s = 1, color = MOSS) => add(g, 'cone', [0.1 * s, 0.3 * s, 4], color, pos, { rot, scale: [1, 1, 0.35] });

// ------------------------------------------------- the present and the card ---
export function giftHop() {
  const m = start(), { p } = m; legs(p, { trouser: 0x6b2fae, boot: RED, gap: 0.15, y: 0.2, big: 1.1 });
  add(p.body, 'raw', [0.62, 0.42, 0.56], 0x8c4fd1, [0, 0.4, 0]); add(p.body, 'raw', [0.14, 0.43, 0.57], GOLD, [0, 0.4, 0]); add(p.body, 'raw', [0.5, 0.04, 0.44], 0x4a1230, [0, 0.61, 0]);
  add(p.body, 'raw', [0.3, 0.02, 0.2], 0xff7a8a, [0, 0.635, 0.14], { rot: [0.15, 0, 0] });                              // a tongue
  for (let i = -2; i <= 2; i++) add(p.body, 'cone', [0.05, 0.12, 4], WHITE, [i * 0.12, 0.66, 0.26]);
  p.head = pivot(p.body, 0, 0.66, -0.27); add(p.head, 'raw', [0.7, 0.15, 0.64], 0xa566ea, [0, 0.1, 0.28]); add(p.head, 'raw', [0.15, 0.16, 0.65], GOLD, [0, 0.1, 0.28]);
  for (let i = -1; i <= 1; i++) add(p.head, 'cone', [0.05, 0.11, 4], WHITE, [i * 0.17, 0.0, 0.55], { rot: [Math.PI, 0, 0] });
  for (const s of SIDES) { add(p.head, 'tor', [0.12, 0.045], GOLD, [s * 0.14, 0.27, 0.28], { rot: [0, 0.4 * s, s * 0.5] }); add(p.head, 'sph', [0.085], WHITE, [s * 0.18, 0.2, 0.55]); add(p.head, 'sph', [0.045], INK, [s * 0.165, 0.19, 0.625]); add(p.head, 'raw', [0.2, 0.05, 0.05], 0x4a1f7a, [s * 0.18, 0.31, 0.58], { rot: [0, 0, s * 0.4] }); }
  return m;
}
export function crossCard() {
  const m = start(), { p } = m; p.head = pivot(p.body, 0, 0.85, 0);
  for (const s of SIDES) {
    const w = pivot(p.body, 0, 0.85, 0); p[s < 0 ? 'wingR' : 'wingL'] = w;
    add(w, 'raw', [0.46, 0.78, 0.035], RED, [s * 0.24, 0, -0.02]); add(w, 'raw', [0.4, 0.7, 0.03], 0xfff6e0, [s * 0.235, 0, 0.012]);
    add(w, 'sph', [0.085], INK, [s * 0.17, 0.12, 0.04], { scale: [0.8, 1.2, 0.35] }); add(w, 'sph', [0.03], WHITE, [s * 0.17 + 0.02, 0.16, 0.075], { glow: 1 }); add(w, 'raw', [0.2, 0.05, 0.03], 0x7a1020, [s * 0.18, 0.27, 0.05], { rot: [0, 0, s * 0.45] });
    add(w, 'raw', [0.17, 0.045, 0.03], 0x7a1020, [s * 0.1, -0.1, 0.045], { rot: [0, 0, -s * 0.5] });
    if (s > 0) { for (let i = 0; i < 2; i++) add(w, 'cone', [0.1 - i * 0.03, 0.13, 4], 0x23a558, [0.27, -0.25 + i * 0.08, 0.04], { scale: [1, 1, 0.3] }); } else star(pivot(w, -0.27, -0.22, 0.04), 0.075);
  }
  return m;
}
export const pal = i => { const m = snowman(i ? 'pal1' : 'pal0'); return sized(m, 0.95); };

// ------------------------------------------------------- the Tanglewood ---
const FUR = 0x5c4658, FUR2 = 0x7a5a68, MEAT = 0x7a1a28, SAP = 0xb3202f, EYE = 0xffd9a0, BONE = 0xd9ccb0, PIT = 0x0c070d;      // the hounds are paler than the trees, so you can see them coming
// The nasty bits, shared by everybody down here.
const teeth = (g, n, wide, y, z, long, down = 1, bend = 0.06) => { for (let i = 0; i < n; i++) { const k = n === 1 ? 0 : i / (n - 1) * 2 - 1, l = long * (0.6 + ((i * 37) % 10) * 0.07); add(g, 'cone', [0.017 + long * 0.07, l, 5], BONE, [k * wide, y - down * l * 0.4, z - k * k * bend], { rot: [down > 0 ? Math.PI : 0, 0, k * 0.25 * down] }); } };
const eyeball = (g, x, y, z, r, c = EYE) => { add(g, 'sph', [r * 1.45], PIT, [x, y, z - r * 0.45], { scale: [1.15, 1, 0.6] }); glow(g, r, c, [x, y, z]); add(g, 'sph', [r * 0.45], PIT, [x, y, z + r * 0.75], { scale: [0.5, 1.5, 0.5] }); };
const drip = (g, x, y, z, long, r = 0.016, c = SAP) => { vine(g, [[x, y, z], [x + 0.012, y - long * 0.5, z + 0.01], [x, y - long, z]], r, r * 0.4, c); add(g, 'sph', [r * 1.5], c, [x, y - long, z]); };
const sores = (g, list, c = SAP) => { for (const [x, y, z, r] of list) { add(g, 'sph', [r], MEAT, [x, y, z], { scale: [1, 1, 0.5] }); glow(g, r * 0.5, c, [x, y, z + r * 0.3]); } };

function rootDog(p, mama = false) {
  p.legs = []; for (const [x, z] of [[-0.19, 0.26], [0.19, 0.26], [-0.18, -0.28], [0.18, -0.28]]) {
    const l = pivot(p.body, x, 0.44, z), s = Math.sign(x); vine(l, [[0, 0.06, 0], [s * 0.13, -0.06, z > 0 ? 0.07 : -0.09], [s * 0.05, -0.24, z > 0 ? -0.05 : 0.07], [s * 0.09, -0.4, 0.04]], 0.075, 0.032, FUR, 1); vine(l, [[0, 0.04, 0.03], [s * 0.1, -0.08, 0.06], [s * 0.05, -0.22, 0]], 0.03, 0.02, MEAT);      // too many joints, and the red shows through
    for (const q of [-1, 0, 1]) add(l, 'cone', [0.02, 0.15, 5], BONE, [s * 0.09 + q * 0.045, -0.4, 0.12], { rot: [1.75, 0, -q * 0.3] }); p.legs.push(l);
  }
  add(p.body, 'sph', [0.17], MEAT, [0, 0.52, -0.04], { scale: [0.85, 0.8, 1.9] }); glow(p.body, 0.085, 0xff4a3a, [0, 0.5, 0.05]);                    // raw inside, with something hot in the middle
  for (let i = 0; i < 6; i++) { const z = 0.24 - i * 0.105, r = 0.21 - Math.abs(i - 2) * 0.012; for (const s of SIDES) vine(p.body, [[0, 0.7, z], [s * r * 0.85, 0.64, z + 0.01], [s * r, 0.5, z + 0.03], [s * r * 0.6, 0.37, z + 0.05]], 0.028, 0.012, BONE); }      // ribs
  for (let i = 0; i < 5; i++) { const a = i * 1.257; vine(p.body, Array.from({ length: 6 }, (_, j) => { const t = j / 5, w = a + t * 3.4, r = 0.17 * Math.sin(0.5 + t * 2.3); return [Math.sin(w) * r, 0.55 + Math.cos(w) * r + t * 0.04, -0.44 + t * 0.84]; }), 0.042, 0.032, i % 2 ? FUR2 : FUR, 0); }
  for (let i = 0; i < 8; i++) add(p.body, 'cone', [0.028, 0.15 + Math.sin(i * 0.45) * 0.13, 5], i % 2 ? BONE : FUR, [Math.sin(i * 5) * 0.03, 0.8 + Math.sin(i * 0.45) * 0.05, 0.3 - i * 0.1], { rot: [-0.5, 0, Math.sin(i * 7) * 0.3] });      // a row of spikes down the back
  for (let i = 0; i < 4; i++) drip(p.body, (i % 2 ? 1 : -1) * 0.1, 0.4, 0.2 - i * 0.14, 0.09 + i % 3 * 0.05);
  p.tail = pivot(p.body, 0, 0.62, -0.42); vine(p.tail, [[0, 0, 0], [0.05, 0.1, -0.14], [-0.04, 0.26, -0.2], [0.03, 0.42, -0.12], [0, 0.5, 0.02]], 0.04, 0.014, FUR2, 1); add(p.tail, 'cone', [0.03, 0.2, 5], BONE, [0, 0.52, 0.09], { rot: [1.3, 0, 0] });
  p.head = pivot(p.body, 0, 0.76, 0.42); add(p.head, 'gem', [0.19, 1], FUR2, [0, 0.03, -0.02], { scale: [1, 0.85, 1.05] }); add(p.head, 'cone', [0.125, 0.4, 6], FUR, [0, -0.01, 0.2], { rot: [1.62, 0, 0], scale: [1, 1, 0.65] }); add(p.head, 'raw', [0.15, 0.03, 0.26], MEAT, [0, -0.07, 0.17]);
  for (const s of SIDES) { teeth(pivot(p.head, s * 0.055, -0.06, 0.2), 4, 0.02, 0, 0, 0.1); for (let i = 0; i < 4; i++) add(p.head, 'cone', [0.014, 0.085, 5], BONE, [s * (0.085 - i * 0.013), -0.1, 0.06 + i * 0.085], { rot: [Math.PI, 0, 0] }); }
  p.jaw = pivot(p.head, 0, -0.1, 0.02); add(p.jaw, 'cone', [0.095, 0.36, 5], FUR, [0, -0.05, 0.18], { rot: [1.72, 0, 0], scale: [1, 1, 0.4] }); add(p.jaw, 'raw', [0.055, 0.025, 0.3], 0xc2384a, [0, 0.0, 0.2], { rot: [0.12, 0, 0] }); for (const s of SIDES) for (let i = 0; i < 4; i++) add(p.jaw, 'cone', [0.014, 0.1, 5], BONE, [s * (0.075 - i * 0.013), 0.01, 0.07 + i * 0.08]); drip(p.jaw, 0.03, -0.05, 0.3, 0.16, 0.012, 0xd9b8a8); drip(p.jaw, -0.04, -0.04, 0.22, 0.1, 0.01, SAP);
  for (const [x, y, z, r] of [[-0.1, 0.09, 0.13, 0.045], [0.095, 0.075, 0.135, 0.034], [0.15, 0.13, 0.06, 0.024], [-0.045, 0.16, 0.12, 0.022], [-0.165, 0.05, 0.06, 0.02]]) eyeball(p.head, x, y, z, r);      // five eyes, no two alike
  for (const s of SIDES) { vine(p.head, [[s * 0.11, 0.13, -0.06], [s * 0.2, 0.27, -0.12], [s * (s > 0 ? 0.31 : 0.2), 0.36, -0.18]], 0.045, 0.012, FUR, 1); leaf(p.head, [s * 0.17, 0.19, -0.11], [-0.5, 0, -s * 0.9], 0.9, 0x3a3f30); }      // ragged ears, one of them broken
  if (mama) {
    for (let i = 0; i < 13; i++) { const a = -2.3 + i * 0.383, l = 0.3 + (i * 7 % 5) * 0.05; vine(p.head, [[Math.sin(a) * 0.15, 0.03 + Math.cos(a) * 0.15, -0.08], [Math.sin(a) * (0.15 + l * 0.6), 0.03 + Math.cos(a) * (0.15 + l * 0.6), -0.12], [Math.sin(a + 0.12) * (0.15 + l), 0.03 + Math.cos(a + 0.12) * (0.15 + l), -0.05]], 0.04, 0.008, i % 2 ? FUR : 0x3a3f30, 1); }      // a mane of thorn branches
    for (const s of SIDES) { vine(p.head, [[s * 0.1, -0.08, 0.14], [s * 0.21, -0.1, 0.24], [s * 0.2, 0.02, 0.36]], 0.035, 0.008, BONE); eyeball(p.head, s * 0.05, 0.215, 0.05, 0.02); }                       // tusks
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = pivot(p.body, Math.sin(a) * 0.17, 0.72 + i % 3 * 0.03, -0.36 + (i % 5) * 0.13), c = i % 3 ? 0x5a1428 : 0x8a2440; add(q, 'sph', [0.07], c, [0, 0, 0], { scale: [1, 0.7, 1] }); add(q, 'tor', [0.055, 0.024], c, [0, 0.025, 0], { rot: [1.57, 0, 0] }); if (i % 2) eyeball(q, 0, 0.05, 0.02, 0.028); else drip(q, 0.05, 0, 0.05, 0.14, 0.012); }      // rotten roses. Some of them look back at you
    for (const s of SIDES) for (let i = 0; i < 2; i++) { const z = 0.08 - i * 0.26; drip(p.body, s * 0.2, 0.52, z, 0.15, 0.02, FUR); add(p.body, 'sph', [0.075], MEAT, [s * 0.21, 0.31, z], { scale: [0.85, 1.2, 0.85] }); glow(p.body, 0.03, 0xff7a4a, [s * 0.23, 0.31, z + 0.055]); }                 // pods, with next year's puppies in
  }
}
export function thornpup() { const m = start(); rootDog(m.p); return m; }
export function sporecap() {                                // a rotten mushroom that is mostly mouth
  const m = start(), { p } = m, STEM = 0x9a8590; for (const s of SIDES) { const l = pivot(p.body, s * 0.13, 0.18, 0); for (const q of [-1, 0, 1]) vine(l, [[0, 0, 0], [s * 0.06 + q * 0.05, -0.09, 0.06 + q * 0.03], [s * 0.05 + q * 0.1, -0.17, 0.12 - Math.abs(q) * 0.05]], 0.05, 0.016, FUR); p[s < 0 ? 'legL' : 'legR'] = l; }
  add(p.body, 'cyl', [0.19, 0.27, 0.5, 9], STEM, [0, 0.4, 0]); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.4; vine(p.body, [[Math.sin(a) * 0.27, 0.14, Math.cos(a) * 0.27], [Math.sin(a + 0.2) * 0.25, 0.36, Math.cos(a + 0.2) * 0.25], [Math.sin(a) * 0.2, 0.62, Math.cos(a) * 0.2]], 0.03, 0.014, i % 2 ? MEAT : 0x6b5560); }
  add(p.body, 'sph', [0.17, 14], PIT, [0, 0.36, 0.17], { scale: [1.1, 0.95, 0.5] }); const M = pivot(p.body, 0, 0.36, 0.25); teeth(M, 8, 0.13, 0.13, 0, 0.15, 1); teeth(M, 7, 0.12, -0.13, 0.01, 0.13, -1); drip(M, 0.08, -0.13, 0.02, 0.12); drip(M, -0.05, -0.14, 0.02, 0.08); 
  p.head = pivot(p.body, 0, 0.62, 0); add(p.head, 'dome', [0.48, 1.6], 0x3d1c30, [0, 0.03, 0], { scale: [1.05, 0.8, 0.98], rot: [0.05, 0, 0.1] }); add(p.head, 'cyl', [0.46, 0.24, 0.1, 14], 0x8a6a72, [0, 0, 0]);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; add(p.head, 'raw', [0.012, 0.09, 0.22], MEAT, [Math.sin(a) * 0.33, -0.03, Math.cos(a) * 0.33], { rot: [0, a, 0] }); if (i % 2) drip(p.head, Math.sin(a) * 0.46, 0, Math.cos(a) * 0.46, 0.08 + i % 5 * 0.035, 0.014, i % 4 === 1 ? SAP : 0x3d1c30); }      // gills, dripping
  for (const [x, y, z, r] of [[-0.13, 0.22, 0.375, 0.055], [0.1, 0.17, 0.41, 0.042], [0.25, 0.23, 0.29, 0.03], [-0.29, 0.15, 0.32, 0.028], [0.0, 0.32, 0.29, 0.03]]) eyeball(p.head, x, y, z, r); sores(p.head, [[-0.22, 0.33, 0.14, 0.06], [0.2, 0.36, 0.08, 0.07], [0.02, 0.41, 0.05, 0.05]]);
  for (const s of SIDES) { const a = pivot(p.body, s * 0.21, 0.5, 0); p[s < 0 ? 'armR' : 'armL'] = a; vine(a, [[0, 0, 0], [s * 0.15, -0.04, 0.03], [s * 0.17, -0.22, 0.1]], 0.045, 0.025, FUR, 1); for (const q of [-1, 0, 1]) add(a, 'cone', [0.014, 0.14, 5], BONE, [s * 0.17 + q * 0.035, -0.29, 0.13], { rot: [2.7, 0, q * 0.3] }); }
  return m;
}
export function dreamling() {                               // a cracked paper moon, with an eye, a mouth, and torn moth wings
  const m = start(), { p } = m; p.head = pivot(p.body, 0, 0.9, 0); add(p.head, 'sph', [0.27, 18], 0xc9bfa6); for (const y of [-0.12, 0.13]) add(p.head, 'tor', [Math.sqrt(0.073 - y * y), 0.012], 0x5a4a48, [0, y, 0], { rot: [1.57, 0, 0] });
  add(p.head, 'sph', [0.16, 14], PIT, [0, 0.08, 0.16], { scale: [1.15, 0.85, 0.8] }); add(p.head, 'sph', [0.115, 14], 0xf0e2d0, [0, 0.08, 0.2]); glow(p.head, 0.06, 0xb48cff, [0, 0.08, 0.285], { scale: [1, 1, 0.5] }); add(p.head, 'sph', [0.03], PIT, [0, 0.08, 0.32], { scale: [0.5, 1.5, 0.4] }); for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3; vine(p.head, [[Math.sin(a) * 0.06, 0.08 + Math.cos(a) * 0.06, 0.298], [Math.sin(a + 0.2) * 0.09, 0.08 + Math.cos(a + 0.2) * 0.09, 0.27]], 0.007, 0.004, SAP); }      // bloodshot
  add(p.head, 'sph', [0.12, 12], PIT, [0, -0.14, 0.17], { scale: [1.3, 0.62, 0.7] }); teeth(p.head, 8, 0.12, -0.085, 0.24, 0.085, 1); teeth(p.head, 7, 0.1, -0.2, 0.22, 0.075, -1); drip(p.head, 0.07, -0.2, 0.22, 0.13, 0.011);
  vine(p.head, [[0.05, 0.27, 0.05], [0.12, 0.21, 0.14], [0.1, 0.15, 0.2]], 0.014, 0.006, PIT); vine(p.head, [[-0.15, 0.2, 0.12], [-0.22, 0.08, 0.13], [-0.2, -0.05, 0.17]], 0.012, 0.006, PIT);      // cracks
  for (const s of SIDES) { vine(p.head, [[s * 0.06, 0.24, 0], [s * 0.15, 0.42, 0.05], [s * 0.28, 0.44, 0.1], [s * 0.33, 0.34, 0.14]], 0.022, 0.008, FUR, 1);
    const w = pivot(p.body, s * 0.18, 0.92, -0.08); p[s < 0 ? 'wingR' : 'wingL'] = w; for (let i = 0; i < 6; i++) { const a = 1.25 - i * 0.44, l = [0.52, 0.6, 0.5, 0.4, 0.46, 0.33][i], x = s * Math.cos(a) * l, y = Math.sin(a) * l; vine(w, [[0, 0, 0], [x * 0.5, y * 0.5 + 0.04, 0], [x, y, 0.02]], 0.02, 0.006, BONE); if (i < 5 && !(s > 0 && i === 2)) add(w, 'cone', [0.12, l * 0.8, 3], i % 2 ? 0x4a2a4c : 0x6b3a52, [s * Math.cos(a - 0.2) * l * 0.5, Math.sin(a - 0.2) * l * 0.5, -0.01], { rot: [0, 0, (s > 0 ? a - 0.2 : Math.PI - a + 0.2) + 1.57], scale: [1, 1, 0.08] }); } eyeball(w, s * 0.27, 0.17, 0.03, 0.045, 0xff7a4a); }      // rags between bones, one wing torn
  p.tail = pivot(p.body, 0, 0.68, 0); for (let i = 0; i < 6; i++) { const x = -0.15 + i * 0.06; vine(p.tail, [[x, 0.02, 0], [x * 1.7, -0.13, 0.06], [x * 1.1, -0.27, -0.02], [x * 2, -0.4 - i % 3 * 0.07, 0.05]], 0.02, 0.006, i % 2 ? FUR : MEAT); }
  return m;
}
export function gnarlwick() {                               // half dead tree, half stag, with an old skull for a face
  const m = start(), { p } = m;
  for (const s of SIDES) {
    const l = pivot(p.body, s * 0.2, 0.62, 0); p[s < 0 ? 'legL' : 'legR'] = l; vine(l, [[0, 0.05, 0], [s * 0.12, -0.16, 0.14], [s * 0.04, -0.38, -0.1], [s * 0.07, -0.57, 0.05]], 0.12, 0.055, WOOD, 1); vine(l, [[0, 0, 0.05], [s * 0.09, -0.16, 0.17], [s * 0.04, -0.34, -0.03]], 0.045, 0.02, MEAT); for (const q of SIDES) add(l, 'cone', [0.06, 0.2, 5], PIT, [s * 0.07 + q * 0.05, -0.56, 0.13], { rot: [1.4, 0, 0] });
    const a = pivot(p.body, s * 0.42, 1.24, 0); p[s < 0 ? 'armR' : 'armL'] = a; vine(a, [[0, 0, 0], [s * 0.2, -0.16, -0.03], [s * 0.13, -0.5, 0.08], [s * 0.2, -0.78, 0.16]], 0.1, 0.055, WOOD2, 1); vine(a, [[0, -0.02, 0.05], [s * 0.18, -0.2, 0.04], [s * 0.13, -0.46, 0.12]], 0.035, 0.015, MEAT); for (const q of [-1.5, -0.5, 0.5, 1.5]) vine(a, [[s * 0.2, -0.78, 0.16], [s * 0.2 + q * 0.08, -0.92, 0.27], [s * 0.2 + q * 0.09, -1.1, 0.22]], 0.032, 0.006, BONE); for (let i = 0; i < 3; i++) drip(a, s * (0.05 + i * 0.05), -0.12 - i * 0.12, 0, 0.18 + i * 0.05, 0.014, 0x3a3f30);
    vine(p.body, [[s * 0.3, 0.98, 0.18], [s * 0.42, 0.84, 0.36], [s * 0.26, 0.74, 0.5]], 0.05, 0.025, WOOD2, 1); for (const q of [-1, 0, 1]) add(p.body, 'cone', [0.014, 0.16, 5], BONE, [s * 0.24 + q * 0.035, 0.72, 0.58], { rot: [1.7, 0, q * 0.3] });      // a second, smaller pair of arms
  }
  add(p.body, 'sph', [0.24, 14], MEAT, [0, 0.98, -0.02], { scale: [1, 1.35, 0.7] }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39; vine(p.body, Array.from({ length: 6 }, (_, j) => { const t = j / 5, w = a + t * 0.7, r = 0.15 + 0.23 * Math.sin(0.35 + t * 2.4); return [Math.sin(w) * r, 0.56 + t * 0.8, Math.cos(w) * r * 0.75 - 0.04]; }), 0.055, 0.06, i % 2 ? WOOD : WOOD2, 3); }
  for (let i = 0; i < 5; i++) for (const s of SIDES) vine(p.body, [[s * 0.33, 1.24 - i * 0.12, 0.08], [s * 0.27, 1.21 - i * 0.12, 0.27], [s * 0.07, 1.14 - i * 0.12, 0.35]], 0.034, 0.012, BONE);      // the ribs do not quite meet
  glow(p.body, 0.13, 0xff4a3a, [0, 0.98, 0.18]); for (let i = 0; i < 5; i++) drip(p.body, -0.2 + i * 0.1, 0.72, 0.24, 0.12 + i % 3 * 0.09, 0.018);
  p.head = pivot(p.body, 0, 1.54, 0.14); add(p.head, 'sph', [0.25, 14], WOOD, [0, 0.02, -0.09]); add(p.head, 'sph', [0.22, 16], BONE, [0, 0.04, 0.07], { scale: [0.9, 1.05, 0.75] }); add(p.head, 'cone', [0.15, 0.42, 7], BONE, [0, -0.19, 0.17], { rot: [2.75, 0, 0], scale: [1, 1, 0.7] }); 
  for (const s of SIDES) { add(p.head, 'sph', [0.08], PIT, [s * 0.105, 0.05, 0.19], { scale: [1, 1.35, 0.6], rot: [0, 0, s * 0.45] }); glow(p.head, 0.028, 0xff5a3a, [s * 0.1, 0.04, 0.235]); drip(p.head, s * 0.1, -0.03, 0.235, 0.2, 0.013); add(p.head, 'sph', [0.028], PIT, [s * 0.035, -0.23, 0.265], { scale: [0.7, 1.7, 0.6] }); for (let i = 0; i < 5; i++) add(p.head, 'cone', [0.013, 0.09, 5], BONE, [s * (0.1 - i * 0.015), -0.24 - i * 0.03, 0.16 + i * 0.015], { rot: [Math.PI, 0, 0] }); }
  vine(p.head, [[0.02, 0.26, 0.12], [0.07, 0.17, 0.22], [0.02, 0.08, 0.245], [0.05, -0.04, 0.25]], 0.014, 0.006, PIT); p.jaw = pivot(p.head, 0, -0.22, 0.02); add(p.jaw, 'cone', [0.11, 0.3, 6], BONE, [0, -0.13, 0.1], { rot: [2.6, 0, 0], scale: [1, 1, 0.45] }); teeth(p.jaw, 7, 0.08, -0.1, 0.17, 0.11, -1); 
  for (let i = -3; i <= 3; i++) vine(p.head, [[i * 0.05, -0.12, -0.05], [i * 0.075, -0.4, 0], [i * 0.06, -0.66 + Math.abs(i) * 0.07, 0.05]], 0.026, 0.006, i % 2 ? 0x3a3f30 : FUR);      // a beard of dead moss
  p.horns = pivot(p.head, 0, 0.22, -0.05); for (const s of SIDES) { vine(p.horns, [[s * 0.1, 0, 0], [s * 0.27, 0.19, 0], [s * 0.3, 0.43, -0.04], [s * 0.48, 0.6, 0], [s * 0.44, 0.84, 0.03]], 0.055, 0.01, WOOD2, 1); vine(p.horns, [[s * 0.27, 0.22, 0], [s * 0.47, 0.27, 0.06], [s * 0.62, 0.46, 0.05]], 0.04, 0.008, WOOD2, 1); vine(p.horns, [[s * 0.3, 0.42, 0], [s * 0.16, 0.57, 0.04], [s * 0.19, 0.76, 0.03]], 0.035, 0.008, WOOD2); for (const [x, y, l] of [[0.46, 0.28, 0.26], [0.4, 0.52, 0.34], [0.2, 0.55, 0.2]]) drip(p.horns, s * x, y, 0.03, l, 0.014, x > 0.45 ? SAP : 0x3a3f30); }
  return sized(m, 1.7);
}
export function mamaBramble() { const m = start(); rootDog(m.p, true); return sized(m, 2.7); }
export function nightwhisper() {                            // a broken moon mask, over a hole full of eyes
  const m = start(), { p } = m, NIGHT = 0x15101f, NIGHT2 = 0x241a34, MOON = 0xcfc3a0;
  add(p.body, 'cone', [0.55, 1.35, 14], NIGHT, [0, 0.85, 0]); for (let i = 0; i < 16; i++) { const a = i * 0.3927, h = (i * 37 % 10) / 10, x = Math.sin(a), z = Math.cos(a); vine(p.body, [[x * 0.13, 1.4, z * 0.13], [x * 0.34, 0.95, z * 0.34], [x * (0.52 + h * 0.08), 0.5, z * (0.52 + h * 0.08)], [Math.sin(a + 0.15) * 0.66, 0.22 - h * 0.12, Math.cos(a + 0.15) * 0.66]], 0.075, 0.03, i % 3 ? NIGHT2 : 0x35203c); }      // rags, not cloth
  for (const [x, y, z, r] of [[-0.13, 1.02, 0.35, 0.035], [0.12, 0.88, 0.4, 0.045], [-0.05, 0.7, 0.47, 0.032], [0.24, 0.62, 0.45, 0.03], [-0.27, 0.58, 0.44, 0.04], [0.04, 0.5, 0.55, 0.028]]) eyeball(p.body, x, y, z, r, 0xe8d48a);      // it has eyes all down its front
  p.tail = pivot(p.body, 0, 0.32, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = Math.sin(a), z = Math.cos(a), k = i % 3 * 0.08; vine(p.tail, [[x * 0.45, 0, z * 0.45], [x * 0.6, -0.1, z * 0.6], [x * (0.52 + k), -0.21, z * (0.52 + k)], [x * (0.75 + k), -0.29, z * (0.75 + k)]], 0.055, 0.012, i % 2 ? NIGHT2 : MEAT, i % 2 ? 1 : 0); }
  for (let i = 0; i < 9; i++) { const a = i * 0.698; add(p.body, 'cone', [0.05, 0.32, 5], i % 2 ? 0x35203c : NIGHT2, [Math.sin(a) * 0.23, 1.44, Math.cos(a) * 0.23], { rot: [Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7] }); }
  p.head = pivot(p.body, 0, 1.7, 0.06); add(p.head, 'sph', [0.27, 18], PIT, [0.03, 0, -0.05]);
  for (let i = 0; i < 13; i++) { if (i === 8) continue; const a = 0.55 + i / 12 * 5.1, w = Math.sin(i / 12 * Math.PI); add(p.head, 'gem', [0.045 + 0.095 * w, 1], i % 4 === 1 ? 0xa89a7a : MOON, [Math.cos(a) * 0.3 - (i > 8 ? 0.03 : 0), Math.sin(a) * 0.33, 0.05], { scale: [1, 1.15, 0.7], rot: [0, 0, a] }); }      // the crescent, with a piece missing
  vine(p.head, [[-0.38, 0.12, 0.13], [-0.27, 0.06, 0.15], [-0.31, -0.05, 0.15], [-0.22, -0.13, 0.15]], 0.013, 0.006, PIT); drip(p.head, -0.2, -0.24, 0.12, 0.2, 0.018); drip(p.head, -0.3, -0.12, 0.13, 0.14, 0.014);
  for (const [x, y, r, c] of [[-0.07, 0.08, 0.055, 0xffe08a], [0.15, 0.06, 0.045, 0xffe08a], [0.05, 0.16, 0.026, 0xff5a4a], [0.21, 0.15, 0.022, 0xff5a4a], [-0.02, -0.02, 0.02, 0xff5a4a]]) eyeball(p.head, x, y, 0.2, r, c);
  { const M = pivot(p.head, 0.04, -0.12, 0.2); add(M, 'sph', [0.13, 12], MEAT, [0, 0, -0.04], { scale: [1.15, 0.55, 0.4] }); teeth(M, 10, 0.15, 0.055, 0.01, 0.1, 1); teeth(M, 9, 0.13, -0.065, 0.01, 0.09, -1); drip(M, 0.07, -0.05, 0.02, 0.16); }                              // far too many teeth
  for (const s of SIDES) { const a = pivot(p.body, s * 0.55, 1.14, 0.05); p[s < 0 ? 'armR' : 'armL'] = a; vine(a, [[-s * 0.3, 0.1, -0.05], [s * 0.1, 0.02, -0.04], [s * 0.05, -0.28, 0.06]], 0.045, 0.028, BONE); add(a, 'gem', [0.075, 1], BONE, [s * 0.05, -0.32, 0.07], { scale: [1.2, 1, 0.6] }); for (const q of [-1.5, -0.5, 0.5, 1.5]) vine(a, [[s * 0.05 + q * 0.035, -0.36, 0.08], [s * 0.05 + q * 0.075, -0.52, 0.17], [s * 0.05 + q * 0.07, -0.72 + Math.abs(q) * 0.04, 0.12]], 0.02, 0.005, BONE); vine(a, [[-s * 0.02, -0.32, 0.08], [-s * 0.1, -0.42, 0.16], [-s * 0.09, -0.52, 0.17]], 0.019, 0.005, BONE); }      // long bony fingers
  p.ring = pivot(p.body, 0, 0.95, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, q = pivot(p.ring, Math.sin(a) * 1, Math.sin(i * 2.1) * 0.14, Math.cos(a) * 1); add(q, 'cyl', [0.045, 0.055, 0.16 + i % 3 * 0.05, 8], 0xb8a58c, [0, 0, 0]); drip(q, 0.045, 0.03, 0.02, 0.15, 0.014, 0xb8a58c); add(q, 'cone', [0.035, 0.12, 6], i % 2 ? 0xff6a3a : 0xb48cff, [0, 0.16 + i % 3 * 0.025, 0], { glow: 1 }); }      // candles, nearly burnt out
  santaHat(p, 0.36, 0.86); p.hat.rotation.z = -0.22; p.hat.position.x = 0.08;
  return sized(m, 1.75);
}

// ---------------------------------------------------------- small things ---
export const SMALL = {
  battlecup: () => { const g = new T.Group(); add(g, 'cyl', [0.24, 0.3, 0.14, 16], 0x6b4526, [0, 0.07, 0]); add(g, 'box', [0.5, 0.6, 0.1, 0.06], RED, [0, 0.5, 0]); add(g, 'cone', [0.35, 0.3, 4], RED, [0, 0.1 + 0.02, 0], { rot: [Math.PI, Math.PI / 4, 0], scale: [1, 0.6, 0.2] }); for (const s of [-1, 1]) { add(g, 'cyl', [0.03, 0.03, 1, 8], GOLD, [0, 0.55, -0.08], { rot: [0, 0, s * 0.7] }); add(g, 'sph', [0.07, 10], WHITE, [s * 0.32, 0.93, -0.08]); } add(g, 'sph', [0.12, 12], GOLD, [0, 0.55, 0.06], { scale: [1, 1, 0.4] }); return g; },
  rocket: () => { const g = new T.Group(); add(g, 'cyl', [0.17, 0.2, 0.62, 16], WHITE, [0, 0.45, 0]); add(g, 'cone', [0.17, 0.32, 16], RED, [0, 0.92, 0]); add(g, 'cyl', [0.1, 0.15, 0.12, 14], 0x3a3550, [0, 0.1, 0]); add(g, 'sph', [0.07, 12], 0x4da6ff, [0, 0.58, 0.14]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; add(g, 'box', [0.03, 0.26, 0.17, 0.01], GOLD, [Math.sin(a) * 0.25, 0.2, Math.cos(a) * 0.25], { rot: [0, a, 0] }); } return g; },
  chipstack: () => { const g = new T.Group(); for (let i = 0; i < 6; i++) add(g, 'cyl', [0.24, 0.24, 0.08, 18], i % 2 ? WHITE : [RED, GOLD, 0x2f8bff][i / 2], [i % 2 * 0.03, 0.04 + i * 0.085, 0]); return g; },
  nightcap: () => { const g = new T.Group(); add(g, 'cone', [0.34, 0.75, 14], 0x5a7ad8, [0, 0.5, 0], { rot: [0, 0, -0.25] }); add(g, 'tor', [0.32, 0.09], WHITE, [0, 0.14, 0], { rot: [Math.PI / 2, 0, 0] }); add(g, 'sph', [0.12, 10], WHITE, [0.13, 0.9, 0]); for (const [x, y] of [[-0.12, 0.35], [0.1, 0.5], [0, 0.68]]) add(g, 'sph', [0.045, 8], 0xffd35c, [x, y, 0.24 - y * 0.12], { glow: 1 }); return g; },
  pillow: () => { const g = new T.Group(); add(g, 'sph', [0.34, 14], 0xffffff, [0, 0, 0], { scale: [1.15, 0.42, 0.85] }); for (const x of [-1, 1]) for (const z of [-1, 1]) add(g, 'sph', [0.1, 8], 0xf3f6ff, [x * 0.31, 0, z * 0.22]); add(g, 'raw', [0.1, 0.02, 0.5], 0xff8fb0, [-0.12, 0.13, 0]); add(g, 'raw', [0.1, 0.02, 0.5], 0x7fc4ff, [0.12, 0.13, 0]); return g; },
  boomerang: () => { const g = new T.Group(); for (const s of SIDES) { const c = candyCane(0.42, 0.055, s > 0 ? RED : 0x23a558); c.rotation.y = s * 0.85; g.add(c); } add(g, 'sph', [0.085], GOLD, [0, 0, 0]); return g; },
  treesword: () => { const g = new T.Group(); shape(g, 'cyl', [0.045, 0.045, 0.34, 8], 0x8a5a34, [0, 0, 0.1], { rot: [1.57, 0, 0] }); add(g, 'raw', [0.3, 0.07, 0.07], GOLD, [0, 0, 0.27]); for (let i = 0; i < 4; i++) { add(g, 'cone', [0.23 - i * 0.045, 0.34, 10], i % 2 ? 0x2a9d5a : 0x1f8c4c, [0, 0, 0.46 + i * 0.2], { rot: [1.57, 0, 0] }); for (let j = 0; j < 4; j++) { const a = j * 1.57 + i * 0.7, r = 0.2 - i * 0.042; glow(g, 0.032, [RED, GOLD, 0x4da6ff, 0xff7ad0][(i + j) % 4], [Math.sin(a) * r, Math.cos(a) * r, 0.35 + i * 0.2]); } } const s = pivot(g, 0, 0, 1.28); s.rotation.x = 1.57; star(s, 0.13, GOLD, 1); return g; },
  envelope: () => { const g = new T.Group(); add(g, 'raw', [0.36, 0.05, 0.25], 0xfff6e0, [0, 0, 0]); add(g, 'raw', [0.24, 0.02, 0.03], 0xc9b48a, [-0.08, 0.035, 0], { rot: [0, 0.7, 0] }); add(g, 'raw', [0.24, 0.02, 0.03], 0xc9b48a, [0.08, 0.035, 0], { rot: [0, -0.7, 0] }); add(g, 'sph', [0.055], RED, [0, 0.03, 0.04]); return g; },
  spore: () => { const g = new T.Group(); add(g, 'gem', [0.2, 1], 0x7a4fc0, [0, 0, 0]); for (let i = 0; i < 7; i++) { const a = i * 2.4, y = -0.15 + i * 0.05, r = Math.sqrt(0.04 - y * y); glow(g, 0.045, TEAL, [Math.sin(a) * r, y, Math.cos(a) * r]); } return g; },
  gravyshot: () => { const g = new T.Group(); add(g, 'sph', [0.17], 0x8a4a1e, [0, 0, 0], { scale: [1, 0.9, 1.35] }); add(g, 'sph', [0.1], 0xa8632c, [0.05, 0.08, 0.08]); add(g, 'sph', [0.07], 0x8a4a1e, [-0.06, -0.03, -0.24]); return g; },
  moonbeam: () => { const g = new T.Group(); for (let i = 0; i < 7; i++) { const a = 0.7 + i / 6 * 4.6, w = Math.sin((i + 0.5) / 7 * Math.PI); glow(g, 0.04 + 0.05 * w, 0xfff0a8, [Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0]); } glow(g, 0.06, VIOLET, [0.05, 0, 0]); return g; },
  coal: () => { const g = new T.Group(); add(g, 'gem', [0.3, 0], 0x2a2530, [0, 0, 0]); add(g, 'gem', [0.2, 0], 0x443c50, [0.14, 0.1, 0.05]); glow(g, 0.08, 0xff7a2c, [-0.08, 0.12, 0.2]); return g; },
  icicle: () => { const g = new T.Group(); add(g, 'cone', [0.24, 1.2, 6], 0x9fe0ff, [0, 0, 0], { rot: [Math.PI, 0, 0] }); add(g, 'sph', [0.24], WHITE, [0, 0.6, 0], { scale: [1, 0.4, 1] }); return g; },
  tendril: () => { const g = new T.Group(); vine(g, curl(0, -0.1, 0, 0.55, 0.15, 1.7, 10), 0.2, 0.045, WOOD2, 2); vine(g, curl(0.1, -0.1, 0, -0.5, 0.2, 1.1, 8), 0.13, 0.03, WOOD, 2); vine(g, curl(0, -0.1, 0.1, 0.1, 0.5, 0.8, 8), 0.11, 0.03, MOSS); return g; },
  // The dark door: a ring of roots, with something swirly inside.
  portal: () => { const g = new T.Group(); for (let k = 0; k < 3; k++) vine(g, Array.from({ length: 19 }, (_, i) => { const a = i / 18 * 6.4 + k, r = 1 + Math.sin(i * 1.3 + k * 2) * 0.09; return [Math.sin(a) * r * 0.85, 1.15 + Math.cos(a) * r * 1.1, Math.sin(i + k) * 0.1]; }), 0.1, 0.07, k ? WOOD2 : WOOD, 3); for (const s of SIDES) vine(g, curl(s * 0.7, 0, 0.1, s * 0.6, 0.3, 0.9), 0.12, 0.03, WOOD); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; glow(g, 0.055, i % 2 ? TEAL : VIOLET, [Math.sin(a) * 0.95, 1.15 + Math.cos(a) * 1.2, 0.12]); } return g; },
  crack: () => { const g = new T.Group(), P = [[0, 0.05, 0], [0.09, 0.22, 0], [-0.05, 0.36, 0], [0.08, 0.52, 0], [0, 0.72, 0]]; vine(g, P, 0.035, 0.015, 0x9a6cff, 0, { glow: 1 }); vine(g, [P[2], [-0.2, 0.42, 0], [-0.26, 0.55, 0]], 0.022, 0.01, 0x9a6cff, 0, { glow: 1 }); return g; },
  sprout: () => { const g = new T.Group(); vine(g, curl(-0.15, 0, 0, -0.35, 0.25, 0.3, 7), 0.035, 0.012, WOOD2); vine(g, curl(0.12, 0, 0, 0.3, 0.3, 0.22, 7), 0.03, 0.012, WOOD); return g; },
};
export const PEOPLE2 = { giftHop, crossCard, pal0: () => pal(0), pal1: () => pal(1), thornpup, thornhound: thornpup, sporecap, dreamling, gnarlwick, mamaBramble, nightwhisper };
