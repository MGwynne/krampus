// ---------------------------------------------------------------------------
// world.js: builds a whole floor from the letter maps, and answers "is this spot blocked?"
// All rooms exist at the same time, so the two players can be in different ones.
// Positions are floor tiles: x goes right, z goes down. Rooms share their walls.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add, pivot, candyCane } from '../../game/js/models.js';
import { melt, SWAY, swayTime } from './build.js';
import { tallRoom, gateTop, sky, wreath, softFlakes } from '../../game/js/eyes.js';
import { wallMaterial } from '../../game/js/textures.js';
import { paintBark } from './themes.js';
import { vine, curl } from './creatures.js';
import { THEMES, SCENERY, paintFloor } from './themes.js';

const ROOM = [15, 11];                                        // the inside of a room (a level from the Workshop can have bigger ones)
const SIDE = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }, BACK = { n: 's', s: 'n', e: 'w', w: 'e' };
const pick = L => L[Math.floor(Math.random() * L.length)];
const ROOFS = { [THEMES.workshop.wall[0]]: 0xb97a4a, [THEMES.barracks.wall[0]]: 0xcdbdf2, [THEMES.fortress.wall[0]]: 0x3f8f6a }, WALLS = new Map(), BARKS = new Map();       // these three places have a ceiling. The others are under the sky.
const barkOf = t => { if (!BARKS.has(t)) BARKS.set(t, new T.MeshLambertMaterial({ map: paintBark(t) })); return BARKS.get(t); };
const goldStar = g => { for (let i = 0; i < 5; i++) add(g, 'cone', [0.15, 0.36, 4], 0xffc93c, [Math.sin(i * 1.2566) * 0.2, Math.cos(i * 1.2566) * 0.2, 0.09], { rot: [0, 0, -i * 1.2566], scale: [1, 1, 0.45], glow: 0.3 }); add(g, 'sph', [0.17, 12], 0xffe27a, [0, 0, 0.1], { scale: [1, 1, 0.5], glow: 0.3 }); };
// Roots climb the high walls of the Tanglewood, hang over the top, and frame its gaps.
function climbing(g, t, L, door, high, seed) {
  let n = 0; const h = () => mix(++n, seed), C = t.strands, lit = v => new T.Color(v).multiplyScalar(1.35).getHex();
  for (let i = 0; i < L * 2.6; i++) { let x = (h() * 2 - 1) * L; if (door && Math.abs(x) < 2) x = (x < 0 ? -1 : 1) * (1.75 + h() * 0.5); const w = h() * 6, tall = 0.6 + h() * 0.55, fat = 0.07 + h() * 0.12; vine(g, Array.from({ length: 8 }, (_, j) => [door && Math.abs(x) < 2.4 ? x + Math.sin(w + j) * 0.12 : Math.max(-L, Math.min(L, x + Math.sin(w + j * 0.9) * 0.45)), j / 7 * high * tall, 0.03 + Math.abs(Math.sin(w + j * 1.4)) * 0.14]), fat, fat * 0.3, lit(C[i % 4]), i % 3 ? 0 : 2); }
  if (door) for (let i = 0; i < 5; i++) vine(g, Array.from({ length: 7 }, (_, j) => [-1.9 + j * 0.634, 2.05 + Math.sin(j / 6 * Math.PI) * (0.1 + i * 0.13) + (h() - 0.5) * 0.16, 0.08 + h() * 0.12]), 0.13, 0.07, lit(C[i % 4]), i % 2 ? 0 : 3);
  for (let i = 0; i < L * 1.2; i++) { const x = (h() * 2 - 1) * L, y = 0.5 + h() * (high - 0.8); if (door && Math.abs(x) < 1.7) continue; add(g, 'sph', [0.05 + h() * 0.06, 8], h() < 0.6 ? 0xd8344a : 0x5cffd8, [x, y, 0.1], { glow: 1 }); }
}
const FLOOR = 0, THING = 1, WALL = 2, BELT = { '>': [1.7, 0], '<': [-1.7, 0], '^': [0, -1.7], u: [0, 1.7] };
const mix = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

