// ---------------------------------------------------------------------------
// warland.js: the land of Santa's battle. Big, outside, and new every time: woods, rocks, rivers, lakes and roads.
// No graphics here (those are in warpaint.js). Both halves are the same, so that it is fair: the right one is the left
// one in a mirror, or turned round. So you never know if the other castle is at the top, in the middle, or at the bottom.
// ---------------------------------------------------------------------------

export const OPEN = 0, TREE = 1, ROCK = 2, WATER = 3;
const SIZES = [[92, 60], [100, 64], [112, 72]], BASE = [['candy', -5, -4], ['candy', 1, -8], ['wood', -5, 4], ['wood', 1, 8], ['any', 6, -4], ['any', 6, 4], ['any', 9, 0], ['any', 11, -5], ['any', 11, 5], ['any', 5, -8], ['any', 5, 8], ['any', 9, -8], ['any', 9, 8], ['post', 15, -4], ['post', 15, 4], ['post', 2, -11]];

export function makeLand(level, rand = Math.random) {
  const [W, H] = SIZES[level], half = W / 2, kind = new Uint8Array(W * H), road = new Uint8Array(W * H), bridge = new Uint8Array(W * H), turn = rand() < 0.5, at = (x, z) => z * W + x, other = (x, z) => [W - 1 - x, turn ? H - 1 - z : z];
  const noise = size => { const N = Array.from({ length: 900 }, () => rand()), v = (a, b) => N[(a + 7) % 30 * 30 + (b + 7) % 30], s = k => k * k * (3 - 2 * k); return (x, z) => { const X = x / size, Z = z / size, a = Math.floor(X), b = Math.floor(Z), p = s(X - a), q = s(Z - b); return (v(a, b) * (1 - p) + v(a + 1, b) * p) * (1 - q) + (v(a, b + 1) * (1 - p) + v(a + 1, b + 1) * p) * q; }; };
  const wood = noise(7), small = noise(2.5), stone = noise(5), pond = noise(8), bend = noise(9), C = { x: 13, z: [15, H / 2, H - 16][Math.floor(rand() * 3)] }, ways = level === 2 ? [9, H - 10] : [10, H / 2, H - 11];
  for (let z = 0; z < H; z++) for (let x = 0; x < half; x++) {
    const edge = x < 2 || z < 2 || z > H - 3, mid = half - 0.5 - x; let k = OPEN; if (wood(x, z) * 0.75 + small(x, z) * 0.25 > 0.6) k = TREE; if (stone(x, z) * 0.7 + small(z, x) * 0.3 > 0.7) k = ROCK; if (pond(x, z) > 0.78) k = WATER;
    if (level === 1 && mid < 1.6 + bend(0, z) * 2.6) k = WATER; if (level === 2 && Math.hypot(mid / 10, (z - H / 2) / 12) < 0.85 + small(x, z) * 0.3) k = WATER; if (level === 0 && Math.hypot(mid / 6, (z - H * 0.33) / 4) < 1) k = ROCK; kind[at(x, z)] = edge ? TREE : k;
  }
  const clear = (x, z, r, walk) => { for (let b = Math.ceil(z - r); b <= z + r; b++) for (let a = Math.ceil(x - r); a <= x + r; a++) { if (a < 2 || b < 2 || a >= half || b > H - 3 || Math.hypot(a - x, b - z) > r) continue; const i = at(a, b); if (walk && kind[i] === WATER) bridge[i] = 1; kind[i] = OPEN; if (walk) road[i] = 1; } };
  const go = (a, b, r = 1.7) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d * 2), w = (rand() - 0.5) * d * 0.3, v = (rand() - 0.5) * 3, L = []; for (let i = 0; i <= n; i++) { const k = i / n, o = Math.sin(k * Math.PI) * w + Math.sin(k * Math.PI * 3) * v, p = { x: a.x + (b.x - a.x) * k - (b.z - a.z) / d * o, z: Math.max(4, Math.min(H - 5, a.z + (b.z - a.z) * k + (b.x - a.x) / d * o)) }; clear(p.x, p.z, r, true); L.push(p); } return L; };
  for (let z = 2; z < H - 2; z++) for (let x = 2; x < 31; x++) if (Math.hypot((x - C.x - 2) / 14, (z - C.z) / 11.5) < 1) kind[at(x, z)] = OPEN;
  for (const [, a, b] of BASE) clear(C.x + a, C.z + b, 2); const wild = [], gifts = []; ways.forEach((z, n) => { const L = go({ x: C.x + 4, z: C.z }, { x: half, z }); if (n === 1 && ways.length === 3) return; const p = L[Math.floor(L.length * 0.72)], far = { x: Math.round(Math.min(half - 5, p.x)), z: Math.round(p.z + (p.z > H / 2 ? -5 : 5)) }; go(p, far, 1.5); clear(far.x, far.z, 2.9); wild.push({ x: far.x, z: far.z, spot: n ? 'wood' : 'candy' }); });
  for (let i = 0; i < 400 && gifts.length < 5 + level; i++) { const x = 4 + Math.floor(rand() * (half - 7)), z = 4 + Math.floor(rand() * (H - 8)); if (kind[at(x, z)] || road[at(x, z)] || Math.hypot(x - C.x, z - C.z) < 16 || gifts.some(g => Math.hypot(g.x - x, g.z - z) < 9) || wild.some(g => Math.hypot(g.x - x, g.z - z) < 5)) continue; gifts.push({ x, z }); const near = { x: C.x + 8, z: C.z }, L = { x: x + (near.x - x) * 0.5, z: z + (near.z - z) * 0.5 }; for (const q of [L, near]) { const d = Math.hypot(q.x - x, q.z - z); for (let k = 0; k < d; k++) clear(x + (q.x - x) * k / d, z + (q.z - z) * k / d, 1); } }
  const pads = [{ x: C.x, z: C.z, spot: 'castle' }, ...BASE.map(([spot, x, z]) => ({ x: C.x + x, z: C.z + z, spot }))].map(p => ({ ...p, side: 0 }));
  for (let z = 0; z < H; z++) for (let x = 0; x < half; x++) { const [a, b] = other(x, z); for (const L of [kind, road, bridge]) L[at(a, b)] = L[at(x, z)]; } const both = L => [...L, ...L.map(p => { const [x, z] = other(p.x, p.z); return { ...p, x, z, ...(p.side === 0 ? { side: 1 } : {}) }; })];
  return { W, H, kind, road, bridge, turn, pads: both(pads), wild: both(wild), gifts: both(gifts) };
}
