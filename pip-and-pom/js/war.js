// ---------------------------------------------------------------------------
// war.js: the rules of Santa's battle (santawar.js shows it). Two sides with the same things: a castle, helpers who fetch
// candy and wood, houses, three kinds of barracks, a toy factory and towers. Whoever loses their castle has lost.
// Nothing in here draws anything, so the tests can play a whole battle in a moment.
//   GUARD beats REINDEER, REINDEER beats THROWER, THROWER beats GUARD. ROBOTS are slow, but break buildings.
// ---------------------------------------------------------------------------
import { makeLand } from './warland.js';

export const UNITS = {
  helper: { icon: '🧝', name: 'Helper', candy: 25, wood: 0, time: 6, hp: 30, speed: 2, damage: 2, wait: 1, near: 0.9, room: 1 },
  guard: { icon: '💂', name: 'Guard', text: 'Strong shield. Beats reindeer', candy: 30, wood: 10, time: 6, hp: 90, speed: 1.9, damage: 10, wait: 1, near: 0.95, room: 1, beats: 'deer', from: 'barracks' },
  thrower: { icon: '❄️', name: 'Snow Thrower', text: 'Throws from far away. Beats guards', candy: 35, wood: 20, time: 7, hp: 50, speed: 1.9, damage: 9, wait: 1.2, near: 4.6, room: 1, beats: 'guard', from: 'range', shot: 'snowball' },
  deer: { icon: '🦌', name: 'Reindeer', text: 'Very fast. Beats throwers', candy: 55, wood: 10, time: 9, hp: 120, speed: 3.3, damage: 14, wait: 1.1, near: 1.05, room: 2, beats: 'thrower', from: 'stable' },
  robot: { icon: '🤖', name: 'Toy Robot', text: 'Slow. Smashes buildings', candy: 80, wood: 60, time: 14, hp: 260, speed: 1.2, damage: 20, wait: 1.6, near: 1.1, room: 3, smash: 4, from: 'factory' },
  tank: { icon: '🚜', name: 'Snow Tank', text: 'Huge snowballs, far away. Hits many at once', candy: 110, wood: 100, time: 18, hp: 340, speed: 1.15, damage: 30, wait: 2.6, near: 6, room: 4, smash: 1.6, from: 'factory', shot: 'big', splash: 1.7 },
  sleigh: { icon: '🛷', name: 'Flying Sleigh', text: 'Flies over woods and rivers. Beats tanks', candy: 100, wood: 70, time: 15, hp: 150, speed: 3, damage: 17, wait: 1.3, near: 1.9, room: 3, beats: 'tank', from: 'port', shot: 'gift', flies: true, smash: 1 },
  hero: { icon: '🎅', name: 'Santa', hp: 420, speed: 2.4, damage: 24, wait: 0.9, near: 1.3, room: 0, back: 12 },
};
export const ARMY = ['guard', 'thrower', 'deer', 'robot', 'tank', 'sleigh'];
// spot: where it may stand: 'candy' at the crystals, 'wood' at the trees, or any other ring
export const BUILDINGS = {
  castle: { icon: '🏰', name: 'Castle', hp: 2600, size: 1.7, room: 8, shoots: { damage: 14, wait: 0.9, near: 7 } },
  mine: { icon: '⛏️', name: 'Candy Mine', text: '3 helpers dig candy', candy: 0, wood: 40, time: 6, hp: 350, size: 0.9, spot: 'candy', works: 'candy' },
  hut: { icon: '🪓', name: 'Wood Hut', text: '3 helpers chop wood', candy: 40, wood: 0, time: 6, hp: 350, size: 0.9, spot: 'wood', works: 'wood' },
  house: { icon: '🏠', name: 'Cosy House', text: 'Room for 8 more', candy: 30, wood: 50, time: 7, hp: 300, size: 0.9, room: 8 },
  barracks: { icon: '💂', name: 'Barracks', text: 'Trains guards', candy: 30, wood: 50, time: 9, hp: 500, size: 0.95, makes: 'guard' },
  range: { icon: '❄️', name: 'Snow School', text: 'Trains snow throwers', candy: 40, wood: 70, time: 10, hp: 450, size: 0.95, makes: 'thrower' },
  stable: { icon: '🦌', name: 'Stable', text: 'Trains reindeer', candy: 80, wood: 80, time: 12, hp: 500, size: 0.95, makes: 'deer', after: ['barracks', 'range'] },
  factory: { icon: '🤖', name: 'Toy Factory', text: 'Builds robots, and with a ⭐ tanks', also: { type: 'tank', lv: 2 }, candy: 120, wood: 130, time: 16, hp: 600, size: 1, makes: 'robot', after: ['stable'] },
  port: { icon: '🛷', name: 'Sleigh Port', text: 'Builds flying sleighs', candy: 140, wood: 150, time: 18, hp: 550, size: 1, makes: 'sleigh', after: ['factory'] },
  cannon: { icon: '🍭', name: 'Candy Cannon', text: 'Big bangs, far away. Not at sleighs', guard: true, candy: 90, wood: 100, time: 12, hp: 700, size: 0.8, after: ['stable'], shoots: { damage: 30, wait: 2.6, near: 7.5, splash: 1.7, ground: true } },
  tower: { icon: '🗼', name: 'Snow Tower', text: 'Throws at whoever comes near, also at sleighs', guard: true, candy: 30, wood: 90, time: 9, hp: 550, size: 0.8, shoots: { damage: 15, wait: 1, near: 5.6 } },
};
export const MOST = 48, LEVELS = 3, WORKERS = 3, RICH = 3, GIFT = 40, LOAD = 10, ORDERS = ['home', 'follow', 'attack'];
// A better building costs as much again, and a bit more. Mines fetch more, barracks train quicker and stronger
export const better = (type, lv) => { const o = BUILDINGS[type]; return { candy: Math.round(((o.candy || 0) + 30) * (0.8 + lv * 0.5)), wood: Math.round(((o.wood || 0) + 30) * (0.8 + lv * 0.5)) }; };

