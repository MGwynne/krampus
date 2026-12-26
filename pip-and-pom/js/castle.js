// ---------------------------------------------------------------------------
// castle.js: Krampus's Castle. An army of elves walks along the path to take the presents back. Put baddies next to the
// path to stop them. The baddies never move, but you do: you are Krampus (or Master Santa), and you can help a bit.
//   GUARDS: what you can buy, for sweets.   LEVELS: the path, and who comes.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { Extra, plainRoom, written, progress } from './extras.js';
import { newStats } from './player.js';
import { ROLES } from './baddies.js';
import { Enemy } from './enemies.js';
import { person, thing } from './models.js';
import { coil } from './glitch.js';
import { angleTo, dist, turnTo, pick } from '../../game/js/actor.js';
import { sfx } from './audio.js';

// near: how far it can reach.  damage, wait: how hard and how often.  Every step up makes all of it better.
const GUARDS = {
  crossCard: { icon: '✉️', name: 'Cross Card', text: 'Quick letters', cost: 20, near: 4, damage: 6, wait: 0.7, shot: 'envelope' },
  snowThrow: { icon: '⛄', name: 'Snowman', text: 'Freezes them', cost: 30, near: 3.8, damage: 5, wait: 1.5, shot: 'snowball', cold: 1.1 },
  santaThrow: { icon: '🎁', name: 'Present Santa', text: 'BOOM, for a crowd', cost: 40, near: 4.6, damage: 15, wait: 2.1, lob: 'present', wide: 1.4 },
  treeSpin: { icon: '🎄', name: 'Spinning Tree', text: 'Hits all who pass', cost: 35, near: 2.1, damage: 9, wait: 1.1 },
  thornhound: { icon: '🐺', name: 'Thornhound', text: 'One huge bite', cost: 55, near: 2.4, damage: 42, wait: 2.3, bite: true },
  snake: { icon: '🐍', name: 'Snake', text: 'Slithers up and down the path', cost: 45, near: 2.6, damage: 9, wait: 0.6, crawls: 2.4 },
};
const BIGGER = 3, grown = (n, l) => n * (1 + (l - 1) * 0.65), price = g => Math.round(GUARDS[g.type].cost * (0.7 + g.lv * 0.5));
const ARMY = { p: { type: 'elfPip', hp: 26, speed: 1.35, sweets: 5 }, q: { type: 'elfPom', hp: 18, speed: 2.1, sweets: 5 }, g: { type: 'elfGinger', hp: 70, speed: 1, sweets: 9, size: 1.05 }, m: { type: 'elfMaster', hp: 48, speed: 1.5, sweets: 8 }, X: { type: 'giantPip', hp: 420, speed: 0.75, sweets: 40, takes: 4, radius: 0.8 }, Y: { type: 'giantPom', hp: 420, speed: 0.95, sweets: 40, takes: 4, radius: 0.8 } };
// path: corners, in tiles from the top left of the room.  Each word in waves is one wave.
const LEVELS = [
  { name: 'The Toy Shop', theme: 'workshop', sweets: 70, path: [[0, 3], [6, 3], [6, 10], [13, 10], [13, 4], [20, 4]], waves: ['ppp', 'ppqpp', 'pqpqpqp', 'gppqpp', 'gpgqqpp'] },
  { name: 'The Drum Hall', theme: 'barracks', sweets: 80, path: [[0, 11], [4, 11], [4, 3], [10, 3], [10, 11], [16, 11], [16, 5], [20, 5]], waves: ['pppp', 'qqqqq', 'gpppg', 'mpmpmp', 'gqgqgq', 'Xppp'] },
  { name: 'The Ice Road', theme: 'snow', sweets: 90, path: [[0, 7], [5, 7], [5, 2], [15, 2], [15, 7], [9, 7], [9, 12], [20, 12]], waves: ['pppqq', 'qqqqqqq', 'ggpp', 'mmmqqq', 'ggmmpp', 'Yqqqq'] },
  { name: 'The Winding Wood', theme: 'forest', sweets: 95, path: [[0, 2], [17, 2], [17, 6], [3, 6], [3, 11], [20, 11]], waves: ['ppppqq', 'mmmpp', 'qqqqqqqqq', 'ggggg', 'mgmgmg', 'Xqqqq', 'XYpp'] },
  { name: "Krampus's Throne", theme: 'fortress', sweets: 110, path: [[0, 7], [3, 7], [3, 2], [9, 2], [9, 12], [15, 12], [15, 3], [20, 3]], waves: ['qqqqqq', 'gggmm', 'mmmmmmm', 'Xqqqqq', 'gggggggg', 'YmmmY', 'qqqqqqqqqqqq', 'XYXgg'] },
];
const PRESENTS = 10, REST = 14;

