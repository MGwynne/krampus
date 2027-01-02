// ---------------------------------------------------------------------------
// warpaint.js: how the land of Santa's battle looks (warland.js makes it)
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add, pivot } from '../../game/js/models.js';
import { melt } from './build.js';
import { THEMES, SCENERY } from './themes.js';
import { OPEN, TREE, ROCK, WATER } from './warland.js';

// ------------------------------------------------------------ how it looks ---
const LOOKS = [
  { snow: '#e6f1fc', spots: ['#d3e5f7', '#f7fbff', '#dbeafa'], road: '#c9b9a6', water: '#62b4e6', shore: '#d2efff', under: '#bcd3ea', theme: { bg: 0xa8ccf5, sky: 0xe6f3ff, earth: 0x9ab4ea, sun: 0xfffaf0, ground: 0xd6e6f7 }, tree: [0x1f8a50, 0x2a9d5e] },
  { snow: '#f6e4ea', spots: ['#ead0e0', '#fff3ee', '#f0dae6'], road: '#bd9c92', water: '#5a8fd8', shore: '#ffe3ea', under: '#d9b8cc', theme: { bg: 0xf2b8b4, sky: 0xffe2d8, earth: 0xb08ac0, sun: 0xffd6a0, ground: 0xe8cfdc }, tree: [0x2f7a5e, 0x3a8a66] },
  { snow: '#b4c2ec', spots: ['#a2b2e2', '#c6d2f6', '#abbae8'], road: '#8d86b4', water: '#3a58b4', shore: '#d2dcff', under: '#8494cc', theme: { bg: 0x3c4788, sky: 0xc6d2ff, earth: 0x5a62a8, sun: 0xe6ecff, ground: 0x98a8dc }, tree: [0x1f6a5a, 0x2a5a78] },
];
const fir = (g, x, z, k, c, lit) => { const o = pivot(g, x, 0, z); o.scale.set(k, k * (0.9 + k * 0.25), k); add(o, 'cyl', [0.1, 0.13, 0.4, 5], 0x6b4526, [0, 0.2, 0]); for (let i = 0; i < 3; i++) { add(o, 'cone', [0.72 - i * 0.17, 0.8, 7], c, [0, 0.72 + i * 0.5, 0], { rot: [0, i, 0] }); add(o, 'cone', [0.5 - i * 0.12, 0.46, 7], 0xf6fbff, [0, 0.93 + i * 0.5, 0], { rot: [0, i, 0] }); } if (lit) add(o, 'sph', [0.13, 6], 0xffe27a, [0, 2.2, 0], { glow: 1 }); };
const stone = (g, x, z, h, ice) => { add(g, 'gem', [0.68, 1], ice ? 0x9fd8f6 : 0x8b93ad, [x, 0.28 + h * 0.2, z], { rot: [h * 6, h * 9, 0], scale: [1, 0.8 + h * 0.9, 1] }); add(g, 'gem', [0.46, 1], 0xf6fbff, [x + 0.04, 0.75 + h * 0.62, z - 0.03], { rot: [h * 4, h * 5, 0], scale: [1.1, 0.45, 1.1] }); };
// The ground is one big picture
export function paintLand(L, look, tries = 3) {
  const { W, H, kind, road } = L, S = Math.floor(2048 / W), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), h = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }; c.width = W * S; c.height = H * S; x.fillStyle = look.snow; x.fillRect(0, 0, c.width, c.height);
  const dot = (a, b, r, color, soft = 1) => { x.globalAlpha = soft; x.fillStyle = color; x.beginPath(); x.ellipse((a + 0.5) * S, (b + 0.5) * S, r * S, r * S * 0.9, 0, 0, 7); x.fill(); }, all = (test, r, color, soft, move = 0) => { for (let z = 0; z < H; z++) for (let a = 0; a < W; a++) if (test(z * W + a)) dot(a + (h(a * 3 + z * 91) - 0.5) * move, z + (h(a * 7 + z * 53) - 0.5) * move, r, color, soft); };
  for (let i = 0; i < 1500; i++) dot(h(i) * W, h(i + 0.5) * H, 0.6 + h(i + 0.2) * 2.6, look.spots[i % 3], 0.25); all(i => kind[i] === TREE || kind[i] === ROCK, 0.95, look.under, 0.35, 0.4); all(i => road[i], 0.85, look.road, 0.3, 0.5); all(i => road[i], 0.5, look.road, 0.25, 0.9); all(i => road[i] && h(i) > 0.5, 0.1, look.under, 0.9, 0.8); const wet = i => kind[i] === WATER || L.bridge[i]; all(wet, 1.02, look.shore, 1, 0.2); all(wet, 0.78, look.water, 1, 0.1); all(i => wet(i) && h(i) > 0.72, 0.22, look.shore, 0.35, 0.6);
  x.globalAlpha = 1; const gap = [[0.01, 0.01], [0.5, 0.02], [0.3, 0.5], [0.98, 0.98]].some(([a, b]) => x.getImageData(Math.floor(c.width * a), Math.floor(c.height * b), 1, 1).data[3] < 255); return gap && tries ? paintLand(L, look, tries - 1) : c;      // on the graphics chip a canvas this big sometimes lost its first coat, and the snow was black
}
// Puts all of it into the world (world.js calls this instead of building rooms)
export function buildLand(w, L, level, start) {
  const { W, H, kind, road, bridge } = L, look = LOOKS[level], t = w.theme = { ...THEMES.snow, ...look.theme, weather: 900 }, h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, parts = new Map(), part = (x, z) => { const k = `${Math.floor(x / 12)},${Math.floor(z / 12)}`; return parts.get(k) || parts.set(k, new T.Group()).get(k); };
  w.cols = W; w.rows = H; w.grid = Array.from({ length: H }, (_, z) => Array.from({ length: W }, (_, x) => (kind[z * W + x] ? 1 : 0))); w.iceTiles = new Set(); w.belts = new Map(); const room = w.rooms.boss = { id: 'boss', theme: t, boss: true, x0: 0, z0: 0, x1: W - 1, z1: H - 1, x: (W - 1) / 2, z: (H - 1) / 2, parts: [], marks: [], doors: {}, cleared: true, awake: true, g: new T.Group() }; room.marks.push({ ch: '@', ...start, room });
  const flat = (a, b, m, y, x, z) => { const o = new T.Mesh(new T.PlaneGeometry(a, b), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; w.group.add(o); return o; }, map = new T.CanvasTexture(L.picture = paintLand(L, look)); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; flat(W, H, new T.MeshLambertMaterial({ map }), 0, room.x, room.z); flat(W + 120, H + 120, new T.MeshLambertMaterial({ color: t.ground }), -0.05, room.x, room.z);
  for (let z = -10; z < H + 10; z++) for (let x = -10; x < W + 10; x++) {
    const out = x < 0 || z < 0 || x >= W || z >= H, i = z * W + x, k = out ? TREE : kind[i], n = h(x, z), m = h(z, x), g = part(x, z); if (out && (x + z) % 2) continue;
    if (k === TREE) fir(g, x + (n - 0.5) * 0.3, z + (m - 0.5) * 0.3, 0.72 + n * 0.5, look.tree[m > 0.5 ? 1 : 0], level === 2 && n > 0.8); else if (k === ROCK) stone(g, x + (m - 0.5) * 0.3, z, n, n > 0.75);
    else if (!out && bridge[i]) { add(g, 'box', [1.02, 0.1, 0.44, 0.02], m > 0.5 ? 0xb07a48 : 0x9a683a, [x, 0.03, z - 0.25]); add(g, 'box', [1.02, 0.1, 0.44, 0.02], m > 0.5 ? 0xa57042 : 0xb98552, [x, 0.03, z + 0.25]); for (const s of [-1, 1]) if (kind[i + s * W] === WATER) { add(g, 'cyl', [0.07, 0.07, 0.6, 6], 0xe2273b, [x, 0.3, z + s * 0.5]); add(g, 'box', [1.04, 0.07, 0.07, 0.01], 0xf6fbff, [x, 0.55, z + s * 0.5]); } }
    else if (k === WATER && n > 0.93) add(g, 'gem', [0.42, 1], 0xeafaff, [x, 0.02, z], { scale: [1.2, 0.3, 1] });
    else if (k === OPEN && !road[i] && n > 0.985 && !L.pads.some(p => Math.hypot(p.x - x, p.z - z) < 3)) SCENERY[m > 0.5 ? 'penguin' : 'stump'](pivot(g, x, 0, z), m);
    else if (k === OPEN && road[i] && !road[i - W] && !kind[i - W] && x % 9 === 4 && ![...L.pads, ...L.wild].some(p => Math.hypot(p.x - x, p.z - z) < 2.6)) { add(g, 'cyl', [0.05, 0.07, 1.5, 6], 0x3a3550, [x, 0.75, z - 0.7]); add(g, 'sph', [0.17, 10], 0xffe08a, [x, 1.55, z - 0.7], { glow: 1 }); add(g, 'cone', [0.2, 0.16, 8], 0xf6fbff, [x, 1.74, z - 0.7]); }
  }
  for (const g of parts.values()) { if (!g.children.length) continue; melt(g); w.group.add(g); } w.buildSnow();
}
