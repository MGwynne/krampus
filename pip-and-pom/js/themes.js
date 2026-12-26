// ---------------------------------------------------------------------------
// themes.js: the colours and scenery of each floor. Every scenery function draws one
// thing, one tile wide. h is a number from 0 to 1, so copies look a little different.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add as shape, pivot, candyCane } from '../../game/js/models.js';
import { star, bauble, thing } from './models.js';
import { vine, curl } from './creatures.js';

// Scenery is everywhere, so it is made of simpler shapes than the characters: small boxes have
// sharp corners, and balls have fewer sides.
function add(g, kind, size, color, pos, o) {
  if (kind === 'box' && Math.min(...size.slice(0, 3)) < 0.5) return shape(g, 'raw', size.slice(0, 3), color, pos, o);
  if (kind === 'sph') return shape(g, 'sph', [size[0], size[0] < 0.1 ? 6 : Math.min(size[1] || 12, 10)], color, pos, o);
  if (['cyl', 'cone'].includes(kind)) { const k = kind === 'cyl' ? 3 : 2, r = size[0]; return shape(g, kind, [...size.slice(0, k), Math.min(size[k] || 14, r < 0.1 ? 6 : r < 0.3 ? 9 : 20)], color, pos, o); }
  return shape(g, kind, size, color, pos, o);
}
function gift(c, r, s) { const g = new T.Group(); add(g, 'raw', [s, s * 0.8, s], c, [0, s * 0.4, 0]); add(g, 'raw', [s * 1.03, s * 0.82, s * 0.18], r, [0, s * 0.4, 0]); add(g, 'raw', [s * 0.18, s * 0.82, s * 1.03], r, [0, s * 0.4, 0]); for (const k of [-1, 1]) add(g, 'sph', [s * 0.15], r, [k * s * 0.15, s * 0.88, 0], { scale: [1.2, 0.7, 0.6] }); return g; }
const C = [0xff4b5c, 0xffc93c, 0x3fbf6a, 0x3d9be8, 0xd964c8], SNOW = 0xf6fbff, WOOD = 0xb9793e, pick = h => C[Math.floor(h * 4.99)];
const put = (g, o, x = 0, y = 0, z = 0, r = 0) => { o.position.set(x, y, z); o.rotation.y = r; g.add(o); return o; };
const presents = (g, h) => { put(g, gift(pick(h), 0xffffff, 0.6), -0.12, 0, 0.05, h); put(g, gift(pick((h * 7) % 1), 0xffc93c, 0.38), 0.28, 0, -0.2, h * 5); if (h > 0.4) put(g, gift(pick((h * 13) % 1), 0xffffff, 0.32), -0.1, 0.5, 0.05, h * 9); };
const cane = (g, h) => { const c = candyCane(1.3, 0.12, h > 0.5 ? 0xe2273b : 0x23a558); c.rotation.x = -Math.PI / 2; const o = pivot(g); o.rotation.y = h > 0.5 ? 1.57 : -1.57; o.add(c); };
const firtree = (snow, lights) => (g, h) => {
  const k = 0.85 + h * 0.3; add(g, 'cyl', [0.12, 0.15, 0.4], 0x7a4a26, [0, 0.2, 0]);
  for (let i = 0; i < 3; i++) { add(g, 'cone', [(0.62 - i * 0.15) * k, 0.72, 9], i % 2 ? 0x2a9d5a : 0x208a4c, [0, 0.62 + i * 0.42, 0]); if (snow) add(g, 'cone', [(0.44 - i * 0.11) * k, 0.42, 9], SNOW, [0, 0.82 + i * 0.42, 0]); if (lights) for (let j = 0; j < 5; j++) { const a = j * 1.257 + i; add(g, 'sph', [0.055, 8], C[(j + i) % 5], [Math.sin(a) * (0.52 - i * 0.14), 0.42 + i * 0.42, Math.cos(a) * (0.52 - i * 0.14)], { glow: 1 }); } }
  if (lights) { const s = pivot(g, 0, 1.92, 0); star(s, 0.17, 0xffe27a, 1); }
};
const giantTree = (g, h) => { const o = pivot(g); o.scale.setScalar(1.35); firtree(false, true)(o, h); };
const shelf = (g, h) => {
  add(g, 'box', [0.98, 1.25, 0.12, 0.03], 0xe89a4c, [0, 0.62, -0.3]); for (const s of [-1, 1]) add(g, 'box', [0.09, 1.3, 0.62, 0.03], 0xd9843a, [s * 0.46, 0.65, 0]);
  for (let k = 0; k < 3; k++) { add(g, 'box', [0.92, 0.07, 0.6, 0.02], 0xd9843a, [0, 0.1 + k * 0.5, 0]); for (let i = 0; i < 3 && k < 2; i++) { const c = C[Math.floor(h * 17 + k * 3 + i * 2) % 5], x = -0.27 + i * 0.27; if ((i + k) % 2) add(g, 'sph', [0.12, 10], c, [x, 0.27 + k * 0.5, 0.08]); else add(g, 'box', [0.2, 0.2, 0.2, 0.04], c, [x, 0.25 + k * 0.5, 0.08]); } }
  add(g, 'sph', [0.16, 12], 0xa8693a, [0, 1.3, 0.05]); add(g, 'sph', [0.12, 12], 0xa8693a, [0, 1.52, 0.05]); for (const s of [-1, 1]) add(g, 'sph', [0.05, 8], 0xa8693a, [s * 0.1, 1.62, 0.05]);
};
const machine = (g, h) => {
  add(g, 'box', [0.92, 0.75, 0.8, 0.12], pick(h), [0, 0.38, 0]); add(g, 'cyl', [0.12, 0.12, 0.5], 0xffc93c, [0.25, 0.95, -0.1]); add(g, 'dome', [0.18], 0xffffff, [0.25, 1.18, -0.1]);
  add(g, 'cyl', [0.24, 0.24, 0.1, 18], 0xffffff, [-0.1, 0.45, 0.4], { rot: [Math.PI / 2, 0, 0] }); add(g, 'box', [0.05, 0.2, 0.05], 0xe2273b, [-0.1, 0.5, 0.46], { rot: [0, 0, -0.7] }); for (let i = 0; i < 3; i++) add(g, 'sph', [0.05, 8], C[i], [0.3, 0.25 + i * 0.16, 0.41], { glow: 1 });
};
const blocks = (g, h) => [[-0.22, 0.22, 0.1], [0.24, 0.22, -0.1], [0, 0.65, 0]].forEach(([x, y, z], i) => { add(g, 'box', [0.43, 0.43, 0.43, 0.06], C[(i + Math.floor(h * 9)) % 5], [x, y, z], { rot: [0, h * 2 + i, 0] }); });
const bunk = (g, h) => {
  for (const x of [-0.45, 0.45]) for (const z of [-0.4, 0.4]) add(g, 'box', [0.09, 1.25, 0.09, 0.02], 0xffffff, [x, 0.62, z]);
  for (const y of [0.3, 0.92]) { add(g, 'box', [0.94, 0.14, 0.86, 0.05], pick((h + y) % 1), [0, y, 0]); add(g, 'box', [0.94, 0.05, 0.3, 0.02], 0xffffff, [0, y + 0.08, 0.05]); add(g, 'sph', [0.18, 10], 0xffffff, [0, y + 0.14, -0.28], { scale: [1.5, 0.5, 0.8] }); }
};
const target = g => { for (const s of [-1, 1]) add(g, 'box', [0.08, 0.9, 0.08], WOOD, [s * 0.25, 0.42, -0.12], { rot: [0.2, 0, s * -0.15] }); [[0.44, 0xffffff], [0.35, 0xe2273b], [0.24, 0xffffff], [0.12, 0xffc93c]].forEach(([r, c], i) => add(g, 'cyl', [r, r, 0.08, 22], c, [0, 0.85, i * 0.02], { rot: [Math.PI / 2 - 0.3, 0, 0] })); };
const drum = (g, h) => { add(g, 'cyl', [0.38, 0.38, 0.5, 20], pick(h), [0, 0.27, 0]); for (const y of [0.05, 0.5]) add(g, 'cyl', [0.41, 0.41, 0.07, 20], 0xffc93c, [0, y, 0]); add(g, 'cyl', [0.36, 0.36, 0.03, 20], 0xfff6e8, [0, 0.55, 0]); for (const s of [-1, 1]) add(g, 'cap', [0.03, 0.4], WOOD, [s * 0.1, 0.62, 0], { rot: [1.2, s * 0.6, 0] }); };
const ice = (g, h) => { add(g, 'box', [0.95, 0.6, 0.95, 0.12], 0x9fe0ff, [0, 0.3, 0]); add(g, 'box', [0.97, 0.14, 0.97, 0.07], SNOW, [0, 0.62, 0]); if (h > 0.5) add(g, 'box', [0.5, 0.4, 0.5, 0.08], 0xbfeaff, [0.05, 0.85, 0], { rot: [0, h * 3, 0] }); };
const crystal = (g, h) => { for (let i = 0; i < 6; i++) { const a = i * 1.05 + h, r = i ? 0.25 : 0, t = i ? 0.5 + ((i * 37) % 5) * 0.1 : 1.35; add(g, 'cone', [0.16, t, 5], [0x7fd4ff, 0xb9a8ff, 0xc4f0ff][i % 3], [Math.sin(a) * r, t / 2, Math.cos(a) * r], { rot: [Math.cos(a) * r * 1.2, 0, -Math.sin(a) * r * 1.2] }); } };
const penguin = g => { add(g, 'sph', [0.3, 16], 0x2f3a5c, [0, 0.38, 0], { scale: [1, 1.2, 0.95] }); add(g, 'sph', [0.24, 14], 0xffffff, [0, 0.35, 0.1], { scale: [0.95, 1.15, 0.9] }); add(g, 'sph', [0.22, 14], 0x2f3a5c, [0, 0.78, 0]); add(g, 'cone', [0.06, 0.16, 8], 0xff9a2c, [0, 0.76, 0.26], { rot: [1.57, 0, 0] }); add(g, 'tor', [0.2, 0.06], 0xe2273b, [0, 0.62, 0], { rot: [1.57, 0, 0] }); for (const s of [-1, 1]) { add(g, 'sph', [0.035, 8], 0xffffff, [s * 0.09, 0.83, 0.18]); add(g, 'sph', [0.08, 8], 0xff9a2c, [s * 0.12, 0.05, 0.14], { scale: [1, 0.5, 1.5] }); } };
const stump = (g, h) => { add(g, 'cyl', [0.3, 0.38, 0.42, 10], 0x8a5a34, [0, 0.2, 0]); add(g, 'cyl', [0.32, 0.3, 0.08, 10], SNOW, [0, 0.43, 0]); if (h > 0.5) { add(g, 'cyl', [0.05, 0.06, 0.18, 8], 0xfff6e8, [0.34, 0.08, 0.2]); add(g, 'dome', [0.14], 0xe2273b, [0.34, 0.15, 0.2]); } };
const rock = (g, h) => { add(g, 'gem', [0.42, 1], 0x8fa3c4, [0, 0.22, 0], { rot: [h * 3, h * 5, 0] }); add(g, 'sph', [0.32, 10], SNOW, [0, 0.46, 0], { scale: [1.1, 0.4, 1] }); };
const lamp = (g, h) => { add(g, 'cyl', [0.07, 0.12, 1.1, 10], 0x2f5a44, [0, 0.55, 0]); add(g, 'sph', [0.2, 14], h > 0.5 ? 0xffe27a : 0xffb0d8, [0, 1.2, 0], { glow: 1 }); add(g, 'cone', [0.2, 0.16, 8], 0x2f5a44, [0, 1.4, 0]); };
const giantBauble = (g, h) => { const o = pivot(g, 0, 0.4, 0); o.rotation.z = h - 0.5; o.add(bauble(0.4, pick(h))); };
const drift = (g, h) => add(g, 'sph', [0.42, 14], SNOW, [0, 0, 0], { scale: [1 + h * 0.4, 0.1, 0.7] });
const rug = c => g => { add(g, 'cyl', [0.7, 0.7, 0.03, 26], 0xffffff, [0, 0.01, 0]); add(g, 'cyl', [0.62, 0.62, 0.035, 26], c, [0, 0.012, 0]); const s = pivot(g, 0, 0.02, 0); s.rotation.x = -Math.PI / 2; s.scale.z = 0.2; star(s, 0.35, 0xffc93c); };

