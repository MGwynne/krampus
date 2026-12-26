// ---------------------------------------------------------------------------
// puzzles.js: one short puzzle per floor. Solving it opens the big gold door.
// Each puzzle says what to do next: next(player) gives a place to go, and icons() is for the screen.
// ---------------------------------------------------------------------------
import { carried } from '../../game/js/eyes.js';
import * as T from '../../game/lib/three.module.js';
import { add, pivot } from '../../game/js/models.js';
import { copyOf } from './build.js';
import { thing } from './models.js';
import { sfx } from './audio.js';

const DRUMS = { 1: 0xe2273b, 2: 0xffc93c, 3: 0x3d7be0 };
const drum = n => copyOf('drum' + n, () => {
  const g = new T.Group(); add(g, 'cyl', [0.55, 0.55, 0.5, 24], DRUMS[n], [0, 0.26, 0]); for (const y of [0.04, 0.5]) add(g, 'cyl', [0.6, 0.6, 0.09, 24], 0xffffff, [0, y, 0]); add(g, 'cyl', [0.52, 0.52, 0.04, 24], 0xfff6e8, [0, 0.55, 0]); pips(g, n, 0.58, 0); return { root: g, p: {} };
}).root;
const pips = (g, n, y, z, glow = 0) => { for (let i = 0; i < n; i++) add(g, 'sph', [0.1, 12], 0x2a1a2e, [(i - (n - 1) / 2) * 0.27, y, z], { scale: [1, 0.4, 1], glow }); };
const board = order => { const g = new T.Group(); for (const s of [-1, 1]) add(g, 'box', [0.16, 1.2, 0.16], 0x9a6236, [s * 1.5, 0.6, 0]); add(g, 'box', [3.7, 1.15, 0.16, 0.08], 0xfff6e8, [0, 1.35, 0]); add(g, 'box', [3.9, 0.14, 0.24, 0.05], 0xffc93c, [0, 1.95, 0]); order.forEach((n, i) => { const q = pivot(g, -1.15 + i * 1.15, 1.35, 0.1); add(q, 'cyl', [0.42, 0.42, 0.1, 24], DRUMS[n], [0, 0, 0], { rot: [Math.PI / 2, 0, 0] }); for (let k = 0; k < n; k++) add(q, 'sph', [0.09, 10], 0xffffff, [(k - (n - 1) / 2) * 0.24, 0, 0.08], { glow: 1 }); if (i < 2) add(q, 'cone', [0.1, 0.18, 3], 0x2a1a2e, [0.58, 0, 0], { rot: [0, 0, -Math.PI / 2] }); }); return g; };
const candle = () => copyOf('candle', () => { const g = new T.Group(); add(g, 'cyl', [0.34, 0.4, 0.16, 18], 0xffc93c, [0, 0.08, 0]); add(g, 'cyl', [0.2, 0.2, 0.8, 16], 0xe2273b, [0, 0.55, 0]); add(g, 'cyl', [0.215, 0.215, 0.1, 16], 0xffffff, [0, 0.9, 0]); add(g, 'cyl', [0.03, 0.03, 0.14, 6], 0x2a1a2e, [0, 1, 0]); return { root: g, p: {} }; }).root;
const fire = () => { const g = new T.Group(); for (let i = 0; i < 4; i++) add(g, 'cap', [0.09, 0.55], 0x7a4a26, [0, 0.12, 0], { rot: [Math.PI / 2, 0, i * 0.8] }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; add(g, 'gem', [0.15], 0x8d95a6, [Math.sin(a) * 0.55, 0.08, Math.cos(a) * 0.55]); } return g; };
const spot = c => { const g = new T.Group(); const m = new T.Mesh(new T.CircleGeometry(0.62, 32), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; g.add(m); const s = thing('bigstar'); s.rotation.x = -Math.PI / 2; s.scale.set(1.1, 1.1, 0.15); s.position.y = 0.05; g.add(s); return g; };

export function makePuzzle(game) { return new PUZZLES[game.floor.puzzle.type](game); }

export class Puzzle {
  constructor(game) { this.game = game; this.solved = false; this.world = game.world; this.cfg = game.floor.puzzle; this.setup(); const d = this.door = this.world.doors.find(q => q.lock), a = d.a; game.addThing({ x: d.x + (a.x - d.x) * 0.09, z: d.z + (a.z - d.z) * 0.12, range: 1.9, label: () => this.solved || !a.cleared ? '' : this.hasKey ? 'Unlock' : 'Locked', use: () => { if (this.hasKey) this.solve(); else { sfx('no'); game.hud.toastAll(this.cfg.goal + '!'); } } }); }
  put(obj, x, z, y = 0) { obj.position.set(x, y, z); this.game.scene.add(obj); this.game.extras.push(obj); return obj; }
  solve() { if (this.solved) return; this.solved = true; sfx('solve'); this.game.puzzleSolved(); }
  update() {}
  icons() { return ''; }
}
export const PUZZLES = {                         // spain.js adds five more
  // Floor 1: one of three presents has the key in it.
  key: class extends Puzzle {
    setup() {
      const right = 1 + Math.floor(Math.random() * 3); this.boxes = ['1', '2', '3'].map((n, i) => {
        const m = this.world.mark(n), obj = this.put(thing('box' + (i + 1)), m.x, m.z), box = { ...m, open: false }; obj.scale.setScalar(1.35); this.world.bumpers.push({ x: m.x, z: m.z, r: 0.5 });
        this.game.addThing({ x: m.x, z: m.z, range: 1.6, label: () => box.open ? '' : 'Open', use: p => { box.open = true; this.game.fx.play(null, 0.3, k => obj.scale.setScalar(1.35 * (1 - k * 0.75))); this.game.fx.explosion(m.x, m.z, 0.9, [0xffc93c, 0xff7aa0, 0xffffff]); sfx('chest'); if (i + 1 === right) { this.hasKey = true; this.key = this.put(thing('key'), m.x, m.z, 1.4); this.holder = p; this.game.hud.toastAll('The key! Take it to the big gold lock.', 5); sfx('good'); } else { this.game.hud.toast(p.i, 'Boing! Not in this one.'); this.game.drop('heart', m.x, m.z + 1); } } }); return box;
      });
    }
    solve() { super.solve(); if (this.key) this.key.visible = false; }
    update() { if (this.key?.visible) { const p = this.holder; this.key.position.set(p.x, 2.1 + Math.sin(this.world.time * 4) * 0.08, p.z); this.key.rotation.y += 0.04; } }
    next() { return this.hasKey ? { x: this.door.x + Math.sign(this.door.a.x - this.door.x) * 1.4, z: this.door.z, room: this.door.a, use: true } : this.boxes.find(b => !b.open); }
    icons() { return this.hasKey ? '🔑' : '🎁'.repeat(this.boxes.filter(b => !b.open).length); }
  },
  // Floor 2: press the drums in the order on the sign.
  order: class extends Puzzle {
    setup() {
      this.order = [1, 2, 3].map(n => [Math.random(), n]).sort((a, b) => a[0] - b[0]).map(q => q[1]); this.at = 0; const s = this.world.mark('S'); this.put(board(this.order), s.x, s.z - 0.1); for (const k of [-1, 0, 1]) this.world.bumpers.push({ x: s.x + k, z: s.z - 0.1, r: 0.5 });
      this.drums = [1, 2, 3].map(n => { const m = this.world.mark(String(n)), obj = this.put(drum(n), m.x, m.z), d = { ...m, n, obj, hop: 0 }; this.world.bumpers.push({ x: m.x, z: m.z, r: 0.6 }); this.game.addThing({ x: m.x, z: m.z, range: 1.7, label: () => this.solved || d.lit ? '' : 'Press', use: () => this.press(d) }); return d; });
    }
    press(d) { d.hop = 1; sfx('drum' + d.n); if (this.order[this.at] === d.n) { d.lit = this.put(thing('bigstar'), d.x, d.z, 1.3); this.game.fx.burst(d.x, 1, d.z, { n: 14, colors: [0xffc93c, 0xffffff] }); if (++this.at === 3) this.solve(); } else { sfx('no'); this.wrong = (this.wrong || 0) + 1; this.game.hud.toastAll('Oops! Look at the sign and try again.'); this.at = 0; for (const q of this.drums) if (q.lit) { q.lit.visible = false; q.lit = null; } } }
    update(dt) { for (const d of this.drums) { d.hop = Math.max(0, d.hop - dt * 3); const hint = this.wrong && !this.solved && d.n === this.order[this.at] ? Math.abs(Math.sin(this.world.time * 5)) * 0.18 : 0; d.obj.position.y = hint; d.obj.scale.set(1, 1 - d.hop * 0.35, 1); if (d.lit) d.lit.rotation.y += dt * 2; } }
    next() { return this.drums.find(d => d.n === this.order[this.at]); }
    icons() { return '⭐'.repeat(this.at) + '⚪'.repeat(3 - this.at); }
  },
  // Floor 3: push two ice presents onto the stars. They never touch the wall, so they cannot get stuck.
  push: class extends Puzzle {
    setup() { this.spots = this.world.marksOf('T').map(m => ({ ...m, obj: this.put(spot(0xffe27a), m.x, m.z) })); this.blocks = this.world.marksOf('B').map((m, i) => ({ x: m.x, z: m.z, room: m.room, radius: 0.5, obj: this.put(thing('pushy'), m.x, m.z), goal: this.spots[i] })); }
    push(p, dx, dz) {                                  // called as an elf walks: anything in front gets pushed along
      for (const b of this.blocks) {
        const hits = (x, z) => Math.abs(x - b.x) < 0.5 + p.radius && Math.abs(z - b.z) < 0.5 + p.radius; if (!hits(p.x + dx, p.z + dz)) continue;
        const flat = Math.abs(p.x - b.x) > Math.abs(p.z - b.z); if (b.done || p.dash > 0) { this.shove(p, b, flat); continue; }
        const r = b.room, d = (flat ? dx : dz) * 0.55, to = { x: b.x + (flat ? d : 0), z: b.z + (flat ? 0 : d) }, other = this.blocks.some(q => q !== b && Math.abs(q.x - to.x) < 1.02 && Math.abs(q.z - to.z) < 1.02);
        const toward = flat ? Math.sign(d) === Math.sign(b.x - p.x) : Math.sign(d) === Math.sign(b.z - p.z);
        if (d && toward && !other && to.x > r.x0 + 1.4 && to.x < r.x1 - 1.4 && to.z > r.z0 + 1.4 && to.z < r.z1 - 1.4) { b.x = to.x; b.z = to.z; if (Math.random() < 0.1) this.game.fx.burst(b.x, 0.1, b.z, { n: 3, speed: 2, up: 1 }); }
        this.shove(p, b, flat);
        const t = this.spots.find(s => !s.used && Math.hypot(s.x - b.x, s.z - b.z) < 0.42); if (t) { t.used = b.done = true; b.x = t.x; b.z = t.z; sfx('good'); this.game.fx.burst(b.x, 1, b.z, { n: 24, colors: [0xffc93c, 0xffffff], up: 5 }); b.star = this.put(thing('bigstar'), b.x, b.z, 1.5); if (this.blocks.every(q => q.done)) this.solve(); }
      }
    }
    shove(p, b, flat) { const e = 0.5 + p.radius; if (flat) { const x = b.x + Math.sign(p.x - b.x) * (e + 0.001); if (!this.world.blocked(x, p.z, p.radius)) p.x = x; p.vx = 0; } else { const z = b.z + Math.sign(p.z - b.z) * (e + 0.001); if (!this.world.blocked(p.x, z, p.radius)) p.z = z; p.vz = 0; } }
    update(dt) { for (const b of this.blocks) { b.obj.position.set(b.x, 0, b.z); if (b.star) b.star.rotation.y += dt * 2; for (const e of this.game.enemies) { const d = Math.hypot(e.x - b.x, e.z - b.z) || 0.01; if (d < e.radius + 0.55) { e.x += (e.x - b.x) / d * 0.06; e.z += (e.z - b.z) / d * 0.06; } } } }
    next() { const b = this.blocks.find(q => !q.done); return b && { x: b.x, z: b.z, room: b.room, block: b, spot: this.spots.filter(s => !s.used).sort((s, t) => Math.hypot(s.x - b.x, s.z - b.z) - Math.hypot(t.x - b.x, t.z - b.z))[0] }; }
    icons() { return this.blocks.map(b => b.done ? '⭐' : '🧊').join(''); }
  },
  // Floor 4: carry fire from the campfire to the four candles.
  candles: class extends Puzzle {
    setup() {
      const f = this.world.mark('P'); this.fire = f; this.put(fire(), f.x, f.z); this.world.bumpers.push({ x: f.x, z: f.z, r: 0.6 }); this.flames = [this.put(thing('flame'), f.x, f.z, 0.1)]; this.flames[0].scale.setScalar(1.8); this.carried = [0, 1].map(() => { const o = this.put(thing('flame'), 0, 0, 2); o.visible = false; return o; });
      this.game.addThing({ x: f.x, z: f.z, range: 1.7, label: p => this.solved || p.flame ? '' : 'Take fire', use: p => { p.flame = true; sfx('magic'); this.game.hud.toast(p.i, 'You have fire! Light a candle.'); } });
      this.candles = ['1', '2', '3', '4'].map(n => { const m = this.world.mark(n), c = { ...m, lit: false }; this.put(candle(), m.x, m.z); this.world.bumpers.push({ x: m.x, z: m.z, r: 0.4 }); this.game.addThing({ x: m.x, z: m.z, range: 1.6, label: () => c.lit ? '' : 'Light', use: p => { if (!p.flame) { sfx('no'); this.game.hud.toast(p.i, 'You need fire from the campfire first.'); return; } c.lit = true; this.flames.push(this.put(thing('flame'), m.x, m.z, 1)); sfx('good'); this.game.fx.burst(m.x, 1.2, m.z, { n: 16, colors: [0xffa02c, 0xfff1a8] }); if (this.candles.every(q => q.lit)) { this.game.players.forEach(q => { q.flame = false; }); this.solve(); } } }); return c; });
    }
    update() { this.flames.forEach((f, i) => { const s = (i ? 1.1 : 1.8) + Math.sin(this.world.time * 11 + i * 2) * 0.13; f.scale.set(s, s * 1.1, s); }); this.carried.forEach((o, i) => { const p = this.game.players[i]; o.visible = !!p?.flame; if (p?.first) o.position.set(...carried(p)); else if (p) o.position.set(p.x, 1.75, p.z); }); }
    next(p) { return p.flame ? this.candles.filter(c => !c.lit).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0] : this.fire; }
    icons() { return this.candles.map(c => c.lit ? '🔥' : '🕯️').join(''); }
  },
  // Floor 5: three stars are asleep in different rooms. Touch them to wake them.
  stars: class extends Puzzle {
    setup() { const look = this.cfg.look || ['dullstar', 'bigstar']; this.stars = this.world.marksOf('*').map(m => { const s = { ...m, lit: false, obj: this.put(thing(look[0]), m.x, m.z, 0.7) }; this.world.bumpers.push({ x: m.x, z: m.z, r: 0.35 }); this.game.addThing({ x: m.x, z: m.z, range: 1.6, label: () => s.lit ? '' : this.cfg.label || 'Wake up!', use: () => { s.lit = true; s.obj.visible = false; s.obj = this.put(thing(look[1]), m.x, m.z, 0.7); if (look[2]) this.game.fx.text(m.x, 2.4, m.z, look[2], 'xp'); sfx('solve'); this.game.fx.explosion(m.x, m.z, 1.2, [0xffe27a, 0xffffff, 0xffc93c]); const left = this.stars.filter(q => !q.lit).length; if (left) this.game.hud.toastAll(this.cfg.look ? `${left} more to find.` : `A star woke up! ${left} more to find.`); else this.solve(); } }); return s; }); }
    update(dt) { for (const s of this.stars) { s.obj.rotation.y += dt * (s.lit ? 2.5 : 0.5); s.obj.position.y = (s.lit ? 1.5 : 0.7) + Math.sin(this.world.time * 2 + s.x) * 0.1; } }
    next(p) { return this.stars.filter(s => !s.lit).sort((a, b) => (b.room === p.room) - (a.room === p.room))[0]; }
    icons() { return this.stars.map(s => (this.cfg.icons || ['⭐', '💤'])[s.lit ? 0 : 1]).join(''); }
  },
};
