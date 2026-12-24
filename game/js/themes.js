// ---------------------------------------------------------------------------
// themes.js: the colours and scenery that make each floor look different.
// Every scenery function draws one thing, one tile wide, at (0, 0, 0).
// h is a number from 0 to 1, so copies can look slightly different.
// ---------------------------------------------------------------------------
import { add, pivot, gift, candyCane } from './models.js';

const PAPER = [[0xe2273b, 0xffc93c], [0x2fae55, 0xe2273b], [0x3d7be0, 0xffffff], [0xffc93c, 0xc0307a], [0x8c4fd1, 0xffc93c]];
const paper = h => PAPER[Math.floor(h * 4.99)];
const BULBS = [0xff4040, 0xffd23c, 0x4be07a, 0x4da6ff];

const gifts = (g, h) => {
  const a = gift(...paper(h), 0.62); a.position.set(-0.1, 0, 0.08); a.rotation.y = h; g.add(a);
  const b = gift(...paper((h * 7) % 1), 0.36); b.position.set(0.26, 0, -0.24); b.rotation.y = h * 5; g.add(b);
  if (h > 0.4) { const c = gift(...paper((h * 13) % 1), 0.32); c.position.set(-0.08, 0.52, 0.06); c.rotation.y = h * 9; g.add(c); }
};
const tree = snow => (g, h) => {
  add(g, 'cyl', [0.1, 0.13, 0.35], 0x6e4526, [0, 0.16, 0]);
  for (let i = 0; i < 4; i++) {
    add(g, 'cone', [0.52 - i * 0.11, 0.52, 14], i % 2 ? 0x1c8a48 : 0x167a3e, [0, 0.5 + i * 0.32, 0]);
    if (snow) add(g, 'cone', [0.36 - i * 0.08, 0.2, 14], 0xf4faff, [0, 0.7 + i * 0.32, 0]);
    for (let k = 0; k < 5; k++) { const a = k * 1.257 + i, r = 0.42 - i * 0.1; add(g, 'sph', [0.05, 8], BULBS[(k + i) % 4], [Math.sin(a) * r, 0.36 + i * 0.32, Math.cos(a) * r], { glow: 1.01 }); }
  }
  add(g, 'gem', [0.13], 0xffe27a, [0, 1.86, 0], { glow: 1, rot: [h, h, 0] });
};
const barrel = lid => (g, h) => {
  add(g, 'cyl', [0.33, 0.33, 0.34, 16], 0x9a5c2a, [0, 0.5, 0]); add(g, 'cyl', [0.36, 0.32, 0.34, 16], 0x8a5024, [0, 0.17, 0]);
  for (const y of [0.14, 0.5]) add(g, 'cyl', [0.365, 0.365, 0.06, 16], 0x59606e, [0, y, 0]);
  add(g, 'dome', [0.33], lid, [0, 0.64, 0], { scale: [1, 0.45, 1] });
};
const barricade = g => {
  for (const s of [-1, 1]) add(g, 'box', [0.14, 0.75, 0.14], 0x7a4a24, [s * 0.36, 0.36, 0]);
  for (const y of [0.25, 0.52]) add(g, 'box', [1, 0.17, 0.1], y > 0.4 ? 0xa8693a : 0x91562c, [0, y, 0.08], { rot: [0, 0, y > 0.4 ? 0.08 : -0.06] });
  add(g, 'box', [1.02, 0.07, 0.16], 0xf4faff, [0, 0.64, 0.08], { rot: [0, 0, 0.08] });
};
const lantern = c => (g) => { add(g, 'cyl', [0.05, 0.05, 0.3], 0x2a2530, [0, 0.2, 0]); add(g, 'box', [0.24, 0.32, 0.24], c, [0, -0.05, 0.05], { glow: 1.1 }); add(g, 'cone', [0.2, 0.14, 4], 0x2a2530, [0, 0.18, 0.05], { rot: [0, 0.78, 0] }); };
const wreath = g => {
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; add(g, 'sph', [0.1, 8], i % 2 ? 0x1c8a48 : 0x23a558, [Math.sin(a) * 0.24, Math.cos(a) * 0.24, 0.05]); if (i % 3 === 0) add(g, 'sph', [0.045, 8], 0xe2273b, [Math.sin(a) * 0.24, Math.cos(a) * 0.24, 0.15]); }
  for (const s of [-1, 1]) add(g, 'cone', [0.09, 0.2, 6], 0xe2273b, [s * 0.09, -0.24, 0.14], { rot: [0, 0, s * 1.3] });
};
const gear = (g, r, c, z = 0.04) => {
  add(g, 'cyl', [r, r, 0.1, 18], c, [0, 0, z], { rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; add(g, 'box', [r * 0.32, r * 0.32, 0.1, 0.02], c, [Math.sin(a) * r * 1.08, Math.cos(a) * r * 1.08, z], { rot: [0, 0, -a] }); }
  add(g, 'cyl', [r * 0.35, r * 0.35, 0.13, 12], 0x5a3a20, [0, 0, z], { rot: [Math.PI / 2, 0, 0] });
};
const snowman = (g, h) => {
  add(g, 'sph', [0.34, 16], 0xf4faff, [0, 0.27, 0]); add(g, 'sph', [0.24, 14], 0xf4faff, [0, 0.7, 0]); add(g, 'sph', [0.21, 14], 0xf4faff, [0, 1.02, 0]);
  add(g, 'cone', [0.045, 0.22, 8], 0xff8a1f, [0, 1.02, 0.26], { rot: [Math.PI / 2, 0, 0] });
  for (const s of [-1, 1]) { add(g, 'sph', [0.03, 8], 0x1a1016, [s * 0.08, 1.1, 0.185]); add(g, 'cap', [0.02, 0.35], 0x6e4526, [s * 0.36, 0.76, 0], { rot: [0, 0, -s * (0.8 + h * 0.4)] }); }
  add(g, 'tor', [0.17, 0.05], h > 0.5 ? 0xe2273b : 0x3d7be0, [0, 0.88, 0], { rot: [Math.PI / 2, 0, 0] });
  const hat = pivot(g, 0.02, 1.17, -0.1); hat.rotation.x = -0.75; add(hat, 'cyl', [0.09, 0.09, 0.17], 0x2a2530, [0, 0.1, 0]); add(hat, 'cyl', [0.15, 0.15, 0.03], 0x2a2530); for (const y of [0.62, 0.76]) add(g, 'sph', [0.035, 8], 0x1a1016, [0, y, 0.24]);
};
const crystal = (g, h) => { for (let i = 0; i < 6; i++) { const a = i * 1.05 + h, r = i ? 0.24 : 0, t = i ? 0.5 + ((i * 37) % 5) * 0.1 : 1.25; add(g, 'cone', [0.15, t, 5], i % 2 ? 0x8fdcff : 0xc4f0ff, [Math.sin(a) * r, t / 2, Math.cos(a) * r], { rot: [Math.cos(a) * r * 1.2, 0, -Math.sin(a) * r * 1.2], glow: 0.18 }); } };
const iceBlock = (g, h) => { add(g, 'box', [0.92, 0.66, 0.92, 0.1], 0x8ed3f5, [0, 0.32, 0], { glow: 0.06 }); add(g, 'box', [0.94, 0.12, 0.94, 0.06], 0xf4faff, [0, 0.66, 0]); add(g, 'sph', [0.12, 8], 0xf4faff, [h * 0.4 - 0.2, 0.72, 0.1], { scale: [1.6, 0.5, 1.2] }); };
const giantSprout = (g, h) => {
  add(g, 'cyl', [0.12, 0.16, 0.4], 0x7c9a4a, [0, 0.18, 0]); add(g, 'sph', [0.36, 16], 0x5fae35, [0, 0.72, 0]);
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 6; i++) { const a = i * 1.047 + ring * 0.5 + h, t = 0.5 + ring * 0.55; add(g, 'sph', [0.24, 10], [0x9bd35a, 0x74bf40, 0x3b7d28][ring], [Math.sin(a) * Math.sin(t) * 0.36, 0.74 + Math.cos(t) * 0.36, Math.cos(a) * Math.sin(t) * 0.36], { scale: [1, 1, 0.45], rot: [0, a, 0] }); }
};
const roots = (g, h) => {
  add(g, 'cyl', [0.24, 0.36, 0.42, 9], 0x4f3626, [0, 0.2, 0]); add(g, 'cyl', [0.2, 0.2, 0.03, 9], 0x9c7a52, [0, 0.42, 0]);
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + h * 3; add(g, 'cap', [0.075, 0.36], 0x5d4130, [Math.sin(a) * 0.32, 0.08, Math.cos(a) * 0.32], { rot: [Math.cos(a) * 1.35, 0, -Math.sin(a) * 1.35] }); }
  add(g, 'cyl', [0.13, 0.13, 0.045, 9], 0x7a5a3a, [0, 0.42, 0]); add(g, 'cyl', [0.07, 0.07, 0.06, 9], 0xb99468, [0, 0.42, 0]); add(g, 'sph', [0.13, 8], 0x74bf40, [0.24, 0.36, 0.12], { scale: [1, 0.35, 0.7] });
};
const chainWall = g => { for (let i = 0; i < 6; i++) add(g, 'tor', [0.08, 0.025], 0x8d95a6, [0.3, 0.55 - i * 0.13, 0.06], { rot: [0, i % 2 ? 1.57 : 0, 0] }); add(g, 'cyl', [0.09, 0.05, 0.2], 0x3a2a30, [-0.3, 0, 0.1]); add(g, 'cone', [0.09, 0.28, 8], 0xff3b2f, [-0.3, 0.22, 0.1], { glow: 1.2 }); };
const sack = (g, h) => { add(g, 'sph', [0.36, 14], 0xeadbbd, [0, 0.29, 0], { scale: [1, 0.95, 0.9] }); add(g, 'cyl', [0.17, 0.11, 0.16], 0xd9c59c, [0, 0.66, 0]); add(g, 'tor', [0.11, 0.03], 0xc0392b, [0, 0.59, 0], { rot: [Math.PI / 2, 0, 0] }); add(g, 'box', [0.26, 0.2, 0.03], 0xb98a4a, [0, 0.3, 0.315]); if (h > 0.5) add(g, 'sph', [0.22, 12], 0xeadbbd, [0.3, 0.18, 0.2]); };
const counter = (g, h) => {
  add(g, 'box', [0.96, 0.56, 0.9, 0.05], 0xa9552f, [0, 0.28, 0]); add(g, 'box', [1.02, 0.1, 0.98, 0.04], 0xf3dfc0, [0, 0.6, 0]);
  if (h < 0.35) { add(g, 'cyl', [0.3, 0.22, 0.15, 16], 0xd9984a, [0, 0.72, 0]); add(g, 'dome', [0.27], 0xf0bd6e, [0, 0.78, 0], { scale: [1, 0.5, 1] }); }
  else if (h < 0.7) { add(g, 'cyl', [0.26, 0.26, 0.26, 18], 0x6b7486, [0, 0.78, 0]); add(g, 'cyl', [0.22, 0.22, 0.02, 18], 0xe06a2c, [0, 0.92, 0]); add(g, 'cap', [0.035, 0.3], 0x2a2530, [0.38, 0.84, 0], { rot: [0, 0, 1.57] }); }
  else { add(g, 'sph', [0.27, 14], 0x4a2413, [0, 0.82, 0]); add(g, 'dome', [0.28, 1.1], 0xfff6e8, [0, 0.83, 0]); add(g, 'sph', [0.055, 8], 0xe2273b, [0, 1.13, 0], { glow: 0.3 }); }
};
const oven = g => {
  add(g, 'box', [0.98, 1.25, 0.86, 0.08], 0x3f4452, [0, 0.62, -0.04]); add(g, 'box', [0.66, 0.46, 0.06], 0xff8a2c, [0, 0.42, 0.39], { glow: 1.1 });
  for (let i = -1; i <= 1; i++) add(g, 'box', [0.04, 0.46, 0.08], 0x23262f, [i * 0.2, 0.42, 0.4]);
  add(g, 'box', [0.72, 0.06, 0.1], 0xdfe6ee, [0, 0.74, 0.42]); for (let i = -1; i <= 1; i++) add(g, 'sph', [0.055, 8], 0xe2273b, [i * 0.25, 0.98, 0.4]);
  add(g, 'cyl', [0.15, 0.15, 0.5], 0x59606e, [0, 1.45, -0.15]); add(g, 'cyl', [0.2, 0.2, 0.07], 0x59606e, [0, 1.7, -0.15]);
};
const shelf = (g, h) => {
  for (const s of [-1, 1]) add(g, 'box', [0.08, 1.5, 0.6], 0x8a5024, [s * 0.45, 0.75, 0]);
  for (let k = 0; k < 3; k++) {
    add(g, 'box', [0.94, 0.07, 0.62], 0xa8693a, [0, 0.16 + k * 0.5, 0]);
    for (let i = 0; i < 3; i++) { const c = BULBS[Math.floor(h * 17 + k * 3 + i * 5) % 4], x = -0.27 + i * 0.27; if ((i + k) % 2) add(g, 'sph', [0.11, 10], c, [x, 0.31 + k * 0.5, 0.1]); else add(g, 'box', [0.19, 0.2, 0.19, 0.03], c, [x, 0.3 + k * 0.5, 0.1], { rot: [0, h * 3 + i, 0] }); }
  }
};
const blocks = (g, h) => { [[-0.2, 0.2, 0.1], [0.23, 0.2, -0.12], [0, 0.59, 0]].forEach(([x, y, z], i) => { add(g, 'box', [0.39, 0.39, 0.39, 0.04], BULBS[(i + Math.floor(h * 9)) % 4], [x, y, z], { rot: [0, h * 2 + i, 0] }); add(g, 'box', [0.24, 0.41, 0.24, 0.03], 0xfff6e8, [x, y, z], { rot: [0, h * 2 + i, 0] }); }); };
const bench = (g, h) => {
  add(g, 'box', [1.02, 0.12, 0.9, 0.04], 0xb9793e, [0, 0.62, 0]); for (const s of [-1, 1]) add(g, 'box', [0.12, 0.6, 0.76], 0x7a4a24, [s * 0.4, 0.3, 0]);
  add(g, 'cyl', [0.05, 0.05, 0.4], 0x7a4a24, [0.1, 0.72, 0.18], { rot: [0, 0, 1.4] }); add(g, 'box', [0.13, 0.13, 0.26], 0x6b7486, [0.3, 0.74, 0.18]);
  const t = pivot(g, -0.2, 0.8, -0.1); t.rotation.x = -0.6; gear(t, 0.17, h > 0.5 ? 0xffc93c : 0xc97b3a);
};