// The Tanglewood: roots, mushrooms that glow, and trees with no leaves.
const DW = 0x3b2a4a, DW2 = 0x5a3f6b, TEAL = 0x5cffd8, LILAC = 0xb48cff;
const knot = (g, h) => { for (let i = 0; i < 3; i++) { const a = h * 6 + i * 2.1; vine(g, Array.from({ length: 7 }, (_, j) => { const k = j / 6; return [Math.sin(a) * (k - 0.5) * 0.85, Math.sin(k * 3.14) * (0.35 + i * 0.12), Math.cos(a) * (k - 0.5) * 0.85]; }), 0.12, 0.08, i % 2 ? DW2 : DW, 2); } };
const shroom = (g, h) => { for (let i = 0; i < 3; i++) { const a = h * 6 + i * 2.1, s = 1 - i * 0.22, x = Math.sin(a) * 0.22, z = Math.cos(a) * 0.22; add(g, 'cyl', [0.06 * s, 0.09 * s, 0.5 * s], 0xcbb9d9, [x, 0.25 * s, z]); add(g, 'dome', [0.26 * s], i % 2 ? 0x2f8a86 : 0x5b3a9c, [x, 0.46 * s, z]); for (let j = 0; j < 4; j++) add(g, 'sph', [0.045 * s], i % 2 ? TEAL : LILAC, [x + Math.sin(j * 1.57 + h) * 0.17 * s, 0.63 * s, z + Math.cos(j * 1.57 + h) * 0.17 * s], { glow: 1 }); } };
const deadTree = (g, h) => { const t = h * 6; vine(g, [[0, 0, 0], [0.1, 0.5, 0.05], [-0.06, 1, 0], [0.08, 1.5, -0.06], [0, 2, 0]], 0.24, 0.08, DW, 3); for (let i = 0; i < 4; i++) { const a = t + i * 1.7, y = 0.9 + i * 0.27; vine(g, [[0, y, 0], [Math.sin(a) * 0.3, y + 0.25, Math.cos(a) * 0.3], [Math.sin(a + 0.4) * 0.55, y + 0.3, Math.cos(a + 0.4) * 0.55], [Math.sin(a + 0.7) * 0.6, y + 0.12, Math.cos(a + 0.7) * 0.6]], 0.09, 0.02, i % 2 ? DW2 : DW); } for (const s of [-1, 1]) vine(g, [[0, 0.1, 0], [s * 0.3, 0.12, 0.15], [s * 0.48, 0, 0.25]], 0.13, 0.04, DW); if (h > 0.5) for (const s of [-1, 1]) add(g, 'sph', [0.05], TEAL, [s * 0.09, 1.05, 0.17], { glow: 1 }); };
const bramble = (g, h) => { for (let i = 0; i < 4; i++) { const a = h * 6 + i * 1.57; vine(g, curl(0, 0, 0, Math.sin(a) * 0.6, Math.cos(a) * 0.6, 1.3 + h * 0.6 - i * 0.15), 0.13, 0.03, i % 2 ? DW2 : DW, 2); } };
const creep = (g, h) => { for (let i = 0; i < 3; i++) { const a = h * 6 + i * 2.1; vine(g, Array.from({ length: 6 }, (_, j) => [Math.sin(a + j * 0.35) * j * 0.13, 0.02, Math.cos(a + j * 0.35) * j * 0.13]), 0.05, 0.02, i ? 0x47345a : 0x2f6b5e); } };
// A swollen pod in a nest of roots, a rotten hollow stump with shelf mushrooms, and a heap of dead roots.
const pod = (g, h) => { add(g, 'sph', [0.3], 0x4a1626, [0, 0.32, 0], { scale: [1, 1.25 + h * 0.3, 1] }); for (let i = 0; i < 6; i++) { const a = i * 1.047 + h * 3; vine(g, [[Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5], [Math.sin(a) * 0.36, 0.22, Math.cos(a) * 0.36], [Math.sin(a + 0.3) * 0.28, 0.5, Math.cos(a + 0.3) * 0.28], [Math.sin(a + 0.6) * 0.1, 0.76 + h * 0.1, Math.cos(a + 0.6) * 0.1]], 0.075, 0.03, i % 2 ? DW2 : DW); } for (let i = 0; i < 3; i++) add(g, 'sph', [0.055], 0xd8344a, [Math.sin(i * 2 + h * 5) * 0.27, 0.3 + i * 0.13, Math.abs(Math.cos(i * 2 + h * 5)) * 0.27], { glow: 1 }); };
const rotStump = (g, h) => { for (let i = 0; i < 7; i++) { const a = i * 0.898, k = 0.35 + ((i * 37 + h * 50) % 10) * 0.055; vine(g, [[Math.sin(a) * 0.36, 0, Math.cos(a) * 0.36], [Math.sin(a) * 0.27, k * 0.5, Math.cos(a) * 0.27], [Math.sin(a) * 0.29, k, Math.cos(a) * 0.29]], 0.14, 0.07, i % 2 ? 0x2c2030 : 0x3a2a35); } for (let i = 0; i < 3; i++) add(g, 'dome', [0.17 - i * 0.03], [0x6b2a3a, 0x54445f, 0x7a3a3a][i], [Math.sin(h * 6 + i) * 0.34, 0.14 + i * 0.15, 0.24], { scale: [1.2, 0.35, 1] }); };
// "rot": what the ground is made of. "sap": the dull red marks. The walls are heaps of the "heap" colours.
const tangle = o => ({ dark: true, paint: 'rot', floor: [0x2b2833, 0x252a30, 0x312833], line: 0x15131b, rot: ['#1b2226', '#2d2030', '#20261f', '#120f17'], sap: '#8a1f2c', heap: [0x241b2c, 0x2f2236, 0x1d2526, 0x35202c], strands: [0x3b2a45, 0x4c3552, 0x28403a, 0x55293a], wall: [0x241b2c, 0x2f2236], cap: 0x241b2c, mat: 0x1d1a24, ground: 0x0c0a10, bg: 0x0c0a12, sky: 0xa9b0d8, earth: 0x3a2733, sun: 0xb4cfe6, light: 0.85, weather: 190, flake: 0xb9b0a4, stripes: [0x4c3552, 0x2a1c2e], low: [knot, shroom, pod, rotStump], tall: [deadTree, bramble], outside: [deadTree, bramble, rotStump, deadTree], deco: creep, ...o });