// One elf of the army. It is an ordinary enemy, but all it wants is to walk along the path.
class Raider extends Enemy {
  constructor(castle, kind) { const o = ARMY[kind], [a] = castle.path; super(castle.game, o.type, a.x, a.z + (Math.random() - 0.5) * 0.5, castle.room, { family: 'elf', brain: 'swing', damage: 0, windup: 1, rest: 1, xp: 0, ...o, size: o.size || (o.radius ? 1 : 0.85), hp: Math.round(o.hp * castle.tough) }); this.castle = castle; this.o = o; this.next = 1; this.gone = 0; this.angle = Math.PI / 2; this.tall = o.radius ? 3 : 1.6; this.set('walk'); }
  think(dt) {
    const to = this.castle.path[this.next]; if (!to) { this.castle.stolen(this); return; } const d = dist(this, to), v = this.cfg.speed * dt; this.gone += v; if (d < 1) this.close = (this.close || 0) + dt; if (d < 0.35 || this.close > 0.8) { this.next++; this.close = 0; return; }           // near enough. Two big elves can keep each other away from a corner
    this.moving = true; this.angle = turnTo(this.angle, angleTo(this, to), dt * 8); this.x += (to.x - this.x) / d * v; this.z += (to.z - this.z) / d * v;
  }
  slide(dt) { this.pushX *= 0.4; this.pushZ *= 0.4; super.slide(dt); }
  defeat() { if (this.state === 'dying') return; this.castle.sweets += this.o.sweets; this.game.fx.text(this.x, 1.3, this.z, `+${this.o.sweets} 🍬`, 'xp'); super.defeat(); }
}
class Guard {
  constructor(castle, pad, type) { Object.assign(this, { castle, pad, type, x: pad.x, z: pad.z, lv: 1, wait: 0.4, angle: 0, t: 0, act: 0, radius: 0.4, paid: GUARDS[type].cost }); const { root, p } = person(type); this.root = root; this.p = p; castle.game.scene.add(root); castle.game.extras.push(root); }
  get o() { return GUARDS[this.type]; }
  leave() { this.castle.game.scene.remove(this.root); }
  update(dt) {
    const { castle, o, lv } = this, { game } = castle, near = o.near + (lv - 1) * 0.5, power = grown(o.damage, lv); this.t += dt; this.wait -= dt; this.act = Math.max(0, this.act - dt);
    const L = game.enemies.filter(e => e.state !== 'dying' && dist(e, this) < near + e.radius).sort((a, b) => b.gone - a.gone), e = L[0]; if (e) this.angle = turnTo(this.angle, angleTo(this, e), dt * 10);
    if (e && this.wait <= 0) {
      this.wait = o.wait / (1 + (lv - 1) * 0.15); this.act = 0.3; const from = { x: this.x, z: this.z, radius: 0.2 };
      if (o.shot) game.items.shoot({ from, angle: angleTo(this, e), speed: 10, model: o.shot, damage: power, friendly: true, seek: e, size: 0.9 + lv * 0.15, hit: q => { if (o.cold && q.state !== 'dying') q.freeze(o.cold * (q.o?.takes ? 0.3 : 1) * (1 + lv * 0.15)); } });
      else if (o.lob) game.items.lob({ from, to: { x: e.x + Math.sin(e.angle) * e.cfg.speed * 0.5, z: e.z + Math.cos(e.angle) * e.cfg.speed * 0.5 }, model: o.lob, r: o.wide + lv * 0.15, damage: power, friendly: true, time: 0.55 });
      else if (o.bite) { sfx('bark'); game.fx.ring(e.x, e.z, 0.9, 0xb3202f, 0.25); e.hurt(power, 'item', this.x, this.z, 1); } else { sfx('spin'); game.fx.ring(this.x, this.z, near, 0x4be07a, 0.3); for (const q of L) q.hurt(power, 'item', this.x, this.z, 1); }
    }
    const { root, p } = this, s = Math.sin(this.t * 3); root.position.set(this.x, 0.12 + Math.max(0, this.act) * 0.6, this.z); root.rotation.set(-0.22, this.angle + (this.type === 'treeSpin' ? this.act * 20 : 0), 0); root.scale.setScalar(0.85 + lv * 0.17); p.body.rotation.x = this.act; p.body.rotation.z = s * 0.04; if (p.armR) p.armR.rotation.x = -this.act * 8;
  }
}
// The snake does not stay on its ring. It goes back and forth along the nearest bit of the path, and bites every elf it touches.
class Slither extends Guard {
  constructor(...a) { super(...a); this.go = 1; this.trail = []; this.parts = []; this.bitten = new Map(); this.nest = this.coil(); this.nest.position.set(this.x, 0, this.z); this.nest.scale.setScalar(0.7); this.home = this.s = this.nearest(); }
  coil() { const o = coil(); this.castle.game.scene.add(o); this.castle.game.extras.push(o); return o; }
  // Steps along the path, from its beginning.
  at(s) { const P = this.castle.path; for (let i = 0; i < P.length - 1; i++) { const d = dist(P[i], P[i + 1]); if (s <= d || i === P.length - 2) { const k = Math.max(0, Math.min(1, s / d)); return { x: P[i].x + (P[i + 1].x - P[i].x) * k, z: P[i].z + (P[i + 1].z - P[i].z) * k }; } s -= d; } return P[0]; }
  get long() { return this.castle.path.reduce((t, a, i, P) => t + (i ? dist(a, P[i - 1]) : 0), 0); }
  nearest() { let best = 0, far = 99; for (let s = 0; s <= this.long; s += 0.2) { const d = dist(this.at(s), this.pad); if (d < far) { far = d; best = s; } } return best; }
  update(dt) {
    const { castle, o, lv } = this, { game } = castle, near = o.near + (lv - 1) * 0.8, lo = Math.max(0.5, this.home - near), hi = Math.min(this.long - 0.5, this.home + near), was = this.at(this.s); this.t += dt; this.act = Math.max(0, this.act - dt);
    this.s += this.go * o.crawls * dt; if (this.s > hi) { this.s = hi; this.go = -1; } if (this.s < lo) { this.s = lo; this.go = 1; } const now = this.at(this.s); if (dist(now, was) > 0.001) this.angle = turnTo(this.angle, angleTo(was, now), dt * 12);
    this.trail.unshift(now); this.trail.length = Math.min(this.trail.length, 240); while (this.parts.length < 2 + lv) this.parts.push(this.coil());
    let far = 0, i = 1; const body = [now]; for (const [k, m] of this.parts.entries()) { const want = (k + 1) * 0.55; while (i < this.trail.length && far < want) { far += dist(this.trail[i], this.trail[i - 1]); i++; } const q = this.trail[Math.min(i, this.trail.length) - 1]; body.push(q); m.position.set(q.x, 0, q.z); m.scale.setScalar((0.6 + lv * 0.1) * (1 - k * 0.07)); }
    for (const e of [...game.enemies]) if (e.state !== 'dying' && !(this.bitten.get(e) > this.t) && body.some(q => dist(q, e) < 0.6 + e.radius)) { this.bitten.set(e, this.t + o.wait); this.act = 0.25; e.hurt(grown(o.damage, lv), 'item', e.x, e.z, 0); } for (const e of this.bitten.keys()) if (e.state === 'dying') this.bitten.delete(e);
    this.root.position.set(now.x, this.act * 0.8, now.z); this.root.rotation.set(-0.15, this.angle + Math.sin(this.t * 9) * 0.12, 0); this.root.scale.setScalar(0.7 + lv * 0.12);
  }
  leave() { super.leave(); for (const o of [this.nest, ...this.parts]) this.castle.game.scene.remove(o); }
}
export class Castle extends Extra {
  above = true;
  level() { return { ...super.level(), extra: 0, speed: 1, storm: 0 }; }
  start(at = (progress.best.castle || 0) % LEVELS.length) {
    const { game: g } = this, L = this.L = LEVELS[at], map = plainRoom(21, 15, { layout: 'open', amount: 0 }, 4); this.at = at; for (const row of map) row.fill('.'); const on = (c, r, far) => L.path.some(([x, z], i) => { const [a, b] = L.path[i + 1] || [x, z]; return c >= Math.min(x, a) - far && c <= Math.max(x, a) + far && r >= Math.min(z, b) - far && r <= Math.max(z, b) + far; });
    const pads = []; for (let r = 1; r < 14; r++) for (let c = 1; c < 20; c++) if (!on(c, r, 1) && on(c, r, 2) && !pads.some(q => Math.hypot(q[0] - c, q[1] - r) < 3.1)) pads.push([c, r]); map[Math.min(13, L.path[0][1] + 2)][2] = '@'; for (let i = 0; i < 26; i++) { const c = Math.floor((i * 7.3) % 21), r = Math.floor((i * 4.7) % 15); if (!on(c, r, 2) && map[r][c] === '.' && !pads.some(q => Math.hypot(q[0] - c, q[1] - r) < 2)) map[r][c] = i % 3 ? 'O' : 'o'; }
    this.floor({ name: L.name, theme: L.theme, size: [21, 15], rooms: { boss: { at: [0, 0], map: written(map) } } }, g.stats.map((s, i) => ({ ...newStats(), name: i ? 'Santa' : 'Krampus', body: i ? 'masterSanta' : 'krampus', health: 100, maxHealth: 100, sword: 7, jingle: true })), { song: 'boss' });
    const R = this.room = g.world.rooms.boss; this.wide = { x: R.x, z: R.z + 0.6, w: 23.5, h: 15.5 }; g.looks.forEach(l => l.set(R.x, 0, R.z)); R.cleared = R.awake = true; this.tough = { easy: 0.75, normal: 1, hard: 1.3, extreme: 1.6 }[g.modeName] * (1 + at * 0.15) * (g.solo ? 1 : 1.15); this.path = L.path.map(([x, z]) => ({ x: R.x0 + x, z: R.z0 + z })); this.sweets = L.sweets; this.left = PRESENTS; this.wave = 0; this.rest = REST + 6; this.todo = []; this.gap = 0; this.guards = []; this.over = false;
    g.players.forEach((p, i) => { p.role = ROLES[i ? 'santa' : 'krampus']; p.radius = 0.4; }); g.hud.names(); this.draw(); this.pads = pads.map(([c, r]) => this.pad({ x: R.x0 + c, z: R.z0 + r }));
    g.hud.banner(`${at + 1}. ${L.name}`, 'Stop the elves!'); g.after(2.8, () => g.hud.toastAll(`The elves want the presents back! Walk to a gold ring and press ${g.input.name(0, 'use')} to put a baddie there.`, 7));
  }
  flat(geo, color, x, z, y, opacity = 1) { const { game: g } = this, m = new T.Mesh(geo, new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); g.scene.add(m); g.extras.push(m); return m; }
  draw() {
    const { game: g } = this; this.path.forEach((a, i) => { const b = this.path[i + 1]; if (!b) return; this.flat(new T.PlaneGeometry(Math.abs(b.x - a.x) + 1.5, Math.abs(b.z - a.z) + 1.5), 0xd9a866, (a.x + b.x) / 2, (a.z + b.z) / 2, 0.02); }); this.path.forEach((a, i) => { const b = this.path[i + 1]; if (!b) return; const n = Math.floor(dist(a, b)); for (let k = 0; k < n; k += 2) { const m = this.flat(new T.CircleGeometry(0.22, 3), 0xfff1c4, a.x + (b.x - a.x) * (k + 0.5) / n, a.z + (b.z - a.z) * (k + 0.5) / n, 0.03); m.rotation.z = angleTo(a, b) - Math.PI / 2; } });
    const end = this.path.at(-1); this.heap = Array.from({ length: PRESENTS }, (_, i) => { const o = thing(['box1', 'box2', 'box3'][i % 3]); o.scale.setScalar(0.6); o.position.set(end.x + (i % 2) * 0.6 - 0.5, i > 5 ? 0.45 : 0, end.z - 1.1 + (i % 6 >> 1) * 0.8 + (i > 5 ? 0.3 : 0)); g.scene.add(o); g.extras.push(o); return o; });
  }
  pad(q) {
    const { game: g } = this; q.ring = this.flat(new T.RingGeometry(0.5, 0.68, 28), 0xffc93c, q.x, q.z, 0.035, 0.9); q.range = 1.25; q.label = () => (g.state !== 'playing' ? '' : q.guard ? (q.guard.lv < BIGGER ? `${GUARDS[q.guard.type].name}: make it bigger` : `${GUARDS[q.guard.type].name}: the biggest!`) : 'Put a baddie here'); q.use = p => this.shop(p, q); return g.addThing(q);
  }
  shop(p, q) {
    const { game: g } = this, d = q.guard, no = { icon: '✖️', name: 'Not now', text: '' }, can = c => (c <= this.sweets ? `🍬 ${c}` : `🍬 ${c}: too much`);
    const cards = d ? [...(d.lv < BIGGER ? [{ icon: '💪', name: 'Bigger!', text: can(price(d)), cost: price(d), up: true }] : []), { icon: '🍬', name: 'Send it home', text: `You get ${Math.round(d.paid * 0.7)} back`, home: true }, no] : [...Object.entries(GUARDS).map(([id, o]) => ({ id, icon: o.icon, name: o.name, text: `${o.text}. ${can(o.cost)}`, cost: o.cost })), no];
    g.hud.choose(p.i, { title: d ? GUARDS[d.type].name : 'Who stands here?', sub: `You have 🍬 ${this.sweets}`, cards, onClose: () => g.input.of(p.i).pressed.clear(), onPick: c => {
      g.input.of(p.i).pressed.clear(); if (c.cost > this.sweets) { sfx('no'); g.hud.toast(p.i, 'Not enough sweets. Every elf you stop gives you more!', 3); return; }
      if (c.id && !q.guard) { this.sweets -= c.cost; q.guard = new (GUARDS[c.id].crawls ? Slither : Guard)(this, q, c.id); this.guards.push(q.guard); sfx('friend'); g.fx.explosion(q.x, q.z, 1, [0xffc93c, 0xffffff]); } if (c.up && q.guard?.lv < BIGGER) { this.sweets -= c.cost; q.guard.paid += c.cost; q.guard.lv++; sfx('level'); g.fx.ring(q.x, q.z, 1.5, 0xffc93c, 0.5); } if (c.home && q.guard) { this.sweets += Math.round(q.guard.paid * 0.7); q.guard.leave(); this.guards = this.guards.filter(k => k !== q.guard); q.guard = null; sfx('pop'); }
    } });
  }
  tick(dt) {
    const { game: g, L } = this; if (this.over) return; for (const d of this.guards) d.update(dt); for (const q of this.pads) q.ring.visible = !q.guard; for (const p of g.players) if (p.s.health < 100 && !p.down) p.s.health = Math.min(100, p.s.health + dt * 6);
    if (this.todo.length) { if ((this.gap -= dt) <= 0) { this.gap = 0.95; this.add(new Raider(this, this.todo.shift())); } return; } if (g.enemies.length) return;
    if (this.wave >= L.waves.length) { this.over = true; g.players.forEach(p => { p.cheer = 3; }); g.after(1.4, () => { if (g.extra === this) this.won(); }); return; }
    if (!this.told && this.wave) { this.told = true; this.sweets += 15; g.hud.toastAll(`They ran away! +15 🍬 Get ready for the next ones.`, 4); g.players.forEach(p => p.heal(100)); } if ((this.rest -= dt) <= 0) this.send();
  }
  send() { const { game: g, L } = this; this.told = false; this.todo = [...L.waves[this.wave++]]; this.rest = REST; this.gap = 0; sfx('intro'); g.hud.toastAll(`Here they come! ${this.wave === L.waves.length ? 'The last wave!' : `Wave ${this.wave} of ${L.waves.length}`}`, 3); }
  stolen(e) { const { game: g } = this, n = e.o.takes || 1; g.enemies = g.enemies.filter(q => q !== e); e.state = 'dying'; g.scene.remove(e.root); this.left = Math.max(0, this.left - n); this.heap.forEach((o, i) => { o.visible = i < this.left; }); sfx('squeal'); g.fx.bump(0.15); g.fx.burst(e.x, 1, e.z, { n: 20, colors: [0xff8a1f, 0xffffff], up: 5 }); g.fx.text(e.x, 1.8, e.z, 'Hee hee! Got one!', 'hurt'); if (this.left <= 0 && !this.over) { this.over = true; g.state = 'fallen'; g.after(1.6, () => { if (g.state === 'fallen' && g.extra === this) g.screen('fallen'); }); document.getElementById('fallen-text').textContent = this.fallen(); } }
  won() { const { game: g, at } = this; this.best(at + 1); const last = at === LEVELS.length - 1; this.finish(last ? 'The castle <span>is safe!</span>' : `${this.L.name} <span>is safe!</span>`, last ? 'The elves have gone home, and Krampus still has the presents. (He gives them all back on Christmas Eve. He is a big softy really.)' : 'Krampus does a little dance. But the elves are already on their way to the next door...', `🎁 ${this.left} of ${PRESENTS} presents left`, () => { if (last) return; const b = document.getElementById('btn-next'); b.hidden = false; b.textContent = `Level ${at + 2}: ${LEVELS[at + 1].name} ▶`; }); }
  next() { const n = this.at + 1; this.game.startExtra('castle', n, false); }
  goal() { const wait = !this.todo.length && !this.game.enemies.length && this.wave < this.L.waves.length ? `   ·   next in ${Math.ceil(this.rest)}` : ''; return `🍬 ${this.sweets}   ·   🎁 ${this.left}   ·   Wave ${this.wave} of ${this.L.waves.length}${wait}`; }
  fallen() { return `The elves took every present! (Wave ${this.wave} of ${this.L.waves.length})`; }
}
