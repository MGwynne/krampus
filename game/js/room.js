// ---------------------------------------------------------------------------
// room.js: turns a letter map from floors.js into a 3D room, and answers the
// one question the game rules care about: "is this spot blocked?"
// ---------------------------------------------------------------------------
import * as T from '../lib/three.module.js';
import { add, pivot, bake, mat } from './models.js';
import { THEMES } from './themes.js';
import { paintFloor, wallMaterial } from './textures.js';
import { tallRoom, gateTop, sky } from './eyes.js';

export const DIRS = {
  n: { x: 0, z: -1, back: 's' }, s: { x: 0, z: 1, back: 'n' },
  e: { x: 1, z: 0, back: 'w' }, w: { x: -1, z: 0, back: 'e' },
};
const WALL = 1, SCENERY = 2;
const hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

export class Room {
  constructor(def, themeName, seed = 0) {
    this.def = def; this.theme = THEMES[themeName];
    this.map = def.map; this.H = def.map.length; this.W = def.map[0].length;
    this.group = new T.Group();
    this.marks = [];               // letters other modules care about: enemies, chests, switches...
    this.bumpers = [];             // round solid things such as chests: {x, z, r}
    this.solid = this.map.map(row => [...row].map(ch => ch === '#' ? WALL : 'oOqxRP'.includes(ch) ? SCENERY : 0));
    this.time = 0;
    this.build(seed);
  }
  tileX(c) { return c - (this.W - 1) / 2; }
  tileZ(r) { return r - (this.H - 1) / 2; }
  mark(ch) { return this.marks.find(m => m.ch === ch); }