const drift = (g, h) => add(g, 'sph', [0.42, 14], 0xf4faff, [0, 0, 0], { scale: [1 + h * 0.4, 0.12, 0.7] });
const pebble = c => (g, h) => add(g, 'sph', [0.1, 8], c, [0, 0.01, 0], { scale: [1 + h, 0.35, 1] });

export const THEMES = {
  entrance: {
    paint: 'stone', frost: true,
    floor: [0x8b9fc0, 0x94a8c8, 0x8296b8, 0x9db0ce], grout: 0x5c6f93, wall: [0x66779c, 0x6f81a7, 0x5e6f94], cap: 0xf4faff, rug: 0xb83a4b,
    ground: 0xdbe8f7, bg: 0x25365c, sky: 0xdbe9ff, earth: 0x7c86b0, sun: 0xfff0d8, lamp: 0xffa04a, bulbs: BULBS,
    weather: { count: 130, color: 0xffffff, size: 0.13, fall: 0.8 },
    low: [gifts, barrel(0xf4faff), barricade, gifts], tall: [tree(true), tree(true), snowman], outside: tree(true),
    decor: drift, scatter: drift, wallArt: (g, h) => h > 0.5 ? wreath(g) : lantern(0xffb85a)(g),
  },
  workshop: {
    paint: 'wood',
    floor: [0xb98552, 0xc08d5a, 0xb07c4a, 0xc69662], grout: 0x74492a, wall: [0x8f4b3c, 0x9a5343, 0x874436], cap: 0xe0b070, rug: 0x2f7d5b,
    ground: 0x4a2f2a, bg: 0x2c1c1c, sky: 0xffe9cc, earth: 0x8a6048, sun: 0xfff0d0, lamp: 0xffb45a, bulbs: BULBS,
    weather: { count: 45, color: 0xffe2a8, size: 0.07, fall: 0.15 },
    low: [blocks, gifts, bench], tall: [shelf, shelf, tree(false)], outside: (g, h) => h > 0.5 ? blocks(g, h) : gifts(g, h),
    decor: g => { for (let i = 0; i < 6; i++) add(g, 'box', [0.7, 0.03, 0.1, 0.01], 0x6e4526, [0, 0.015, -0.45 + i * 0.18]); for (const s of [-1, 1]) add(g, 'box', [0.05, 0.05, 1, 0.01], 0x9aa3b2, [s * 0.2, 0.045, 0]); },
    scatter: (g, h) => add(g, 'tor', [0.1, 0.03], 0xe3b579, [0, 0.03, 0], { rot: [1.5, 0, h * 6] }),
    wallArt: (g, h) => { gear(g, 0.24 + h * 0.1, h > 0.5 ? 0xffc93c : 0xc97b3a); const b = pivot(g, 0.42, -0.2, 0); gear(b, 0.15, 0x9aa3b2); },
  },
  kitchen: {
    paint: 'tile',
    floor: [0xf3e6d0, 0xb98a86], grout: 0x9b5a3c, wall: [0xb8643f, 0xc26e47, 0xad5b38], cap: 0xf3dfc0, rug: 0xb3303a,
    ground: 0x5a2c22, bg: 0x35161a, sky: 0xffe3c2, earth: 0xa65f3c, sun: 0xffe2b8, lamp: 0xff8a3c, bulbs: BULBS,
    weather: { count: 40, color: 0xfff3dd, size: 0.09, fall: -0.25 },
    low: [sack, counter, counter], tall: [oven, oven, barrel(0xeadbbd)], outside: sack,
    decor: g => add(g, 'sph', [0.42, 14], 0xfffaf0, [0, 0, 0], { scale: [1, 0.06, 0.8] }), scatter: pebble(0xfffaf0),
    wallArt: (g, h) => { add(g, 'cyl', [0.24, 0.24, 0.06, 18], h > 0.5 ? 0xc97b3a : 0x59606e, [0, 0, 0.05], { rot: [Math.PI / 2, 0, 0] }); add(g, 'cap', [0.035, 0.26], 0x3a2a30, [0, 0.36, 0.05]); add(g, 'cap', [0.03, 0.4], 0xdfe6ee, [0.42, 0.05, 0.05]); add(g, 'sph', [0.09, 8], 0xdfe6ee, [0.42, -0.2, 0.05]); },
  },
  frozen: {
    paint: 'ice',
    floor: [0x9fd0ea, 0xaad9f0, 0x93c5e2, 0xb6e1f5], grout: 0x4d86ad, wall: [0x4f82b0, 0x588dbb, 0x4676a3], cap: 0xeefaff, rug: 0x3f66b8,
    ground: 0x2b5480, bg: 0x10243f, sky: 0xcfeaff, earth: 0x4f74b0, sun: 0xe4f2ff, lamp: 0x5cc8ff, bulbs: [0x7fe0ff, 0xffffff, 0x8fa8ff, 0xb8f5ff],
    weather: { count: 170, color: 0xffffff, size: 0.12, fall: 1.1 },
    low: [iceBlock], tall: [crystal, snowman, crystal], outside: crystal, decor: drift, scatter: drift,
    wallArt: (g, h) => { for (let i = 0; i < 5; i++) add(g, 'cone', [0.07, 0.35 + ((i * 7 + Math.floor(h * 9)) % 4) * 0.12, 6], 0xd8f5ff, [-0.4 + i * 0.2, 0.42, 0.05], { rot: [Math.PI, 0, 0], glow: 0.12 }); add(g, 'cyl', [0.07, 0.07, 1.5], 0x7d93ad, [0, -0.3, 0.05], { rot: [0, 0, 1.57] }); },
  },
  warrens: {
    paint: 'stone', moss: 0x5f9a3a,
    floor: [0x55695a, 0x5e7362, 0x4e6153, 0x667b69], grout: 0x26332c, wall: [0x37483f, 0x3f5147, 0x303f37], cap: 0x4e7a3a, rug: 0x8a1f33,
    ground: 0x18241d, bg: 0x140d14, sky: 0xd6e6cf, earth: 0x5a3444, sun: 0xffe6d8, lamp: 0xff3f3f, bulbs: [0xff3b2f, 0xff7a2a, 0xc05cff, 0xff3b2f],
    weather: { count: 60, color: 0xff7a5a, size: 0.09, fall: -0.45 },
    low: [roots, barrel(0x5fae35), roots], tall: [giantSprout, giantSprout, roots], outside: giantSprout,
    decor: g => { add(g, 'tor', [0.4, 0.035], 0xc05cff, [0, 0.02, 0], { rot: [Math.PI / 2, 0, 0], glow: 0.7 }); },
    scatter: (g, h) => add(g, 'sph', [0.17, 10], 0x74bf40, [0, 0.03, 0], { scale: [1, 0.25, 0.7], rot: [0, h * 6, 0] }), wallArt: chainWall,
  },
};