// The glitch world: things made of pixels, and some of them have slipped. "glitch" makes bits of the floor flicker (world.js).
const CYAN = 0x39f3ff, PINK = 0xff3fd0, VIOLET = 0x6a4fd8, slip = i => (i % 3 === 1 ? 0.12 : i % 5 === 3 ? -0.1 : 0);
const pixels = (g, h) => { for (let i = 0; i < 7; i++) { const s = 0.18 + (i * 37 + Math.floor(h * 50)) % 4 * 0.06; add(g, 'raw', [s, s, s], [CYAN, VIOLET, PINK, 0x3a2f7a][(i + Math.floor(h * 9)) % 4], [Math.sin(i * 2.4 + h * 6) * 0.27, s / 2 + (i > 4 ? 0.42 : 0), Math.cos(i * 2.4 + h * 6) * 0.25], { glow: i % 3 ? 0 : 0.8 }); } };
const pixelTree = (g, h) => { add(g, 'raw', [0.2, 0.4, 0.2], 0x7a4a26, [0, 0.2, 0]); for (let i = 0; i < 7; i++) add(g, 'raw', [0.98 - i * 0.14, 0.21, 0.98 - i * 0.14], i === 2 + Math.floor(h * 3) ? PINK : i % 2 ? 0x1fae8a : 0x178f78, [slip(i + Math.floor(h * 5)), 0.5 + i * 0.21, 0]); add(g, 'raw', [0.16, 0.16, 0.16], CYAN, [0, 2.02, 0], { glow: 1 }); };
const errorSign = (g, h) => { const o = pivot(g, 0, 0, 0); o.rotation.x = -0.12; for (let i = 0; i < (h > 0.5 ? 3 : 2); i++) { const x = i * 0.1 - 0.08, y = 0.5 + i * 0.12, z = i * 0.09 - 0.1; add(o, 'raw', [0.8, 0.56, 0.05], 0xdfe4f2, [x, y, z]); add(o, 'raw', [0.8, 0.12, 0.06], i % 2 ? VIOLET : 0x2f6bff, [x, y + 0.22, z]); add(o, 'raw', [0.08, 0.08, 0.07], 0xff4b5c, [x + 0.33, y + 0.22, z]); for (const k of [-1, 1]) add(o, 'raw', [0.26, 0.06, 0.06], 0xff4b5c, [x, y - 0.05, z + 0.005 * k + 0.004], { rot: [0, 0, k * 0.785] }); } add(g, 'raw', [0.5, 0.24, 0.3], 0x3a2f7a, [0, 0.12, -0.05]); };
const computer = g => { const o = thing('computer'); o.scale.setScalar(0.72); g.add(o); };