// May this stand on that ring? On a guard post ('post') only towers
export const fits = (type, pad) => { const o = BUILDINGS[type]; return pad.spot === 'post' ? !!o.guard : (o.spot || 'any') === pad.spot; };
export const many = t => (t === 'deer' ? 'Reindeer' : UNITS[t].name + 's');
// What a building can train now. With a ⭐ some can do more
export const makers = b => { const o = BUILDINGS[b.type]; return b.type === 'castle' ? ['helper'] : [o.makes, o.also && b.lv >= o.also.lv && o.also.type].filter(Boolean); };
// Who can be hit? A sleigh is up in the air: only snowballs, sleighs and Santa get there
export const reaches = (u, e) => { if (!UNITS[e.type]?.flies) return true; const o = u.size ? BUILDINGS[u.type].shoots : UNITS[u.type]; return u.size ? !o?.ground : u.type === 'thrower' || u.type === 'hero' || !!o.flies; };
// The land is in warland.js. It is new every time
export const MAPS = [
  { name: 'The Snowy Hills', say: 'His castle is out there somewhere. Find it!' },
  { name: 'The Frozen River', say: 'There are only three bridges. Somebody should stand there...' },
  { name: 'The Tin-Foil North Pole', say: 'This is his real castle. He has had a lot of time to get ready.' },
];
const FAR = 1e9;      // you cannot get there
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class War {
  // level: which map. ease: how good the other side is at this, 1 is the same as you
  constructor(level, { ease = 1, rand = Math.random, minds = [null, true], careful = false } = {}) {
    const M = MAPS[level], land = makeLand(level, rand); Object.assign(this, { level, map: M, land, W: land.W, H: land.H, rand, t: 0, units: [], shots: [], news: [], won: null, fields: new Map(), id: 1, wild: land.wild.map(p => ({ ...p, side: null, wild: true, b: null })), gifts: land.gifts.map(g => ({ ...g })) });
    this.sides = [0, 1].map(i => ({ i, candy: 120 + level * 20, wood: 120 + level * 20, order: 'home', rally: null, lost: 0, beaten: 0, rate: i && minds[1] ? ease : 1, pads: [], hero: null, auto: true })); for (const p of land.pads) { const q = { ...p, b: null }; this.sides[p.side].pads.push(q); if (p.spot === 'castle') this.put(q, 'castle', true); }
    for (const s of this.sides) { const c = this.castle(s.i), k = s.i ? -1 : 1; for (const spot of ['candy', 'wood']) { const q = s.pads.filter(p => p.spot === spot).sort((a, b) => dist(a, c) - dist(b, c))[0]; this.put(q, spot === 'candy' ? 'mine' : 'hut', true); } for (let i = 0; i < 4; i++) this.spawn(s.i, 'helper', c.x + k * 2, c.z - 1.5 + i); s.hero = this.spawn(s.i, 'hero', c.x + k * 2.6, c.z); }
    this.minds = this.sides.map((s, i) => (minds[i] ? new Mind(this, i, ease, careful) : null));
  }
  tell(kind, o = {}) { this.news.push({ kind, ...o }); }
  castle(i) { return this.sides[i].pads.find(p => p.spot === 'castle').b; }
  buildings(i) { return this.sides[i].pads.map(p => p.b).filter(Boolean); }
  has(i, type) { return this.buildings(i).filter(b => b.type === type && b.done); }
  mine(i, type) { return this.units.filter(u => u.side === i && (type ? u.type === type : ARMY.includes(u.type))); }
  room(i) { return Math.min(MOST, this.buildings(i).reduce((n, b) => n + (b.done ? (BUILDINGS[b.type].room || 0) * (b.type === 'castle' ? 1 + (b.lv - 1) * 0.5 : b.lv) : 0), 0)); }
  used(i) { return this.units.reduce((n, u) => n + (u.side === i ? UNITS[u.type].room : 0), 0) + this.buildings(i).reduce((n, b) => n + b.queue.reduce((m, t) => m + UNITS[t].room, 0), 0); }
  can(i, c) { const s = this.sides[i]; return s.candy >= (c.candy || 0) && s.wood >= (c.wood || 0); }
  pay(i, c) { if (!this.can(i, c)) return false; this.sides[i].candy -= c.candy || 0; this.sides[i].wood -= c.wood || 0; return true; }
  // What may stand here, and why not: '' is yes
  whyNot(i, type, pad) { const o = BUILDINGS[type]; if (pad.b) return 'taken'; if (!fits(type, pad)) return 'spot'; if (o.after && !o.after.some(t => this.has(i, t).length)) return 'after'; return this.can(i, o) ? '' : 'cost'; }
  put(pad, type, ready) { const o = BUILDINGS[type], b = { id: this.id++, type, side: pad.side, pad, x: pad.x, z: pad.z, size: o.size, lv: 1, maxHp: o.hp, hp: ready ? o.hp : o.hp * 0.25, left: ready ? 0 : o.time, done: !!ready, queue: [], work: 0, wait: 0, repeat: false }; pad.b = b; this.fields.clear(); this.hard = null; return b; }
  build(i, type, pad) { if (this.whyNot(i, type, pad)) return null; this.pay(i, BUILDINGS[type]); if (pad.side === null) { pad.side = i; this.wild = this.wild.filter(q => q !== pad); this.sides[i].pads.push(pad); } const b = this.put(pad, type);      // a wild ring belongs to whoever builds there first
    this.tell('build', { b }); return b; }
  improve(b) { if (!b.done || b.lv >= LEVELS || !this.pay(b.side, better(b.type, b.lv))) return false; b.lv++; const more = BUILDINGS[b.type].hp * 0.4; b.maxHp += more; b.hp += more; this.tell('better', { b }); return true; }
  // '' is yes
  noTrain(b, type = BUILDINGS[b.type].makes) { const o = UNITS[type]; if (!b.done) return 'building'; if (!makers(b).includes(type)) return 'star'; if (b.queue.length >= 5) return 'full'; if (this.used(b.side) + o.room > this.room(b.side)) return 'room'; return this.can(b.side, o) ? '' : 'cost'; }
  train(b, type = BUILDINGS[b.type].makes) { if (this.noTrain(b, type)) return false; this.pay(b.side, UNITS[type]); b.queue.push(type); return true; }
  spawn(side, type, x, z, lv = 1) { const o = UNITS[type], k = 1 + (lv - 1) * 0.2, u = { id: this.id++, side, type, x, z, lv, hp: o.hp * k, maxHp: o.hp * k, damage: o.damage * k, wait: 0, angle: side ? -Math.PI / 2 : Math.PI / 2, act: 0, moving: false, foe: null, job: null, load: null, down: 0, radius: type === 'tank' ? 0.7 : type === 'sleigh' ? 0.6 : type === 'robot' ? 0.5 : type === 'hero' || type === 'deer' ? 0.45 : 0.3, look: this.rand() }; this.units.push(u); return u; }
  order(i, what, rally = null) { const s = this.sides[i]; s.order = what; s.rally = rally; this.tell('order', { side: i, what }); }

  // ------------------------------------------------------------ the way ---
  blocked(x, z) { const r = Math.round(z), c = Math.round(x); return r < 0 || c < 0 || r >= this.H || c >= this.W || this.land.kind[r * this.W + c] > 0; }
  // How far is every square from here? Buildings are in the way, except the one you want to go to
  field(x, z) {
    const { W, H } = this, X = Math.round(x), Z = Math.round(z), key = Z * W + X; let F = this.fields.get(key); if (F) return F; if (this.fields.size > 160) this.fields.clear(); F = new Int32Array(W * H).fill(FAR); const solid = this.solid(), B = Array.from({ length: 15 }, () => []); F[key] = 0; B[0].push(key);
    for (let d = 0, left = 1; left > 0; d++) { const L = B[d % 15]; for (let n = 0; n < L.length; n++) { const k = L[n]; left--; if (F[k] !== d) continue; const c = k % W, r = (k - c) / W; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const cc = c + a, rr = r + b; if (rr < 0 || cc < 0 || rr >= H || cc >= W) continue; const q = rr * W + cc, e = d + (a && b ? 14 : 10); if (F[q] <= e || (solid[q] && Math.max(Math.abs(cc - X), Math.abs(rr - Z)) > 1)) continue; if (a && b && (solid[r * W + cc] || solid[rr * W + c])) continue; F[q] = e; B[e % 15].push(q); left++; } } L.length = 0; }
    this.fields.set(key, F); return F;
  }
  solid() { if (this.hard) return this.hard; const S = new Uint8Array(this.W * this.H); this.land.kind.forEach((w, i) => { if (w) S[i] = 1; }); for (const s of this.sides) for (const p of s.pads) if (p.b) { S[p.z * this.W + p.x] = 1; if (p.b.type === 'castle') for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) S[(p.z + b) * this.W + p.x + a] = 1; } return (this.hard = S); }
  // Nothing in the way, in a straight line?
  clear(a, b) { const S = this.solid(), n = Math.ceil(dist(a, b) * 2); for (let i = 1; i < n; i++) { const x = Math.round(a.x + (b.x - a.x) * i / n), z = Math.round(a.z + (b.z - a.z) * i / n); if (S[z * this.W + x]) return false; } return true; }
  walk(u, to, dt, speed = UNITS[u.type].speed) {
    if (UNITS[u.type].flies) { const d = dist(u, to), v = Math.min(speed * dt, d), a = Math.atan2(to.x - u.x, to.z - u.z); if (d < 0.05) return; u.angle = a; u.moving = true; u.x += Math.sin(a) * v; u.z += Math.cos(a) * v; return; }          // straight over everything
    const d = dist(u, to); if (d < 0.05) return; let tx = to.x, tz = to.z; if (d > 1.6 && (d > 6 || !this.clear(u, to))) { const F = this.field(to.x, to.z), c = Math.round(u.x), r = Math.round(u.z); let best = F[r * this.W + c] ?? FAR; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (r + b) * this.W + c + a; if (!(F[k] < best) || (a && b && (F[r * this.W + c + a] >= FAR || F[(r + b) * this.W + c] >= FAR))) continue; best = F[k]; tx = c + a; tz = r + b; } }
    const a = Math.atan2(tx - u.x, tz - u.z), v = Math.min(speed * dt, d), nx = u.x + Math.sin(a) * v, nz = u.z + Math.cos(a) * v; u.angle = a; u.moving = true; if (!this.blocked(nx, u.z)) u.x = nx; if (!this.blocked(u.x, nz)) u.z = nz;
  }

  // ---------------------------------------------------------------- time ---
  step(dt) {
    if (this.won !== null) return; this.t += dt; for (const m of this.minds) m?.step(dt); for (const s of this.sides) for (const p of s.pads) if (p.b) this.run(p.b, dt); for (const u of this.units) this.live(u, dt); this.apart(); for (const g of this.gifts) { const u = this.units.find(u => u.hp > 0 && u.type !== 'helper' && dist(u, g) < 1.3); if (u) { g.gone = true; const q = this.sides[u.side]; q.candy += GIFT; q.wood += GIFT; this.tell('gift', { u, g }); } } if (this.gifts.some(g => g.gone)) this.gifts = this.gifts.filter(g => !g.gone);
    for (const q of this.shots) { q.t += dt; if (q.t >= q.time && !q.gone) { q.gone = true; if (q.to.hp > 0) this.hit(q.to, q.damage, q.from); if (q.splash) { this.tell('bang', { q }); for (const e of this.units) if (e !== q.to && e.side !== q.from.side && e.hp > 0 && !UNITS[e.type].flies && dist(e, q.to) < q.splash) this.hit(e, q.damage * 0.55, q.from); } } } this.shots = this.shots.filter(q => !q.gone); this.units = this.units.filter(u => u.hp > 0 || u.type === 'hero');
  }
  run(b, dt) {
    const o = BUILDINGS[b.type]; if (!b.done) { const v = Math.min(dt, b.left); b.left -= v; b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.75 * v / o.time); if (b.left <= 0) { b.done = true; this.tell('done', { b }); } return; }
    if (b.repeat && !b.queue.length) this.train(b, UNITS[b.repeat] ? b.repeat : undefined); if (b.queue.length) { const t = b.queue[0]; b.work += dt * (1 + (b.lv - 1) * 0.35); if (b.work >= UNITS[t].time) { b.work = 0; b.queue.shift(); const k = b.side ? -1 : 1, u = this.spawn(b.side, t, b.x + k * (b.size + 0.5), b.z + 0.8, b.type === 'castle' ? 1 : b.lv); this.tell('trained', { u, b }); } }
    const w = o.shoots; if (w && (b.wait -= dt) <= 0) { const near = w.near + (b.lv - 1) * 0.5, e = this.closest(b, near); if (e) { b.wait = w.wait; this.shoot(b, e, w.damage * (1 + (b.lv - 1) * 0.4), w.splash); } }
  }
  closest(u, near, L = this.units) { let best = null, far = near; for (const e of L) if (e.side !== u.side && e.hp > 0 && reaches(u, e)) { const d = dist(u, e) - (e.size || 0) * 0.6; if (d < far) { far = d; best = e; } } return best; }
  shoot(from, to, damage, splash = 0) { this.shots.push({ from, to, damage, splash, t: 0, time: 0.15 + dist(from, to) / (splash ? 8 : 11), x: from.x, z: from.z }); }
  hit(e, n, from) {
    if (e.hp <= 0) return; const house = !!e.size; e.hp -= n; e.hurt = this.t; this.tell('hit', { e, n, from }); if (from && !house && ARMY.includes(e.type) && !e.foe && from.hp > 0 && !from.size && reaches(e, from)) e.foe = from;
    if (e.hp > 0) return; const s = this.sides[e.side]; if (house) { this.tell('fell', { b: e }); const q = e.pad; q.b = null; if (q.wild) { q.side = null; s.pads = s.pads.filter(p => p !== q); this.wild.push(q); } this.fields.clear(); this.hard = null; this.sides[1 - e.side].beaten += 5; if (e.type === 'castle') { this.won = 1 - e.side; this.tell('over', { side: this.won }); } for (const u of this.units) if (u.job === e) u.job = null; } else { this.tell('beaten', { u: e }); s.lost++; this.sides[1 - e.side].beaten++; if (e.type === 'hero') { e.hp = 0; e.down = UNITS.hero.back; } }
  }
  // 1.7 times as much against whoever you beat, and robots smash buildings
  power(u, e) { const o = UNITS[u.type]; return u.damage * (e.size ? o.smash || { thrower: 0.3, hero: 0.8 }[u.type] || 0.45 : o.beats === e.type ? 1.7 : 1); }
  strike(u, e, dt) { const o = UNITS[u.type]; u.angle = Math.atan2(e.x - u.x, e.z - u.z); if (u.wait > 0) return; u.wait = o.wait; u.act = 0.3; if (o.shot) this.shoot(u, e, this.power(u, e), o.splash); else this.hit(e, this.power(u, e), u); }
  live(u, dt) {
    if (u.hp <= 0) { if (u.type === 'hero' && (u.down -= dt) <= 0) { const c = this.castle(u.side); if (!c) return; u.hp = u.maxHp; u.x = c.x + (u.side ? -2.6 : 2.6); u.z = c.z; this.tell('back', { u }); } return; }
    u.moving = false; u.wait -= dt; u.act = Math.max(0, u.act - dt); const c = this.castle(u.side); if (c && dist(u, c) < 4) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.025 * dt); if (u.played) return; if (u.type === 'helper') { this.toil(u, dt); return; }
    const o = UNITS[u.type], s = this.sides[u.side], to = this.aim(u, s); if (u.foe && (u.foe.hp <= 0 || dist(u, u.foe) > 8)) u.foe = null; if ((u.peek = (u.peek || this.rand() * 0.3) - dt) <= 0) { u.peek = 0.3; const see = s.order === 'attack' ? 5.5 : 7, e = this.closest(u, see); if (e && (!u.foe || u.foe.size || dist(u, e) < dist(u, u.foe) - 0.6)) u.foe = e; if (!u.foe || u.foe.size) { const B = this.closest(u, s.order === 'attack' ? 5 : 2.2, this.buildings(1 - u.side)); if (B) u.foe = B; } if (u.type === 'robot') { const B = this.closest(u, 5, this.buildings(1 - u.side)); if (B) u.foe = B; } if (u.foe && s.order !== 'attack' && dist(u.foe, s.order === 'home' && !s.rally && c ? c : to) > (s.order === 'home' ? 15 : 8)) u.foe = null; }
    const e = u.foe; if (e) { const d = dist(u, e) - (e.size || 0) * 0.75; if (d <= o.near) this.strike(u, e, dt); else this.walk(u, e, dt); return; } if (dist(u, to) > (s.order === 'attack' ? 0.6 : 1 + (u.look * 2.2))) this.walk(u, to, dt, s.order === 'attack' ? Math.min(o.speed, o.flies ? 1.6 : 1.9) : o.speed);      // they go together, so the reindeer do not get there alone
  }
  aim(u, s) { const c = this.castle(u.side), k = u.side ? -1 : 1; if (s.order === 'attack') { const e = this.castle(1 - u.side); return e || u; } if (s.order === 'follow' && s.hero?.hp > 0 && u !== s.hero) return s.hero; const r = s.rally || { x: c.x + k * 7, z: c.z + 2 }; return r; }
  // A helper: walk to the mine or hut, work, carry a sack to the castle
  toil(u, dt) {
    const c = this.castle(u.side); if (!c) return; if (u.load) { if (dist(u, c) < 2.3) { const s = this.sides[u.side], n = u.load.n * s.rate; s[u.load.what] += n; this.tell('fetched', { u, what: u.load.what, n: Math.round(n) }); u.load = null; } else this.walk(u, c, dt); return; }
    const gone = !u.job || !u.job.pad.b || u.job.hp <= 0; if (gone) { const L = this.buildings(u.side).filter(b => b.done && BUILDINGS[b.type].works), n = b => this.units.filter(q => q.job === b).length, free = L.filter(b => n(b) < WORKERS).sort((a, b) => n(a) - n(b) || (this.sides[u.side][BUILDINGS[a.type].works] - this.sides[u.side][BUILDINGS[b.type].works])); u.job = free[0] || null; if (!u.job) { if (dist(u, c) > 3) this.walk(u, c, dt); return; } }
    if (dist(u, u.job) > 1.5) { this.walk(u, u.job, dt); u.dig = 0; return; } u.act = 0.2; u.angle = Math.atan2(u.job.x - u.x, u.job.z - u.z); u.dig = (u.dig || 0) + dt; if (u.dig >= 2.6) { u.dig = 0; u.load = { what: BUILDINGS[u.job.type].works, n: LOAD * (1 + (u.job.lv - 1) * 0.5) * (u.job.pad.wild ? RICH : 1) }; }
  }
  // Nobody stands on top of anybody, or inside a building
  apart() {
    const L = this.units, grid = new Map(); for (const u of L) { if (u.hp <= 0) continue; const k = Math.floor(u.x) + Math.floor(u.z) * 1000; (grid.get(k) || grid.set(k, []).get(k)).push(u); }
    for (const u of L) { if (u.hp <= 0) continue; const X = Math.floor(u.x), Z = Math.floor(u.z); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of grid.get(X + a + (Z + b) * 1000) || []) { if (q.id <= u.id || !!UNITS[u.type].flies !== !!UNITS[q.type].flies) continue; const dx = u.x - q.x, dz = u.z - q.z, d = Math.hypot(dx, dz) || 0.01, over = (u.radius + q.radius) * 0.95 - d; if (over <= 0) continue; const k = over * 0.25 / d, n = this.rand() * 0.01; if (!q.played) this.shove(q, -dx * k + n, -dz * k); if (!u.played) this.shove(u, dx * k, dz * k - n); } }
    for (const s of this.sides) for (const p of s.pads) if (p.b) for (const u of L) { if (u.hp <= 0 || u.played || UNITS[u.type].flies) continue; const dx = u.x - p.x, dz = u.z - p.z, d = Math.hypot(dx, dz) || 0.01, over = p.b.size * 0.75 + u.radius * 0.6 - d; if (over > 0) this.shove(u, dx / d * over, dz / d * over); }
  }
  shove(u, x, z) { if (UNITS[u.type].flies) { u.x += x; u.z += z; return; } if (!this.blocked(u.x + x, u.z)) u.x += x; if (!this.blocked(u.x, u.z + z)) u.z += z; }
}