  // ---------------------------------------------------------------- rules ---
  // Is a circle at (x, z) touching anything solid?
  blocked(x, z, radius, flies = false) {
    const c0 = Math.round(x - radius + (this.W - 1) / 2), c1 = Math.round(x + radius + (this.W - 1) / 2);
    const r0 = Math.round(z - radius + (this.H - 1) / 2), r1 = Math.round(z + radius + (this.H - 1) / 2);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const s = this.solid[r]?.[c] ?? WALL;
      if (!s || (flies && s === SCENERY)) continue;
      const nx = Math.max(this.tileX(c) - 0.5, Math.min(x, this.tileX(c) + 0.5));
      const nz = Math.max(this.tileZ(r) - 0.5, Math.min(z, this.tileZ(r) + 0.5));
      if ((x - nx) ** 2 + (z - nz) ** 2 < radius * radius - 1e-6) return true;
    }
    return false;
  }
  // Move sideways, then up/down, stopping at walls. Returns true if something was in the way.
  move(e, dx, dz, flies = false) {
    let hit = false;
    if (dx) { if (this.blocked(e.x + dx, e.z, e.radius, flies)) hit = true; else e.x += dx; }
    if (dz) { if (this.blocked(e.x, e.z + dz, e.radius, flies)) hit = true; else e.z += dz; }
    return hit;
  }
  // How far can a circle travel in a straight line?
  reach(x, z, angle, radius, max = 30) {
    let d = 0;
    while (d < max && !this.blocked(x + Math.sin(angle) * (d + 0.15), z + Math.cos(angle) * (d + 0.15), radius)) d += 0.15;
    return d;
  }
  // The nearest empty spot to (x, z).
  freeSpot(x, z, radius = 0.45) {
    for (let d = 0; d < 6; d += 0.5) for (let a = 0; a < 6.28; a += 0.5) {
      const px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
      if (!this.blocked(px, pz, radius)) return { x: px, z: pz };
    }
    return { x: 0, z: 0 };
  }

  // Scenery you can walk up to, away from doors and anything important. Good for hiding things.
  hidingSpots(away = 0) {
    const d = Object.values(this.doors)[0], v = DIRS[d.dir], seen = new Set(), out = [], todo = [[Math.round(d.x - v.x + (this.W - 1) / 2), Math.round(d.z - v.z + (this.H - 1) / 2)]];
    while (todo.length) { const [c, r] = todo.pop(), k = `${c},${r}`; if (seen.has(k) || this.solid[r]?.[c] !== 0) continue; seen.add(k); todo.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]); }
    this.map.forEach((row, r) => [...row].forEach((ch, c) => {
      const x = this.tileX(c), z = this.tileZ(r), far = q => Math.hypot(q.x - x, q.z - z) >= away;
      if ('oO'.includes(ch) && [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => seen.has(`${c + a},${r + b}`)) && Object.values(this.doors).every(far) && this.marks.filter(m => 'KRPC123c'.includes(m.ch)).every(far)) out.push({ x, z });
    }));
    return out;
  }

  setDoor(dir, open, instant = false) {
    const d = this.doors[dir];
    if (!d) return;
    const changed = d.open !== open;
    d.open = open;
    d.tiles.forEach(([c, r]) => { this.solid[r][c] = open ? 0 : WALL; });
    if (instant) d.gate.position.y = open ? -1.5 : 0;
    d.glow.visible = open;
    d.bar.visible = !open;
    return changed;
  }
  setLock(dir, locked) { const d = this.doors[dir]; d.locked = locked; d.lockSign.visible = locked; }

  // --------------------------------------------------------------- scenery ---
  build(seed) {
    const { W, H, theme } = this, g = new T.Group();
    this.doors = {};
    for (const [dir, d] of Object.entries(this.def.doors)) {
      const mc = (W - 1) / 2, mr = (H - 1) / 2, side = dir === 'e' || dir === 'w';
      const tiles = [-1, 0, 1].map(k => side ? [dir === 'e' ? W - 1 : 0, mr + k] : [mc + k, dir === 's' ? H - 1 : 0]);
      this.doors[dir] = { ...d, dir, tiles, open: false, locked: false, x: this.tileX(tiles[1][0]), z: this.tileZ(tiles[1][1]) };
    }
    const doorAt = (c, r) => Object.values(this.doors).some(d => d.tiles.some(t => t[0] === c && t[1] === r));

    // The ground outside is a frame round the room, so nothing on the floor can poke out under a wall.
    for (const s of [-1, 1]) { add(g, 'raw', [W + 40, 0.3, 17], theme.ground, [0, -0.1, s * (H / 2 + 8.5)]); add(g, 'raw', [20, 0.3, H], theme.ground, [s * (W / 2 + 10), -0.1, 0]); }
    this.floorMap = paintFloor(theme, W, H, seed + W, doorAt, this.def.boss);
    this.ground = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshLambertMaterial({ map: this.floorMap }));
    this.ground.rotation.x = -Math.PI / 2; this.ground.receiveShadow = true; this.group.add(this.ground);
    const wallMat = wallMaterial(theme);
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const ch = this.map[r][c], x = this.tileX(c), z = this.tileZ(r), h = hash(c, r, seed);
      const door = doorAt(c, r);
      if (ch === '#' && !door) {
        const north = r === 0, south = r === H - 1;
        const tall = north ? 1.55 : south ? 0.42 : 0.95;
        add(g, 'box', [1.002, tall, 1.002, 0.05], 0xffffff, [x, tall / 2 - 0.05, z]).material = wallMat;
        if (theme.cap) add(g, 'box', [1.06, 0.13, 1.06, 0.06], theme.cap, [x, tall - 0.02, z]);
        continue;
      }
      if ('.# '.includes(ch)) continue;
      const at = pivot(g, x, 0, z), pick = list => list[Math.floor(hash(r, c, seed + 3) * list.length)];
      if (ch === 'o') pick(theme.low)(at, h);
      else if (ch === 'O') pick(theme.tall)(at, h);
      else if (ch === 'd') theme.decor(at, h);
      else if (ch !== 'x') this.marks.push({ ch, x, z, c, r });
    }
    // Little bits near the walls so the floor is not bare.
    for (let i = 0; i < 9; i++) {
      const c = 1 + Math.floor(hash(i, 1, seed) * (W - 2)), r = 1 + Math.floor(hash(i, 2, seed) * (H - 2));
      if (this.map[r][c] === '.') theme.scatter(pivot(g, this.tileX(c) + hash(i, 3) * 0.5 - 0.25, 0, this.tileZ(r)), hash(i, 4, seed));
    }
    // A string of Christmas lights along the back wall, and wall decorations.
    const zb = -H / 2 + 1.03, low = new T.Group();       // the high walls have their own, so these are only for the view from above
    let n = 0;
    for (let x = -W / 2 + 1.2; x < W / 2 - 1; x += 0.42, n++) {
      if (this.doors.n && Math.abs(x) < 1.9) continue;
      const y = 1.25 - Math.abs(Math.sin(n * 0.52)) * 0.24;
      add(low, 'sph', [0.065, 8], theme.bulbs[n % 4], [x, y, zb], { glow: 1.01 });
    }
    this.bulbs = theme.bulbs.map(c => mat(c, 1.01));
    for (let x = -W / 2 + 2.5; x <= W / 2 - 2; x += 3) if (!this.doors.n || Math.abs(x) > 2.4) theme.wallArt(pivot(low, x, 0.62, zb - 0.02), hash(x, 9, seed));
    // Scenery outside the walls.
    for (let i = 0; i < 26; i++) {
      const side = i % 3, a = hash(i, 5, seed), b = hash(i, 6, seed);
      const x = side === 0 ? -W / 2 - 1 - a * 6 : side === 1 ? W / 2 + 1 + a * 6 : (a - 0.5) * W * 1.4;
      const z = side === 2 ? -H / 2 - 1 - b * 3 : (b - 0.5) * H * 1.15;
      const at = pivot(g, x, -0.25, z); at.scale.setScalar(0.9 + a * 0.9); at.rotation.y = b * 6;
      theme.outside(at, b);
    }
    this.fixed = bake(g);
    this.group.add(this.fixed); this.low = bake(low); this.group.add(this.low);
    for (const d of Object.values(this.doors)) this.buildDoor(d);
    this.buildWeather();
  }

  buildDoor(d) {
    const g = pivot(this.group, d.x, 0, d.z), side = d.dir === 'e' || d.dir === 'w', boss = d.to === 'boss';
    if (side) g.rotation.y = Math.PI / 2;
    const frame = new T.Group(), c1 = boss ? 0x2a1822 : 0xe2273b, c2 = boss ? 0xb3202f : 0xffffff;
    const tall = d.dir === 's' ? 0.7 : 1.5;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) add(frame, 'cyl', [0.17, 0.17, tall / 6 + 0.01, 12], i % 2 ? c1 : c2, [s * 1.62, (i + 0.5) * tall / 6, 0]);
      add(frame, 'sph', [0.23, 14], boss ? 0xff3b2f : 0xffc93c, [s * 1.62, tall + 0.14, 0], { glow: boss ? 1.1 : 0.45 });
      if (boss) add(frame, 'cone', [0.12, 0.5, 8], 0xe9d9b8, [s * 1.62, tall + 0.5, 0], { rot: [0, 0, -s * 0.35] });
    }
    g.add(bake(frame));
    d.gate = pivot(g);
    const bars = new T.Group();
    for (let i = -3; i <= 3; i++) for (let k = 0; k < 5; k++) add(bars, 'cyl', [0.075, 0.075, 0.2, 10], (k + i + 9) % 2 ? c1 : c2, [i * 0.42, 0.1 + k * 0.2, 0]);
    add(bars, 'box', [3, 0.1, 0.13, 0.04], boss ? 0x54404c : 0xffc93c, [0, 0.8, 0]);
    d.lean = side ? (d.dir === 'w' ? -0.75 : 0.75) : 0;           // lean side gates over so you can see the bars
    const leaning = new T.Group(); leaning.add(bars); d.bars = bake(leaning); d.bars.rotation.x = d.lean; d.gate.add(d.bars); d.top = gateTop(c1, c2, boss ? 0x54404c : 0xffc93c); d.gate.add(d.top);
    // Green mat = you can go through. Red mat = shut.
    const pad = (color) => { const m = new T.Mesh(new T.PlaneGeometry(2.8, 0.8), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; g.add(m); return m; };
    d.glow = pad(boss ? 0xff7a2a : 0x4dff88); d.bar = pad(0xff2b2b); d.bar.material.opacity = 0.3;
    d.lockSign = pivot(g, 0, 1.05, 0);
    const lock = new T.Group();
    if (d.lock === 'key') {
      add(lock, 'box', [0.62, 0.5, 0.22, 0.08], 0xffc93c, [0, 0, 0], { glow: 0.2 });
      add(lock, 'tor', [0.2, 0.06, Math.PI], 0xdfe6ee, [0, 0.24, 0]);
      add(lock, 'cyl', [0.07, 0.07, 0.24], 0x2a1822, [0, 0.04, 0], { rot: [Math.PI / 2, 0, 0] });
    } else {
      add(lock, 'tor', [0.34, 0.07], 0xc05cff, [0, 0, 0], { glow: 0.9 });
      add(lock, 'gem', [0.17], 0xe7b8ff, [0, 0, 0], { glow: 0.9 });
    }
    if (side) lock.rotation.y = -Math.PI / 2;     // always face the camera
    d.lock3 = lock; d.side = side; d.lockSign.add(lock); d.lockSign.visible = false;
  }

  // Through the elf's eyes: high walls, a ceiling, upright gates. From above: everything as it always was.
  setFirst(on) {
    if (on === !!this.first) return; this.first = on;
    if (on && !this.tall) {
      const { theme: t } = this, open = t === THEMES.entrance; this.tall = tallRoom({ W: this.W - 2, H: this.H - 2, doors: Object.keys(this.doors).join(''), wall: wallMaterial(t), trim: t.cap, high: open ? 2.7 : 4, roof: open ? 0 : t.wall[2], lights: t.bulbs, ends: true, art: (g, i) => { g.scale.setScalar(1.35); t.wallArt(g, hash(i, 9, this.W)); } }); this.sky = sky(t.bg, true); this.group.add(this.tall, this.sky);
    }
    if (this.tall) this.tall.visible = this.sky.visible = on; this.low.visible = !on;
    for (const d of Object.values(this.doors)) { d.bars.rotation.x = on ? 0 : d.lean; this.sinkTop(d); if (d.side) d.lock3.rotation.y = on ? 0 : -Math.PI / 2; d.lockSign.scale.setScalar(on ? 1.5 : 1); }
  }
  sinkTop(d) { d.top.visible = !!this.first && d.gate.position.y > -1.4; d.top.scale.y = Math.max(0.01, 1 + d.gate.position.y / 1.45); }
  buildWeather() {
    const n = this.theme.weather.count, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * (this.W + 8); pos[i * 3 + 1] = Math.random() * 5; pos[i * 3 + 2] = (Math.random() - 0.5) * (this.H + 5); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    this.weather = new T.Points(geo, new T.PointsMaterial({ color: this.theme.weather.color, size: this.theme.weather.size, map: dot(), transparent: true, opacity: 0.8, depthWrite: false }));
    this.weather.frustumCulled = false;
    this.group.add(this.weather);
  }

  update(dt) {
    this.time += dt;
    for (const d of Object.values(this.doors)) {
      const want = d.open ? -1.5 : 0;
      d.gate.position.y += (want - d.gate.position.y) * Math.min(1, dt * 9);
      this.sinkTop(d);
      d.glow.material.opacity = 0.4 + 0.2 * Math.sin(this.time * 4);
      if (d.locked) d.lockSign.position.y = 1.05 + Math.sin(this.time * 3) * 0.06;
    }
    this.bulbs.forEach((m, i) => { m.emissiveIntensity = 0.45 + 0.75 * Math.max(0, Math.sin(this.time * 2.6 + i * 1.57)); });
    const p = this.weather.geometry.attributes.position, w = this.theme.weather;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) - w.fall * dt * (0.6 + (i % 5) * 0.2);
      if (y < 0) y = 5; else if (y > 5) y = 0;
      p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(this.time + i) * dt * 0.25);
    }
    p.needsUpdate = true;
  }
  dispose() {
    this.ground.geometry.dispose(); this.ground.material.dispose(); this.floorMap.dispose();
    this.group.traverse(o => { if (o.userData.dispose) o.userData.dispose(); });
    for (const d of Object.values(this.doors)) for (const m of [d.glow, d.bar]) { m.geometry.dispose(); m.material.dispose(); }
    this.weather.geometry.dispose(); this.weather.material.dispose();
  }
}

let dotTex;
function dot() {
  if (dotTex) return dotTex;
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  return dotTex = new T.CanvasTexture(c);
}