// Inside the sack. In one room everything stands on its head.
const upside = fn => (g, h) => { const o = pivot(g, 0, 1.5, 0); o.rotation.x = Math.PI; fn(o, h); }, inSack = o => ({ paint: 'planks', floor: [0xb98a5c, 0xae7f52, 0xc49668], line: 0x8a6038, wall: [0x8a5a3a, 0x7a4e30], cap: 0xffc93c, mat: 0x7a3f9a, ground: 0x5a3a28, bg: 0x5a3a28, sky: 0xffeeda, earth: 0x9a7050, sun: 0xffe9c8, weather: 30, low: [presents, blocks, drum], tall: [shelf, machine, giantTree], outside: [presents, blocks, drum], deco: rug(0x7a3f9a), ...o });

export const THEMES = {
  glitch: { glitch: true, paint: 'glitch', floor: [0x2d2358, 0x261d4d, 0x33286a], line: 0x4a3aa0, wall: [0x4b2fa6, 0x3f2790], cap: PINK, mat: 0x6a2fc0, ground: 0x120c2a, bg: 0x120c2a, sky: 0xe8dcff, earth: 0x4a3a8a, sun: 0xf0e6ff, weather: 160, flake: CYAN, low: [pixels, errorSign, pixels], tall: [pixelTree, computer, pixelTree], outside: [pixelTree, pixels], deco: rug(0x7a3fd0), bulbs: [CYAN, PINK, 0xffffff, VIOLET] },
  cyber: { paint: 'check', floor: [0x235460, 0x1d4853], line: 0x2fd8ae, wall: [0x3a4f8a, 0x33467c], cap: 0x4dffb0, mat: 0x4dffb0, ground: 0x10262e, bg: 0x10262e, sky: 0xe4fff8, earth: 0x3a6a78, sun: 0xeafff8, weather: 120, flake: 0x4dffb0, low: [machine, presents], tall: [machine, lamp], outside: [machine], deco: rug(0x1f8c7a) },
  sack: inSack({}), flip: inSack({ floor: [0x9a7fc4, 0x8d72b8, 0xa78dd0], line: 0x6d549a, wall: [0x5f8fb0, 0x5480a0], low: [upside(presents), upside(lamp), upside(penguin)], tall: [upside(shelf), upside(firtree(false, true)), upside(bunk)], outside: [upside(firtree(false, true))] }),
  tangle: tangle({}), deep: tangle({ rot: ['#251a20', '#301c26', '#1c211c', '#120d12'], floor: [0x30242c, 0x2a2229, 0x36262c], sap: '#a32432', strands: [0x4a2a3c, 0x5c3346, 0x33402f, 0x6b2a36], bg: 0x110a0e, ground: 0x110a0e, low: [pod, knot, shroom, pod, rotStump] }), whisper: tangle({ rot: ['#1c1c30', '#261c36', '#161c26', '#0e0c18'], floor: [0x28263a, 0x242436, 0x2e2640], sap: '#7d1f45', strands: [0x3a3058, 0x4b3a68, 0x2a3c48, 0x54284c], heap: [0x1f1b30, 0x2a2240, 0x1b2230, 0x30203a], bg: 0x0b0914, ground: 0x0b0914, flake: 0xd8c9a0 }),
  workshop: { paint: 'planks', floor: [0xf0b878, 0xe8ab68, 0xf5c386], line: 0xc98645, wall: [0xd9544f, 0xc94843], cap: 0xffe2b0, mat: 0xe2273b, ground: 0x9fd6a8, bg: 0x9fd6a8, sky: 0xfff3e0, earth: 0xd9a87a, sun: 0xfff2d8, weather: 60, low: [presents, blocks, machine], tall: [shelf, cane, shelf, firtree(false, true)], outside: [cane, firtree(false, true), presents], deco: rug(0xe2273b) },
  barracks: { paint: 'check', floor: [0xbfe6f2, 0xf7f3e3], line: 0x9fcfe0, wall: [0x7a5fc9, 0x6d52bd], cap: 0xffe27a, mat: 0xffc93c, ground: 0xf0b8cf, bg: 0xf0b8cf, sky: 0xfff0ff, earth: 0xb09ad9, sun: 0xfff6e0, weather: 50, low: [drum, presents], tall: [bunk, target, bunk], outside: [drum, blocks, cane], deco: rug(0x7a5fc9) },
  snow: { paint: 'snow', floor: [0xe6f2fd, 0xdcebfa, 0xeff7ff], line: 0xc4dcf2, wall: [0x7fbdf0, 0x93caf5], cap: 0xffffff, mat: 0x5a8ff0, ground: 0xb7d6f7, bg: 0xa8ccf5, sky: 0xe6f3ff, earth: 0x9ab4ea, sun: 0xfffaf0, weather: 260, low: [ice, ice, penguin], tall: [crystal, ice, crystal], outside: [crystal, ice, firtree(true, false)], deco: drift },
  forest: { paint: 'snow', floor: [0xdbe6ee, 0xcfdfe6, 0xe6eff2], line: 0xb5cdd4, wall: [0x7a5a3e, 0x6b4e36], cap: 0xffffff, mat: 0x2a9d5a, ground: 0x9cc9c0, bg: 0x7fb5b5, sky: 0xe0f4f0, earth: 0x7da0b0, sun: 0xfff4dc, weather: 260, low: [stump, rock], tall: [firtree(true, false)], outside: [firtree(true, false)], deco: drift },
  fortress: { paint: 'check', floor: [0x5aa57d, 0x4c9670], line: 0x3d8060, wall: [0x2f7a58, 0x296c4e], cap: 0xffc93c, mat: 0xe2273b, ground: 0x3a5a8a, bg: 0x34508a, sky: 0xf0ecff, earth: 0x5a7aa0, sun: 0xffeecf, weather: 140, low: [giantBauble, presents], tall: [giantTree, lamp, firtree(false, true)], outside: [giantTree, giantBauble], deco: rug(0xb81f3a) },
};