// The fake Santa: what he builds, and when he comes. ease: 1 plays well, less is slower to think and sends fewer
export class Mind {
  constructor(war, i, ease = 1, careful = false) { Object.assign(this, { war, i, ease, careful, wait: 2, waves: 0, plan: [] }); const n = war.level; this.first = (100 + 50 * (1 - Math.min(1, ease)) * 2) - n * 8; this.next = this.first; this.send = 5; }
  step(dt) {
    if ((this.wait -= dt) > 0) return; const { war: w, i, ease } = this; this.wait = 0.8 + 2.2 * Math.max(0, 1.1 - ease); const s = w.sides[i], n = t => w.buildings(i).filter(b => b.type === t).length, H = w.mine(i, 'helper').length, jobs = w.buildings(i).filter(b => BUILDINGS[b.type].works).length * WORKERS, c = w.castle(i), A = w.mine(i), size = A.length; if (!c) return; if (w.t > (this.careful ? 1300 : 720) && !this.tired) { this.tired = true; s.rate *= 0.5; w.tell('tired', { side: i }); }
    const alarm = w.units.some(u => u.side !== i && u.type !== 'helper' && w.buildings(i).some(b => dist(b, u) < 8)); if (alarm) { if (s.order !== 'home') w.order(i, 'home'); const e = w.units.filter(u => u.side !== i && u.type !== 'helper').sort((a, b) => dist(a, c) - dist(b, c))[0]; s.rally = { x: e.x, z: e.z }; } else if (s.order === 'home') s.rally = null;
    const his = w.mine(1 - i).length; if (!alarm && w.t > this.next && size >= this.send && (!this.careful || w.used(i) > w.room(i) - 4 && w.room(i) >= MOST - 4 || size >= Math.max(9, his * 1.25))) { w.order(i, 'attack'); this.waves++; this.next = w.t + 70 + 40 * Math.max(0, 1 - ease); this.send = Math.min(22, this.send + 2 + Math.round(ease * 2)); } else if (s.order === 'attack' && size < 3) w.order(i, 'home');
    if (H < Math.min(jobs, 9 + w.level * 2) && c.queue.length < 1 && w.train(c, 'helper')) return; const tight = w.room(i) - w.used(i) < 4, put = t => { const P = [...s.pads, ...(BUILDINGS[t].works ? w.wild : [])].filter(p => !p.b && fits(t, p)).sort((a, b) => dist(a, c) - dist(b, c)), p = BUILDINGS[t].guard ? P.find(p => p.spot === 'post') || P.at(-1) : P[0]; return p && !w.whyNot(i, t, p) && w.build(i, t, p); };
    const k = 1.3 - 0.3 * Math.min(1, ease), want = [!n('barracks') && 'barracks', tight && n('house') < 3 && 'house', !n('range') && 'range', n('mine') < 2 && w.t > 50 && 'mine', n('hut') < 2 && w.t > 70 && 'hut', !n('stable') && w.t > 100 * k && 'stable', !n('tower') && w.t > 110 && 'tower', !n('factory') && w.t > 150 * k && 'factory', n('mine') < 3 && w.t > 200 && 'mine', !n('port') && w.t > 230 * k && 'port', !n('cannon') && w.t > 260 && 'cannon', n('tower') < 2 && w.t > 320 && 'tower'].filter(Boolean).filter(t => [...s.pads, ...(BUILDINGS[t].works ? w.wild : [])].some(p => !p.b && fits(t, p))); for (const t of want.slice(0, 2)) { const a = BUILDINGS[t].after; if (a && !a.some(k => w.has(i, k).length)) continue; put(t); break; }
    const save = want.length && !alarm && size > Math.min(14, 4 + w.t / 30) * Math.max(0.7, ease), B = w.buildings(i).filter(b => b.done && BUILDINGS[b.type].makes); if (!save) for (const b of B.sort((a, q) => UNITS[BUILDINGS[q.type].makes].room - UNITS[BUILDINGS[a.type].makes].room + (w.rand() - 0.5) * 4)) if (b.queue.length < 2) { const M = makers(b); if (UNITS[M[0]].room < 3 && size > 7 && s.candy < 170 && !alarm && B.some(q => UNITS[BUILDINGS[q.type].makes].room > 2)) continue; w.train(b, M[Math.floor(w.rand() * M.length)]); } const f = w.has(i, 'factory')[0]; if (f && f.lv < 2 && w.t > 270) w.improve(f); if (!want.length && s.candy > 220 && s.wood > 200) { const b = w.buildings(i).filter(q => q.done && q.lv < LEVELS).sort((a, q) => a.lv - q.lv)[0]; if (b) w.improve(b); }
  }
}