export class World {
  constructor(def, seed) {
    const [W, H] = this.size = def.size || ROOM; this.def = def; this.theme = THEMES[def.theme]; this.group = new T.Group(); this.time = 0;
    this.rooms = {}; this.doors = []; this.bumpers = []; this.patches = []; if (def.land) { def.land(this); return; }          // a big place outside, without rooms (warland.js)
    const list = Object.entries(def.rooms); this.cols = Math.max(...list.map(([, r]) => r.at[0])) * (W + 1) + W + 2; this.rows = Math.max(...list.map(([, r]) => r.at[1])) * (H + 1) + H + 2;
    this.grid = Array.from({ length: this.rows }, () => Array(this.cols).fill(WALL)); this.iceTiles = new Set(); this.belts = new Map();
    list.forEach(([id, r], i) => this.buildRoom(id, r, seed + i));
    for (const [a, side, b, lock] of def.doors) this.buildDoor(this.rooms[a], side, this.rooms[b], !!lock);
    list.forEach(([id], i) => this.buildWalls(this.rooms[id], seed + i));
    if (def.only) return; this.buildOutside(seed); this.buildSnow();                 // only = just a room to look at, in the Workshop
  }
  // --------------------------------------------------------------- questions ---
  roomAt(x, z) { return Object.values(this.rooms).find(r => x > r.x0 - 0.5 && x < r.x1 + 0.5 && z > r.z0 - 0.5 && z < r.z1 + 0.5) || null; }
  blocked(x, z, radius, flies = false) {
    for (let r = Math.round(z - radius); r <= Math.round(z + radius); r++) for (let c = Math.round(x - radius); c <= Math.round(x + radius); c++) {
      const s = this.grid[r]?.[c] ?? WALL; if (s === FLOOR || (flies && s === THING)) continue;
      const nx = Math.max(c - 0.5, Math.min(x, c + 0.5)), nz = Math.max(r - 0.5, Math.min(z, r + 0.5));
      if ((x - nx) ** 2 + (z - nz) ** 2 < radius * radius - 1e-6) return true;
    }
    return false;
  }
  // Move sideways, then up/down, stopping at walls. Says whether something was in the way.
  move(e, dx, dz, flies = false) {
    let hit = false;
    if (dx) { if (this.blocked(e.x + dx, e.z, e.radius, flies)) hit = true; else e.x += dx; }
    if (dz) { if (this.blocked(e.x, e.z + dz, e.radius, flies)) hit = true; else e.z += dz; }
    for (const b of this.bumpers) { const d = Math.hypot(e.x - b.x, e.z - b.z) || 0.01, over = b.r + e.radius - d; if (over > 0) { const px = (e.x - b.x) / d * over, pz = (e.z - b.z) / d * over; if (!this.blocked(e.x + px, e.z + pz, e.radius)) { e.x += px; e.z += pz; } hit = true; } }
    return hit;
  }
  reach(x, z, angle, radius, max = 20) { let d = 0; while (d < max && !this.blocked(x + Math.sin(angle) * (d + 0.15), z + Math.cos(angle) * (d + 0.15), radius, true)) d += 0.15; return d; }
  freeSpot(x, z, radius = 0.4) {
    for (let d = 0; d < 6; d += 0.5) for (let a = 0; a < 6.28; a += 0.5) { const px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; if (!this.blocked(px, pz, radius) && !this.bumpers.some(b => Math.hypot(b.x - px, b.z - pz) < b.r + radius)) return { x: px, z: pz }; }
    return { x, z };
  }
  icy(x, z) { return this.iceTiles.has(`${Math.round(x)},${Math.round(z)}`) || this.patches.some(p => Math.hypot(p.x - x, p.z - z) < p.r); }
  belt(x, z) { return this.belts.get(`${Math.round(x)},${Math.round(z)}`); }
  // A piece of a conveyor belt. They all share one picture, which slides along.
  layBelt(room, x, z, [dx, dz]) {
    if (!this.beltLook) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; g.fillStyle = '#39406a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#59639c'; for (const y of [0, 32]) g.fillRect(0, y, 64, 3); g.fillStyle = '#ffc93c'; g.beginPath(); for (const [a, b] of [[32, 14], [52, 34], [52, 46], [32, 26], [12, 46], [12, 34]]) g.lineTo(a, b); g.fill(); g.fillStyle = '#c3cce6'; g.fillRect(0, 0, 4, 64); g.fillRect(60, 0, 4, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; this.beltLook = new T.MeshLambertMaterial({ map: t }); }
    const m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).rotateY(Math.atan2(-dx, -dz)), this.beltLook); m.position.set(x, 0.015, z); m.receiveShadow = true; this.group.add(m); room.parts.push(m);
  }
  mark(ch) { for (const r of Object.values(this.rooms)) { const m = r.marks.find(q => q.ch === ch); if (m) return m; } return null; }
  marksOf(ch) { return Object.values(this.rooms).flatMap(r => r.marks.filter(m => m.ch === ch)); }

  // ------------------------------------------------------------------ rooms ---
  buildRoom(id, def, seed) {
    const [W, H] = this.size, [gx, gz] = def.at, x0 = gx * (W + 1) + 1, z0 = gz * (H + 1) + 1, t = THEMES[def.look] || this.theme, own = (def.things || []).map(k => SCENERY[k]);       // a room can have its own look, and its own things
    const room = this.rooms[id] = { id, theme: t, boss: !!def.boss, x0, z0, x1: x0 + W - 1, z1: z0 + H - 1, x: x0 + (W - 1) / 2, z: z0 + (H - 1) / 2, parts: [], marks: [], doors: {}, cleared: false, awake: false, g: new T.Group() };
    def.map.forEach((row, r) => [...row].forEach((ch, c) => {
      const x = x0 + c, z = z0 + r, h = mix(c, r, seed);
      this.grid[z][x] = 'oO'.includes(ch) ? THING : FLOOR;
      if (ch === '.') return;
      if (BELT[ch]) { this.belts.set(`${x},${z}`, BELT[ch]); this.layBelt(room, x, z, BELT[ch]); return; }
      if (ch === '~') { this.iceTiles.add(`${x},${z}`); return; }
      if (!'oO,'.includes(ch)) { room.marks.push({ ch, x, z, room }); return; }
      const at = pivot(room.g, x, 0, z), list = own.length ? own : ch === 'o' ? t.low : t.tall;
      if (ch === ',') t.deco(at, h); else list[Math.floor(mix(r, c, seed + 3) * list.length)](at, h);
    }));
    const tile = (c, r) => def.map[r]?.[c] === '~', floor = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshLambertMaterial({ map: paintFloor(t, W, H, seed + 1, tile, def.boss) }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(room.x, 0, room.z); floor.receiveShadow = true; this.group.add(floor); room.parts.push(floor); if (t.glitch) this.addGlitch(room);
  }
  // Bits of the floor that flicker, and jump about.
  addGlitch(room) { this.flicker ??= []; for (let i = 0; i < 12; i++) { const m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: [0x39f3ff, 0xff3fd0, 0x9a7cff][i % 3], transparent: true, opacity: 0.4, depthWrite: false })); m.position.y = 0.02 + i * 0.001; m.room = room; m.wait = i * 0.13; this.group.add(m); room.parts.push(m); this.flicker.push(m); } }
  buildWalls(room, seed) {
    const t = room.theme, g = room.g, tall = 0.85, done = this.wallDone ??= new Set();
    room.parts.push(g); if (t.dark) { this.buildHeaps(room, seed, g, done); this.group.add(melt(g)); this.buildVines(room, seed); return; }
    for (let z = room.z0 - 1; z <= room.z1 + 1; z++) for (let x = room.x0 - 1; x <= room.x1 + 1; x++) {
      if ((x >= room.x0 && x <= room.x1 && z >= room.z0 && z <= room.z1) || done.has(`${x},${z}`)) continue; done.add(`${x},${z}`);
      if (this.doors.some(d => d.tiles.some(([a, b]) => a === x && b === z))) continue;
      add(g, 'raw', [1, tall, 1], t.wall[(x + z) % 2], [x, tall / 2, z]); add(g, 'raw', [1.06, 0.14, 1.06], t.cap, [x, tall + 0.05, z]);
      if (z === room.z0 - 1 && !room.boss) for (const k of [-0.25, 0.25]) add(g, 'sph', [0.075, 6], (t.bulbs || [0xff4b5c, 0xffd23c, 0x4be07a, 0x4da6ff])[(x * 2 + (k > 0)) % (t.bulbs?.length || 4)], [x + k, 0.62 - Math.abs(k) * (x % 2 ? 0.3 : 0), z + 0.54], { glow: 1 });
    }
    if (room.boss) for (const [x, z] of [[room.x0 - 1, room.z0 - 1], [room.x1 + 1, room.z0 - 1], [room.x0 - 1, room.z1 + 1], [room.x1 + 1, room.z1 + 1]]) { const c = candyCane(1.6, 0.17); c.rotation.x = -Math.PI / 2; const o = pivot(g, x, 0.9, z); o.rotation.y = x < room.x ? 1.57 : -1.57; o.add(c); }
    this.group.add(melt(g));
  }
  // In the Tanglewood nobody built the walls. They are heaps of dead roots, with living ones crawling over them.
  buildHeaps(room, seed, g, done) {
    const t = room.theme; for (let z = room.z0 - 1; z <= room.z1 + 1; z++) for (let x = room.x0 - 1; x <= room.x1 + 1; x++) {
      if ((x >= room.x0 && x <= room.x1 && z >= room.z0 && z <= room.z1) || done.has(`${x},${z}`)) continue; done.add(`${x},${z}`); if (this.doors.some(d => d.tiles.some(([a, b]) => a === x && b === z))) continue;
      for (let i = 0; i < 3; i++) { const h = mix(x, z, seed + i * 7), k = mix(z, x, seed + i * 11), tall = 0.42 + h * 0.42; add(g, 'gem', [0.5, 1], t.heap[Math.floor(k * 3.99)], [x + (k - 0.5) * 0.5, tall * (i ? 0.75 : 0.5), z + (h - 0.5) * 0.5], { rot: [h * 6, k * 6, h * 3], scale: [1.05 + k * 0.25, tall * 1.5, 1.05 + h * 0.25] }); }
      const h = mix(x, z, seed + 50); if (h > 0.84) add(g, 'sph', [0.07 + h * 0.05, 8], h > 0.93 ? 0x5cffd8 : 0xd8344a, [x + (h - 0.9) * 4, 0.75, z + 0.36], { glow: 1 });      // here and there, something glows
    }
  }
  buildVines(room, seed) {
    const [W, H] = this.size, still = new T.Group(), wavy = new T.Group(), C = room.theme.strands; let n = 0; const h = () => mix(++n, seed, room.x0), free = (x, z) => !this.doors.some(d => Math.hypot(d.x - x, d.z - z) < 2.3);
    for (let side = 0; side < 4; side++) for (let q = 0; q < 6; q++) {              // thick ones crawl along the walls, over and under each other
      const long = side < 2 ? W + 1 : H + 1, w = h() * 6, w2 = h() * 6, high = 0.25 + q * 0.13, off = (h() - 0.5) * 0.5, fat = 0.1 + h() * 0.13; let line = [];
      const end = () => { if (line.length > 2) vine(still, line, fat, fat * 0.45, C[(q + side) % 4], q % 2 ? 4 : 0); line = []; };
      for (let k = 0; k <= long; k += 0.8) { const a = off + Math.sin(k * 0.9 + w) * 0.42, y = Math.max(0.05, high + Math.sin(k * 1.35 + w2) * 0.33), x = side < 2 ? room.x0 - 1 + k : (side === 2 ? room.x0 - 1 : room.x1 + 1) + a, z = side < 2 ? (side ? room.z1 + 1 : room.z0 - 1) + a : room.z0 - 1 + k; if (free(x, z)) line.push([x, y, z]); else end(); } end();
    }
    for (let i = 0; i < 44; i++) {                                                // thin ones hang down and creep across the floor
      const side = i % 4, k = h(), x = side < 2 ? room.x0 + k * (W - 1) : side === 2 ? room.x0 - 1 : room.x1 + 1, z = side < 2 ? (side ? room.z1 + 1 : room.z0 - 1) : room.z0 + k * (H - 1), [dx, dz] = [[0, 1], [0, -1], [1, 0], [-1, 0]][side], far = 0.6 + h() * h() * 3.4, w = h() * 6, bend = 0.2 + h() * 0.35; if (!free(x, z)) continue;
      vine(still, [[x - dx * 0.3, 0.7, z - dz * 0.3], [x + dx * 0.35, 0.72 + h() * 0.2, z + dz * 0.35], [x + dx * 0.62, 0.4, z + dz * 0.62], ...Array.from({ length: 7 }, (_, j) => [x + dx * (0.7 + far * j / 6) + dz * Math.sin(w + j * 1.1) * bend, 0.05, z + dz * (0.7 + far * j / 6) + dx * Math.sin(w + j * 1.1) * bend])], 0.07 + h() * 0.08, 0.02, C[i % 4], i % 3 ? 0 : 2);
    }
    for (let i = 0; i < 7; i++) { let x = room.x0 + h() * (W - 1), z = room.z0 + h() * (H - 1), a = h() * 6; const line = []; for (let j = 0; j < 11; j++) { line.push([x, 0.02 + Math.max(0, Math.sin(j * 1.3)) * 0.07, z]); a += (h() - 0.5) * 1.1; x = Math.max(room.x0, Math.min(room.x1, x + Math.sin(a) * 0.45)); z = Math.max(room.z0, Math.min(room.z1, z + Math.cos(a) * 0.45)); } vine(still, line, 0.09, 0.02, C[i % 4]); }      // and some lie about in the middle (you can walk over them)
    for (let i = 0; i < 22; i++) { const side = [0, 2, 3, 0][i % 4], k = h(), x = side < 2 ? room.x0 + k * (W - 1) : side === 2 ? room.x0 - 1 : room.x1 + 1, z = side < 2 ? room.z0 - 1 : room.z0 + k * (H - 1), [dx, dz] = [[0, 1], [0, 1], [1, 0], [-1, 0]][side]; if (!free(x, z)) continue; vine(wavy, curl(x, 0.4, z, dx * (0.5 + h()) + (h() - 0.5) * 0.9, dz * 0.7 + (h() - 0.5) * 0.7, 0.9 + h() * 1.5), 0.1 + h() * 0.09, 0.025, C[i % 4], 2); }
    this.group.add(melt(still)); room.parts.push(still, wavy); melt(wavy); wavy.children.forEach(m => { m.material = SWAY; m.castShadow = false; m.frustumCulled = false; }); this.group.add(wavy);
  }
  // A gap in the roots. Shut, it is a knot of thorns; the big one has a red heart that holds it tight.
  darkDoor(g, d, lock, t) {
    const C = t.strands, frame = new T.Group(), bars = new T.Group(), n = d.x * 3 + d.z; add(frame, 'cyl', [1.6, 1.6, 0.02, 9], t.mat, [0, 0, 0], { scale: [1, 1, 0.42] });
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const h = mix(i, n, s), k = mix(n, i, s); vine(frame, curl(s * (1.45 + h * 0.35), -0.1, (k - 0.5) * 0.8, -s * (0.25 + h * 0.75), (k - 0.5) * 0.5, 1 + k * 1.1, 8), 0.17 - i * 0.015, 0.035, C[i % 4], 2); }
    for (let i = 0; i < (lock ? 13 : 9); i++) { const h = mix(i, n, 3), k = mix(n, i, 4), x = -1.45 + i / (lock ? 12 : 8) * 2.9; vine(bars, i % 3 ? [[x, -0.05, (h - 0.5) * 0.3], [x + (k - 0.5) * 0.5, 0.35, (k - 0.5) * 0.4], [x + (h - 0.5) * 0.7, 0.75, 0], [x + (k - 0.5) * 0.9, 1 + h * 0.35, (h - 0.5) * 0.4]] : [[-1.55, 0.2 + h * 0.6, 0.1], [-0.5, 0.3 + k * 0.6, -0.15], [0.5, 0.2 + h * 0.7, 0.2], [1.55, 0.3 + k * 0.6, 0]], 0.1, 0.05, C[i % 4], 1); }
    if (lock) { add(bars, 'gem', [0.36, 1], 0x5a1020, [0, 0.72, 0.12]); add(bars, 'sph', [0.21, 12], 0xff4a5c, [0, 0.74, 0.3], { glow: 1 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; vine(bars, [[Math.sin(a) * 0.8, 0.72 + Math.cos(a) * 0.55, 0.05], [Math.sin(a + 0.4) * 0.5, 0.72 + Math.cos(a + 0.4) * 0.4, 0.25], [Math.sin(a + 0.8) * 0.16, 0.74 + Math.cos(a + 0.8) * 0.16, 0.45]], 0.08, 0.03, C[i % 4]); } }
    g.add(melt(frame)); return bars;
  }
  buildDoor(a, side, b, lock) {
    const [W, H] = this.size, [vx, vz] = SIDE[side], x = a.x + vx * (W + 1) / 2, z = a.z + vz * (H + 1) / 2, across = vx !== 0;
    const d = { a, b, x, z, side, lock, open: false, tiles: [-1, 0, 1].map(k => across ? [x, z + k] : [x + k, z]), show: 0 };
    a.doors[side] = d; b.doors[BACK[side]] = d; this.doors.push(d);
    const t = b.theme, [c1, c2] = t.stripes || [0xffffff, 0xe2273b], gold = lock ? 0xffc93c : c2;
    const g = pivot(this.group, x, 0, z); if (across) g.rotation.y = Math.PI / 2;
    const dark = t.dark, frame = new T.Group(); add(frame, 'raw', [3, 0.02, 1.05], t.mat, [0, 0, 0]);
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) add(frame, 'cyl', [0.2, 0.2, 0.27, 12], (i % 2) === (lock ? 1 : 0) ? c1 : gold, [s * 1.62, 0.13 + i * 0.26, 0]); add(frame, 'sph', [0.27, 14], lock ? 0xffe27a : 0xffffff, [s * 1.62, 1.72, 0], { glow: lock ? 1 : 0 }); }
    if (!dark) g.add(melt(frame));
    const bars = dark ? this.darkDoor(g, d, lock, t) : new T.Group(); if (!dark) { for (let i = -3; i <= 3; i++) for (let k = 0; k < 4; k++) add(bars, 'cyl', [0.09, 0.09, 0.22, 10], (k + i + 9) % 2 ? c1 : gold, [i * 0.42, 0.11 + k * 0.22, 0]); add(bars, 'box', [3, 0.13, 0.2, 0.05], 0xffc93c, [0, 0.9, 0]);
    if (lock) { add(bars, 'box', [0.8, 0.65, 0.5, 0.14], 0xffc93c, [0, 0.95, 0]); add(bars, 'tor', [0.24, 0.08, Math.PI], 0xffffff, [0, 1.27, 0]); add(bars, 'cyl', [0.09, 0.09, 0.54], 0x2a1a2e, [0, 0.98, 0], { rot: [Math.PI / 2, 0, 0] }); }
    }
    d.gate = melt(bars); g.add(d.gate); d.dark = dark; if (!dark) { d.top = gateTop(c1, gold, 0xffc93c); d.gate.add(d.top); }
    d.glow = new T.Mesh(dark ? new T.CircleGeometry(0.5, 24).scale(2.5, 0.95, 1) : new T.PlaneGeometry(2.8, 0.95), new T.MeshBasicMaterial({ color: 0x6dff9a, transparent: true, opacity: 0.6, depthWrite: false })); d.glow.rotation.x = -Math.PI / 2; d.glow.position.y = 0.04; g.add(d.glow);
    this.setDoor(d, false);
  }
  setDoor(d, open) { const changed = d.open !== open; d.open = open; for (const [x, z] of d.tiles) this.grid[z][x] = open ? FLOOR : WALL; d.glow.visible = open; return changed; }

  buildOutside(seed) {
    const t = this.theme, E = 9, parts = new Map();       // in squares, so what a camera cannot see is not drawn
    const ground = new T.Mesh(new T.PlaneGeometry(this.cols + 60, this.rows + 60), new T.MeshLambertMaterial({ color: t.ground })); ground.rotation.x = -Math.PI / 2; ground.position.set(this.cols / 2, -0.03, this.rows / 2); ground.receiveShadow = true; this.group.add(ground);
    for (let z = -E; z < this.rows + E; z += 2) for (let x = -E; x < this.cols + E; x += 2) {
      const h = mix(x, z, seed), px = x + h, pz = z + mix(z, x, seed); if (h < 0.45) continue;
      if (Object.values(this.rooms).some(r => px > r.x0 - 2.4 && px < r.x1 + 2.4 && pz > r.z0 - 2.4 && pz < r.z1 + 3.4)) continue;     // never in front of a room
      const key = `${Math.floor(px / 12)},${Math.floor(pz / 12)}`; if (!parts.has(key)) parts.set(key, new T.Group()); const at = pivot(parts.get(key), px, 0, pz); at.scale.setScalar(0.9 + h * 0.8); t.outside[Math.floor(mix(x, z, seed + 5) * t.outside.length)](at, h);
    }
    for (const g of parts.values()) { melt(g); g.children.forEach(m => { m.castShadow = false; }); this.group.add(g); (this.outside ??= []).push(g); }
  }
  buildSnow() {
    const n = this.theme.weather, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set([Math.random() * (this.cols + 8) - 4, Math.random() * 7, Math.random() * (this.rows + 8) - 4], i * 3);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); this.snow = new T.Points(geo, new T.PointsMaterial({ color: this.theme.flake || 0xffffff, size: 0.14, transparent: true, opacity: 0.85, depthWrite: false })); this.snow.frustumCulled = false; this.group.add(this.snow);
  }
  // ------------------------------------------------------- through an elf's eyes ---
  // Each half of the screen can be different, so this is called just before each picture is drawn.
  // p is the elf whose eyes we use, or nothing for the view from above, which looks as it always did.
  setFirst(p) {
    if (!p && !this.first) return; this.first = !!p; const all = Object.values(this.rooms), seen = new Set();
    if (p) {                                                       // walls hide the rooms further away, so do not draw them
      if (!this.tall) this.buildTall(); const go = (r, far) => { seen.add(r); for (const d of Object.values(r.doors)) { const next = d.a === r ? d.b : d.a; if (far === 0 || (far < 2 && d.open)) if (!seen.has(next) || far === 0) go(next, far + 1); } }; go(p.room, 0);
    }
    for (const r of all) { const on = !p || seen.has(r); r.parts.forEach(o => { o.visible = on; }); if (r.tall) r.tall.visible = !!p && on; }
    if (this.soft) this.snow.material = p ? this.soft : this.hard;
    const roof = p && ROOFS[p.room.theme.wall[0]]; this.outside?.forEach(g => { g.visible = !roof; }); if (this.sky) { this.sky.visible = !!p; if (p) this.sky.position.set(p.x, 0, p.z); }
    for (const d of this.doors) { if (d.top) { d.top.visible = !!p; d.top.scale.y = Math.max(0.01, 1 + d.gate.position.y / 1.6); } else d.gate.scale.y = p ? 1.65 : 1; }
  }
  buildTall() {                                     // only once for each floor
    this.tall = true;
    const [W, H] = this.size; this.sky = sky(this.theme.bg, !!this.theme.dark); this.group.add(this.sky); this.hard = this.snow.material; this.soft = softFlakes(this.hard); if (this.def.land) return;
    for (const r of Object.values(this.rooms)) {
      const t = r.theme, roof = ROOFS[t.wall[0]] || 0, wall = t.dark ? barkOf(t) : wallMaterial(WALLS.get(t) || WALLS.set(t, { wall: [t.wall[0], t.wall[1], t.wall[0]], paint: ['planks'].includes(t.paint) || t === THEMES.forest ? 'wood' : 'stone' }).get(t));
      r.tall = tallRoom({ W, H, doors: Object.keys(r.doors).join(''), wall, trim: t.cap, high: t.dark ? 3.3 : roof ? 4 : 2.6, roof, deep: 0.5, inset: 0.108, lights: t.bulbs || [0xff4b5c, 0xffd23c, 0x4be07a, 0x4da6ff], art: (g, i) => (i % 2 ? goldStar(g) : wreath(g)), dark: t.dark && ((g, side, L, door, high) => climbing(g, t, L, door, high, r.x0 + r.z0 * 3 + side.charCodeAt(0))) }); r.tall.position.set(r.x, 0, r.z); this.group.add(r.tall);
    }
  }
  update(dt) {
    this.time += dt; swayTime.value = this.time;
    for (const d of this.doors) { d.gate.position.y += ((d.open ? -1.8 : 0) - d.gate.position.y) * Math.min(1, dt * 7); d.gate.visible = d.gate.position.y > -1.6; d.glow.material.opacity = 0.45 + 0.25 * Math.sin(this.time * 4); }
    if (this.beltLook) this.beltLook.map.offset.y -= dt * 1.7;
    for (const m of this.flicker || []) if ((m.wait -= dt) <= 0) { const R = m.room, w = pick([0.25, 0.5, 1, 2]), h = pick([0.12, 0.25, 0.5]); m.wait = 0.35 + Math.random() * 1.1; m.scale.set(w, 1, h); m.position.x = R.x0 + w / 2 + Math.random() * (R.x1 - R.x0 - w); m.position.z = R.z0 + Math.random() * (R.z1 - R.z0); m.material.opacity = 0.15 + Math.random() * 0.35; }
    const p = this.snow.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * (0.5 + (i % 5) * 0.15); if (y < 0) y = 7; p.setY(i, y); } p.needsUpdate = true;
  }
  dispose() { this.soft?.dispose(); for (const r of Object.values(this.rooms)) if (r.tall) { r.tall.userData.dispose(); this.group.remove(r.tall); } this.group.traverse(m => { if (m.isMesh || m.isPoints) { m.geometry.dispose(); if (m.material.map) m.material.map.dispose(); if (!m.material.vertexColors) m.material.dispose(); } }); }
}