// The things you can put in a room in the Workshop (see THINGS in parts.js).
export const SCENERY = { fir: firtree(false, true), snowfir: firtree(true, false), gifts: presents, cane, blocks, shelf, machine, drum, bunk, target, ice, crystal, penguin, rock, stump, lamp, bauble: giantBauble, dead: deadTree, knot, shroom, bramble, pod, rot: rotStump, computer, pixels, pixeltree: pixelTree, error: errorSign };

// The ground of the Tanglewood: no tiles and no straight lines. Rot, then stains, then roots, then dark edges.
export function paintRot(x, w, h, theme, r, boss = false) {
  const css = v => '#' + v.toString(16).padStart(6, '0'); x.fillStyle = css(theme.floor[0]); x.fillRect(0, 0, w, h); x.lineCap = x.lineJoin = 'round';
  const blob = (X, Y, R, color, soft) => { x.globalAlpha = soft; x.fillStyle = color; x.beginPath(); const n = 11, k = r() * 6; for (let i = 0; i <= n; i++) { const a = i / n * 6.283, q = R * (0.65 + 0.35 * Math.sin(k + i % n * 2.4)), px = X + Math.cos(a) * q * 1.25, py = Y + Math.sin(a) * q; i ? x.quadraticCurveTo(X + Math.cos(a - 0.28) * q * 1.4, Y + Math.sin(a - 0.28) * q * 1.12, px, py) : x.moveTo(px, py); } x.fill(); x.globalAlpha = 1; };
  for (let i = 0; i < 150; i++) blob(r() * w, r() * h, 18 + r() * 85, r() < 0.3 ? css(theme.floor[1 + Math.floor(r() * 2)]) : theme.rot[Math.floor(r() * 4)], 0.16 + r() * 0.3);
  for (let i = 0; i < 700; i++) { x.globalAlpha = 0.25 + r() * 0.3; x.fillStyle = r() < 0.5 ? '#0c0a10' : '#5a5060'; x.beginPath(); x.arc(r() * w, r() * h, 0.8 + r() * 2.6, 0, 7); x.fill(); } x.globalAlpha = 1;
  // a line that wanders, gets thinner, and splits
  const wander = (X, Y, a, wide, n, draw, split) => { const pts = [[X, Y]]; let turn = 0; for (let i = 0; i < n; i++) { turn = turn * 0.7 + (r() - 0.5) * 0.55; a += turn; X += Math.cos(a) * 15; Y += Math.sin(a) * 15; pts.push([X, Y]); if (split > 0 && r() < 0.13) wander(X, Y, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), wide * 0.6 * (1 - i / n), Math.floor((n - i) * 0.7), draw, split - 1); } draw(pts, wide); };
  const stroke = (pts, wide, color, alpha, dx = 0) => { x.strokeStyle = color; x.globalAlpha = alpha; for (let i = 1; i < pts.length; i++) { x.lineWidth = Math.max(0.8, wide * (1 - i / pts.length)); x.beginPath(); x.moveTo(pts[i - 1][0] + dx, pts[i - 1][1] + dx); x.lineTo(pts[i][0] + dx, pts[i][1] + dx); x.stroke(); } x.globalAlpha = 1; };
  const vein = (pts, wide) => { stroke(pts, wide * 3.2, theme.sap, 0.13); stroke(pts, wide, theme.sap, 0.85); }, root = (pts, wide) => { stroke(pts, wide * 1.5, '#08060b', 0.5, 3); stroke(pts, wide, css(theme.strands[Math.floor(r() * 4)]), 0.95); stroke(pts, wide * 0.3, '#8d7a92', 0.28, -wide * 0.2); };
  for (let i = 0; i < 9; i++) { const X = r() * w, Y = r() * h, R = 14 + r() * 34; blob(X, Y, R * 1.5, theme.sap, 0.14); blob(X, Y, R, theme.sap, 0.3); blob(X, Y, R * 0.5, '#3a0a12', 0.6); for (let k = 0; k < 7; k++) blob(X + (r() - 0.5) * R * 4, Y + (r() - 0.5) * R * 3, 2 + r() * 5, theme.sap, 0.5); }      // red stains
  for (let i = 0; i < 7; i++) wander(r() * w, r() * h, r() * 6.3, 3 + r() * 2.5, 16 + r() * 14, vein, 2);
  for (let i = 0; i < 24; i++) { const side = i % 4, k = r(); wander(side < 2 ? k * w : side === 2 ? 0 : w, side < 2 ? (side ? h : 0) : k * h, [1.57, -1.57, 0, 3.14][side] + (r() - 0.5), 9 + r() * 13, 14 + r() * 22, root, 2); }                      // roots creep in from every wall
  if (boss) for (let i = 0; i < 9; i++) { const a = i * 0.7 + r() * 0.4; wander(w / 2 + Math.cos(a) * 26, h / 2 + Math.sin(a) * 26, a, i % 3 ? 5 : 15, 14 + r() * 9, i % 3 ? vein : root, 2); }                 // something is growing out from the middle
  for (let i = 0; i < 80; i++) { const side = i % 4, k = r(), d = r() * r() * 70; blob(side < 2 ? k * w : side === 2 ? d : w - d, side < 2 ? (side ? h - d : d) : k * h, 30 + r() * 45, '#07060a', 0.3); }
}
// The floor of one room, painted as a picture.
// The high walls of the Tanglewood, for when you look through an elf's eyes: old roots, pressed together.
export function paintBark(theme) {
  const S = 512, c = document.createElement('canvas'), x = c.getContext('2d'), css = v => '#' + new T.Color(v).getHexString(); c.width = c.height = S; let s = 99; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; x.fillStyle = theme.rot[3]; x.fillRect(0, 0, S, S); x.lineCap = 'round';
  for (let i = 0; i < 90; i++) { const X = r() * S, w = 8 + r() * 30, k = r() * 6, b = 10 + r() * 30; for (const [color, wide, move] of [['#07050a', w + 7, 0], [css(theme.strands[i % 4]), w, 0], ['rgba(255,235,255,.07)', w * 0.3, -w * 0.22]]) for (const off of [-S, 0, S]) { x.strokeStyle = color; x.lineWidth = wide; x.beginPath(); for (let j = 0; j <= 16; j++) { const px = X + off + move + Math.sin(k + j / 16 * Math.PI * 2) * b, py = j / 16 * S; j ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
// A floor that has gone wrong: slipped rows, tiles that are missing, and lines like an old television.
function paintGlitch(x, w, h, S, r) {
  for (let i = 0; i < w * h / S / S * 0.07; i++) { const X = Math.floor(r() * w / S) * S, Y = Math.floor(r() * h / S) * S; for (let k = 0; k < 16; k++) { x.fillStyle = (k + (k >> 2)) % 2 ? '#a02a90' : '#170f30'; x.fillRect(X + k % 4 * S / 4, Y + (k >> 2) * S / 4, S / 4, S / 4); } }
  for (let i = 0; i < w * h / S / S * 0.5; i++) { x.fillStyle = ['rgba(57,243,255,.35)', 'rgba(255,63,208,.3)', 'rgba(140,110,255,.45)'][Math.floor(r() * 3)]; x.fillRect(Math.floor(r() * w / 8) * 8, Math.floor(r() * h / 8) * 8, 8 + Math.floor(r() * 7) * 8, 8); }
  for (let i = 0; i < 12; i++) { const y = Math.floor(r() * h), b = 10 + Math.floor(r() * 26), d = Math.round((r() - 0.5) * 70), q = Math.min(b, h - y); if (q < 2) continue; x.drawImage(x.canvas, 0, y, w, q, d, y, w, q); x.fillStyle = d > 0 ? 'rgba(57,243,255,.16)' : 'rgba(255,63,208,.16)'; x.fillRect(0, y, w, q); }
  x.fillStyle = 'rgba(0,0,0,.13)'; for (let y = 0; y < h; y += 6) x.fillRect(0, y, w, 2);
}
export function paintFloor(theme, W, H, seed, icy, boss) {
  const S = 64, c = document.createElement('canvas'), x = c.getContext('2d'), css = v => '#' + v.toString(16).padStart(6, '0'); c.width = W * S; c.height = H * S;
  let s = seed * 77 + 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const X = i * S, Y = j * S, f = theme.floor;
    if (theme.dark) continue;
    if (theme.paint === 'planks') for (let k = 0; k < 2; k++) { x.fillStyle = css(f[Math.floor(r() * f.length)]); x.fillRect(X, Y + k * S / 2, S, S / 2); x.fillStyle = css(theme.line); x.fillRect(X, Y + k * S / 2, S, 2); if ((i + k + j) % 2) x.fillRect(X, Y + k * S / 2, 2, S / 2); }
    else if (['check', 'glitch'].includes(theme.paint)) { x.fillStyle = css(f[(i + j) % 2]); x.fillRect(X, Y, S, S); x.strokeStyle = css(theme.line); x.lineWidth = 2; x.strokeRect(X, Y, S, S); x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.roundRect(X + 6, Y + 6, S - 12, S - 12, 10); x.fill(); }
    else { x.fillStyle = css(f[(i * 7 + j * 3) % 3]); x.fillRect(X, Y, S, S); }
  }
  if (theme.paint === 'glitch') paintGlitch(x, c.width, c.height, S, r);
  if (theme.paint === 'snow') for (let k = 0; k < W * H * 1.6; k++) { x.fillStyle = r() < 0.5 ? (theme.dark ? 'rgba(140,170,220,.13)' : 'rgba(255,255,255,.55)') : css(theme.line) + '66'; x.beginPath(); x.ellipse(r() * c.width, r() * c.height, 6 + r() * 34, 3 + r() * 10, 0, 0, 7); x.fill(); }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (icy(i, j)) {                    // ice: shiny blue, round where it ends
    const X = i * S, Y = j * S, n = [icy(i - 1, j), icy(i, j - 1), icy(i + 1, j), icy(i, j + 1)], R = 26; x.fillStyle = '#7cc8f2'; x.beginPath(); x.roundRect(X, Y, S, S, [n[0] || n[1] ? 0 : R, n[1] || n[2] ? 0 : R, n[2] || n[3] ? 0 : R, n[3] || n[0] ? 0 : R]); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(X + 16, Y + 40); x.lineTo(X + 36, Y + 18); x.moveTo(X + 32, Y + 48); x.lineTo(X + 42, Y + 36); x.stroke();
  }
  if (theme.dark) paintRot(x, c.width, c.height, theme, r, boss);
  else if (boss) { const X = c.width / 2, Y = c.height / 2, ring = (q, v) => { x.fillStyle = v; x.beginPath(); x.arc(X, Y, q * S, 0, 7); x.fill(); }; ring(3.7, '#ffc93c'); ring(3.5, css(theme.mat)); ring(3.1, '#fff'); ring(2.95, css(theme.mat)); x.fillStyle = '#fff'; x.save(); x.translate(X, Y); for (let k = 0; k < 6; k++) { x.rotate(Math.PI / 3); x.beginPath(); x.roundRect(-8, -2.5 * S, 16, 2.5 * S, 8); x.fill(); for (const q of [-1, 1]) { x.save(); x.translate(0, -1.6 * S); x.rotate(q * 0.8); x.beginPath(); x.roundRect(-6, -0.7 * S, 12, 0.7 * S, 6); x.fill(); x.restore(); } } x.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
