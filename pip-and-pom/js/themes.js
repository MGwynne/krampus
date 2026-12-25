// ---------------------------------------------------------------------------
// themes.js: the colours and scenery of each floor. Every scenery function draws one
// thing, one tile wide. h is a number from 0 to 1, so copies look a little different.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add as shape, pivot, candyCane } from '../../game/js/models.js';
import { star, bauble } from './models.js';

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

export const THEMES = {
  workshop: { paint: 'planks', floor: [0xf0b878, 0xe8ab68, 0xf5c386], line: 0xc98645, wall: [0xd9544f, 0xc94843], cap: 0xffe2b0, mat: 0xe2273b, ground: 0x9fd6a8, bg: 0x9fd6a8, sky: 0xfff3e0, earth: 0xd9a87a, sun: 0xfff2d8, weather: 60, low: [presents, blocks, machine], tall: [shelf, cane, shelf, firtree(false, true)], outside: [cane, firtree(false, true), presents], deco: rug(0xe2273b) },
  barracks: { paint: 'check', floor: [0xbfe6f2, 0xf7f3e3], line: 0x9fcfe0, wall: [0x7a5fc9, 0x6d52bd], cap: 0xffe27a, mat: 0xffc93c, ground: 0xf0b8cf, bg: 0xf0b8cf, sky: 0xfff0ff, earth: 0xb09ad9, sun: 0xfff6e0, weather: 50, low: [drum, presents], tall: [bunk, target, bunk], outside: [drum, blocks, cane], deco: rug(0x7a5fc9) },
  snow: { paint: 'snow', floor: [0xe6f2fd, 0xdcebfa, 0xeff7ff], line: 0xc4dcf2, wall: [0x7fbdf0, 0x93caf5], cap: 0xffffff, mat: 0x5a8ff0, ground: 0xb7d6f7, bg: 0xa8ccf5, sky: 0xe6f3ff, earth: 0x9ab4ea, sun: 0xfffaf0, weather: 260, low: [ice, ice, penguin], tall: [crystal, ice, crystal], outside: [crystal, ice, firtree(true, false)], deco: drift },
  forest: { paint: 'snow', floor: [0xdbe6ee, 0xcfdfe6, 0xe6eff2], line: 0xb5cdd4, wall: [0x7a5a3e, 0x6b4e36], cap: 0xffffff, mat: 0x2a9d5a, ground: 0x9cc9c0, bg: 0x7fb5b5, sky: 0xe0f4f0, earth: 0x7da0b0, sun: 0xfff4dc, weather: 260, low: [stump, rock], tall: [firtree(true, false)], outside: [firtree(true, false)], deco: drift },
  fortress: { paint: 'check', floor: [0x5aa57d, 0x4c9670], line: 0x3d8060, wall: [0x2f7a58, 0x296c4e], cap: 0xffc93c, mat: 0xe2273b, ground: 0x3a5a8a, bg: 0x34508a, sky: 0xf0ecff, earth: 0x5a7aa0, sun: 0xffeecf, weather: 140, low: [giantBauble, presents], tall: [giantTree, lamp, firtree(false, true)], outside: [giantTree, giantBauble], deco: rug(0xb81f3a) },
};

// The floor of one room, painted as a picture.
export function paintFloor(theme, W, H, seed, icy, boss) {
  const S = 64, c = document.createElement('canvas'), x = c.getContext('2d'), css = v => '#' + v.toString(16).padStart(6, '0'); c.width = W * S; c.height = H * S;
  let s = seed * 77 + 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const X = i * S, Y = j * S, f = theme.floor;
    if (theme.paint === 'planks') for (let k = 0; k < 2; k++) { x.fillStyle = css(f[Math.floor(r() * f.length)]); x.fillRect(X, Y + k * S / 2, S, S / 2); x.fillStyle = css(theme.line); x.fillRect(X, Y + k * S / 2, S, 2); if ((i + k + j) % 2) x.fillRect(X, Y + k * S / 2, 2, S / 2); }
    else if (theme.paint === 'check') { x.fillStyle = css(f[(i + j) % 2]); x.fillRect(X, Y, S, S); x.strokeStyle = css(theme.line); x.lineWidth = 2; x.strokeRect(X, Y, S, S); x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.roundRect(X + 6, Y + 6, S - 12, S - 12, 10); x.fill(); }
    else { x.fillStyle = css(f[(i * 7 + j * 3) % 3]); x.fillRect(X, Y, S, S); }
  }
  if (theme.paint === 'snow') for (let k = 0; k < W * H * 1.6; k++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.55)' : css(theme.line) + '66'; x.beginPath(); x.ellipse(r() * c.width, r() * c.height, 6 + r() * 34, 3 + r() * 10, 0, 0, 7); x.fill(); }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (icy(i, j)) {                    // ice: shiny blue, round where it ends
    const X = i * S, Y = j * S, n = [icy(i - 1, j), icy(i, j - 1), icy(i + 1, j), icy(i, j + 1)], R = 26; x.fillStyle = '#7cc8f2'; x.beginPath(); x.roundRect(X, Y, S, S, [n[0] || n[1] ? 0 : R, n[1] || n[2] ? 0 : R, n[2] || n[3] ? 0 : R, n[3] || n[0] ? 0 : R]); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(X + 16, Y + 40); x.lineTo(X + 36, Y + 18); x.moveTo(X + 32, Y + 48); x.lineTo(X + 42, Y + 36); x.stroke();
  }
  if (boss) { const X = c.width / 2, Y = c.height / 2, ring = (q, v) => { x.fillStyle = v; x.beginPath(); x.arc(X, Y, q * S, 0, 7); x.fill(); }; ring(3.7, '#ffc93c'); ring(3.5, css(theme.mat)); ring(3.1, '#fff'); ring(2.95, css(theme.mat)); x.fillStyle = '#fff'; x.save(); x.translate(X, Y); for (let k = 0; k < 6; k++) { x.rotate(Math.PI / 3); x.beginPath(); x.roundRect(-8, -2.5 * S, 16, 2.5 * S, 8); x.fill(); for (const q of [-1, 1]) { x.save(); x.translate(0, -1.6 * S); x.rotate(q * 0.8); x.beginPath(); x.roundRect(-6, -0.7 * S, 12, 0.7 * S, 6); x.fill(); x.restore(); } } x.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