export function throne(g) {
  add(g, 'box', [2.6, 0.3, 1.5], 0x2a1f2a, [0, 0.1, 0.1]); add(g, 'box', [1.5, 0.6, 0.9], 0x4a2030, [0, 0.55, 0]); add(g, 'box', [1.6, 2.2, 0.3], 0x3a2432, [0, 1.3, -0.45]);
  add(g, 'box', [1.1, 1.5, 0.1], 0xa3152b, [0, 1.35, -0.28]);
  for (const s of [-1, 1]) { add(g, 'box', [0.3, 0.9, 0.9], 0x3a2432, [s * 0.8, 0.75, 0]); add(g, 'gem', [0.16], 0xff3b2f, [s * 0.8, 1.3, 0.35], { glow: 1.2 }); add(g, 'cone', [0.18, 0.9, 8], 0xe9d9b8, [s * 0.65, 2.7, -0.45], { rot: [0, 0, -s * 0.4] }); }
}
export function train(g, colors) {                 // the clue on floor 2: read the wagons from left to right
  add(g, 'box', [4.9, 0.1, 0.8, 0.03], 0x6e4526, [0, 0.05, 0]); for (const s of [-1, 1]) add(g, 'box', [4.9, 0.06, 0.06, 0.02], 0xb9c2d0, [0, 0.12, s * 0.24]);
  const e = pivot(g, -1.85, 0.2, 0);
  add(e, 'cyl', [0.26, 0.26, 0.6], 0x2a2530, [-0.12, 0.34, 0], { rot: [0, 0, 1.57] }); add(e, 'box', [0.42, 0.72, 0.6], 0x2a2530, [0.28, 0.42, 0]); add(e, 'cyl', [0.12, 0.08, 0.32], 0xffc93c, [-0.25, 0.72, 0]);
  colors.forEach((c, i) => { const w = pivot(g, -0.75 + i * 1.12, 0.2, 0); add(w, 'box', [0.92, 0.56, 0.66, 0.06], c, [0, 0.38, 0], { glow: 0.25 }); for (let k = 0; k <= i; k++) add(w, 'sph', [0.085, 10], 0xffffff, [(k - i / 2) * 0.24, 0.42, 0.34], { glow: 0.5 }); for (const s of [-1, 1]) add(w, 'cyl', [0.13, 0.13, 0.7, 12], 0x2a2530, [s * 0.26, 0.05, 0], { rot: [1.57, 0, 0] }); });
}
export { candyCane, wreath };
