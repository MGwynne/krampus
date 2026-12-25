// ---------------------------------------------------------------------------
// bosses.js: the five bosses. Each boss is a list of moves, played one after another.
// A move is a little recipe: show a warning, wait, hit, rest. "yield 1" means "wait 1 second".
// ---------------------------------------------------------------------------
import { BOSSES, SOLO } from './config.js';
import { Enemy } from './enemies.js';
import { thing } from './models.js';
import { dist, angleTo, turnTo, pick } from '../../game/js/actor.js';
import { sfx } from './audio.js';

const COLORS = { megaElf: [0x2fae55, 0xffc93c], smallSanta: [0xe2273b, 0xffffff], snowman: [0xffffff, 0x9fe0ff], reindeer: [0xa8693a, 0xffdf8a], masterSanta: [0xe2273b, 0xffc93c] };

export class Boss extends Enemy {
  constructor(game, type, x, z, room) {
    super(game, type, x, z, room, { ...BOSSES[type], hp: Math.round(BOSSES[type].hp * (game.solo ? SOLO.bossHealth : 1)), family: 'santa', rest: 1 });
    this.isBoss = true; this.colors = COLORS[type]; this.tall = 3; this.phase = 1; this.speed = 1; this.act2 = ''; this.name = this.cfg.name; this.wind = 0;
  }
  start() { this.set('fight'); this.script = this.play(); this.pause = 1.4; }
  think(dt) {
    if (this.state !== 'fight') return;
    if (this.phase < (this.cfg.phases || 1) && this.hp <= this.maxHp / 2) { this.nextPhase(); return; }
    this.every?.(dt); this.pause -= dt; let guard = 0;
    while (this.pause <= 0 && guard++ < 50) { const n = this.script.next(); if (n.done) { this.script = this.play(); this.pause = 0.3; } else this.pause = n.value; }
  }
  *play() { for (const m of MOVES[this.type][this.phase - 1]) { yield* this.chase(1.3 / this.speed, 2.4); if (!this.target) { yield 0.3; continue; } yield* m(this); this.act2 = 'rest'; yield 0.9 / this.speed; this.act2 = ''; } }
  // Walk towards the nearest elf for a while (or until close).
  *chase(seconds, near) {
    this.every = dt => { const who = this.target; if (who) { this.angle = turnTo(this.angle, angleTo(this, who), dt * 6); if (dist(this, who) > near) { this.moving = true; this.game.world.move(this, Math.sin(this.angle) * this.cfg.speed * this.speed * dt, Math.cos(this.angle) * this.cfg.speed * this.speed * dt); } } };
    yield seconds; this.every = null;
  }
  // Show a shape on the floor, wait until it is full, then hit whoever is still inside.
  *hit(shape, time, damage = this.cfg.damage, act = 'swing') {
    time /= this.speed; this.act2 = act; this.windTime = time; this.wind = 0; this.warnings = [].concat(shape).map(s => this.game.fx.warn(s, time)); for (const s of [].concat(shape)) this.game.dangers.push({ s, end: this.game.clock + time, by: this });
    this.every = dt => { this.wind = Math.min(1, this.wind + dt / time); }; yield time; this.every = null; this.wind = 0; this.act2 = act + '!'; this.warnings = [];
    for (const s of [].concat(shape)) this.game.strike(s, damage, this);
  }
  *face(seconds) { this.every = dt => { const w = this.target; if (w) this.angle = turnTo(this.angle, angleTo(this, w), dt * 9); }; yield seconds; this.every = null; }
  // Run along a line. The line is drawn first.
  *charge(length, width, speed, warn, damage, act = 'charge') {
    const len = Math.min(length, this.game.world.reach(this.x, this.z, this.angle, this.radius, length)), a = this.angle, shape = { x: this.x, z: this.z, angle: a, length: len + this.radius, width };
    this.act2 = act; this.windTime = warn / this.speed; this.wind = 0; this.warnings = [this.game.fx.warn(shape, this.windTime)]; this.game.dangers.push({ s: shape, end: this.game.clock + this.windTime + len / speed, by: this }); this.every = dt => { this.wind = Math.min(1, this.wind + dt / this.windTime); }; yield this.windTime; this.warnings = []; this.wind = 0;
    this.act2 = act + '!'; const hitBy = new Set(); let gone = 0; sfx('dash');
    this.every = dt => { const d = Math.min(speed * dt, len - gone); gone += d; this.leaping = true; this.x += Math.sin(a) * d; this.z += Math.cos(a) * d; this.stayHome(); this.trail?.(); this.game.fx.burst(this.x, 0.2, this.z, { n: 2, colors: [0xffffff, ...this.colors], speed: 2 }); for (const p of this.game.players) if (!hitBy.has(p) && Math.hypot(p.x - this.x, p.z - this.z) < width / 2 + 0.25) { hitBy.add(p); p.hurt(damage, this.x - Math.cos(a), this.z + Math.sin(a), { snow: this.cfg.snow }); } };
    yield len / speed; this.every = null; this.leaping = false; this.game.fx.bump(0.15, this);
  }
  *lobs(model, n, r, { size = 1, gap = 0.45, damage = this.cfg.damage, ice = 0, spread = 1.6 } = {}) {
    this.act2 = 'throw';
    for (let i = 0; i < n; i++) { const all = this.elves; if (!all.length) return; const who = all[i % all.length], miss = i < all.length ? 0 : spread; this.angle = angleTo(this, who); this.act2 = 'throw!'; const at = this.clamp(who.x + (Math.random() - 0.5) * 2 * miss, who.z + (Math.random() - 0.5) * 2 * miss); this.game.items.lob({ from: this, to: at, model, r, damage, size, ice, snow: this.cfg.snow, time: 1.25 / Math.sqrt(this.speed), y: 2 }); yield gap / this.speed; }
  }
  get elves() { return this.game.players.filter(p => !p.down && this.game.world.roomAt(p.x, p.z) === this.room).sort((a, b) => dist(this, a) - dist(this, b)); }
  clamp(x, z) { const r = this.room; return { x: Math.max(r.x0, Math.min(r.x1, x)), z: Math.max(r.z0, Math.min(r.z1, z)) }; }
  front(d, r) { return { x: this.x + Math.sin(this.angle) * d, z: this.z + Math.cos(this.angle) * d, r }; }
  cancel() { for (const w of this.warnings || []) w.remove(); this.warnings = []; this.every = null; this.wind = 0; this.leaping = false; this.trail = null; if (this.ride) { this.game.scene.remove(this.ride); this.ride = null; } super.cancel(); }
  freeze(s) { if (this.state !== 'fight' || this.act2 === 'magic') return; const again = this.cold <= 0; super.freeze(s); if (again) { this.script = this.play(); this.pause = 0.4; this.act2 = ''; } }

  nextPhase() {
    this.cancel(); this.phase++; this.hp = Math.min(this.hp, Math.round(this.maxHp / 2)); this.invincible = true; this.set('change'); this.act2 = 'magic'; sfx('magic'); sfx('intro'); this.game.hud.banner('Master Santa is glowing!', 'Now he uses magic!'); this.game.fx.bump(0.3, this); this.game.items.clear();
    this.aura = thing('bigstar'); this.game.scene.add(this.aura); this.game.after(2.2, () => { if (this.state !== 'change') return; this.invincible = false; this.speed = 1.2; this.set('fight'); this.script = this.play(); this.pause = 0.5; this.act2 = ''; });
  }
  // Every boss says goodbye in its own way. Then the chest appears.
  defeat() {
    this.cancel(); this.paint.freeze(false); this.set('dying'); this.y = 0; sfx('bossDown'); if (this.aura) this.game.scene.remove(this.aura);
    const { game, root } = this; game.bossDefeated(this); game.fx.play(root, 2.6, (k, dt) => GOODBYE[this.type](this, k, dt || 0.016), () => { game.fx.burst(this.x, 0.8, this.z, { n: 60, colors: [...this.colors, 0xffc93c, 0xffffff], speed: 7, up: 8, size: 0.14, life: 1.4 }); sfx('boom'); });
  }

  pose(dt) {
    const { p, root, act2: a, wind: w } = this; if (this.state === 'dying') return;
    root.position.set(this.x, this.y, this.z); root.rotation.x = LEAN2; root.rotation.y = turnTo(root.rotation.y, this.angle, dt * 10); this.walk += dt * (this.moving ? 8 : 2.2); const s = Math.sin(this.walk), go = this.moving ? 0.5 : 0, B = p.body;
    B.rotation.set(0, 0, go ? s * 0.07 : 0); B.position.y = go ? Math.abs(Math.cos(this.walk)) * 0.1 : 0; p.head.rotation.x = this.state === 'sleep' ? 0.2 : 0;
    if (p.legL) { p.legL.rotation.x = s * go; p.legR.rotation.x = -s * go; } if (p.legs) p.legs.forEach((l, i) => { l.rotation.x = s * go * (i % 3 ? -1 : 1); });
    if (p.armL) { p.armL.rotation.x = -s * go; p.armR.rotation.x = s * go - 0.2; }
    if (a === 'swing') { if (p.armR) p.armR.rotation.x = -2.8 * Math.min(1, w * 1.8); else p.head.rotation.x = 0.7 * w; B.rotation.x = -0.2 * w; }
    if (a === 'swing!') { if (p.armR) p.armR.rotation.x = -0.3; else p.head.rotation.x = -0.6; B.rotation.x = 0.35; }
    if (a === 'stomp') { B.position.y = Math.sin(Math.min(1, w) * Math.PI * 0.5) * 0.9; if (p.armL) p.armL.rotation.x = p.armR.rotation.x = -2.7; }
    if (a === 'stomp!') { B.position.y = 0; B.rotation.x = 0.15; if (p.armL) p.armL.rotation.x = p.armR.rotation.x = 0.4; }
    if (a === 'throw!' && p.armR) p.armR.rotation.x = -2.4 + s * 0.5; if (a === 'magic' && p.armL) { p.armL.rotation.x = p.armR.rotation.x = -2.8; B.position.y = 0.25 + s * 0.1; }
    if (a === 'spin!') B.rotation.y = this.walk * 9 % 6.28; if (a === 'spin') B.rotation.y = -w * 0.9;
    if (a === 'charge') { B.rotation.x = 0.22 * w; if (p.legs) p.legs[0].rotation.x = -0.6 - Math.sin(w * 30) * 0.5; } if (a === 'charge!') { B.rotation.x = 0.3; if (p.legs) p.legs.forEach((l, i) => { l.rotation.x = Math.sin(this.x * 3 + this.z * 3 + (i > 1 ? 3 : 0)) * 0.9; }); }
    if (a === 'roll!') { this.rollAngle = (this.rollAngle || 0) + dt * 11; B.rotation.x = this.rollAngle; B.position.y = 0.5; } if (a === 'roll') B.position.y = Math.abs(Math.sin(w * 14)) * 0.15;
    if (a === 'rest') { B.rotation.z = s * 0.05; p.head.rotation.x = 0.2; }
    if (p.cape) p.cape.rotation.x = go ? 0.3 + s * 0.08 : 0.05; if (this.aura) { this.aura.position.set(this.x, 3.6 + s * 0.15, this.z); this.aura.rotation.y += dt * 3; if (Math.random() < dt * 14) this.game.fx.burst(this.x, 1.5, this.z, { n: 2, colors: [0xffc93c, 0xc05cff, 0x4be0ff], speed: 3, up: 3, grav: 1 }); }
    if (this.ride) { this.ride.position.set(this.x, 0, this.z); this.ride.rotation.y = this.angle; B.position.y = 0.45; if (p.legL) p.legL.rotation.x = p.legR.rotation.x = -1.4; }
  }
}
const LEAN2 = -0.16;

// ------------------------------------------------------------------ moves ---
const stomp = r => function* (b) { yield* b.hit({ x: b.x, z: b.z, r }, 1.1, b.cfg.damage, 'stomp'); sfx('thump'); b.game.fx.bump(0.3, b); b.game.fx.ring(b.x, b.z, r, 0xffffff, 0.4); };
const swing = (d, r, time = 0.95) => function* (b) { yield* b.face(0.15); yield* b.hit(b.front(d, r), time); sfx('thump'); b.game.fx.bump(0.18, b); };
const burst = (r, colors) => function* (b) { yield* b.hit({ x: b.x, z: b.z, r }, 1.1, b.cfg.damage, b.p.armL ? 'magic' : 'swing'); sfx('ice'); b.game.fx.explosion(b.x, b.z, r, colors); };
const present = (n, opts) => b => b.lobs('present', n, 1.25, opts);
const MOVES = {
  megaElf: [[swing(1.8, 1.45), stomp(2.7), b => b.lobs('bauble', 3, 1.15), swing(1.8, 1.45)]],
  smallSanta: [[present(3, { gap: 0.3 }), function* spin(b) { yield* b.face(0.1); yield* b.charge(4.5, 2.4, 6, 0.85, b.cfg.damage, 'spin'); }, burst(2.6, [0xffffff, 0x9fe0ff, 0xffffff]), function* (b) { yield* b.face(0.3); sfx('throw'); b.act2 = 'throw!'; for (let i = -1; i <= 1; i++) b.game.items.shoot({ from: b, angle: b.angle + i * 0.45, speed: 5.5, model: 'snowball', damage: 7, snow: true }); yield 0.4; }]],
  snowman: [[b => b.lobs('bigball', 2, 1.6, { gap: 0.25 }), function* roll(b) { yield* b.face(0.2); let last = 0; b.trail = () => { if ((last += 1) % 14 === 0) b.game.items.icePatch(b.x, b.z, 1.1, 6); }; yield* b.charge(12, 2.4, 7.5, 1.2, b.cfg.damage, 'roll'); b.trail = null; b.rollAngle = 0; }, b => b.lobs('bigball', 4, 1.45, { gap: 0.4, ice: 4 }), stomp(2.8)]],
  reindeer: [[function* (b) { yield* b.face(0.25); yield* b.charge(13, 2.1, 11, 1.1, b.cfg.damage); }, swing(1.7, 1.6, 0.85), burst(3, [0xffffff, 0x9fe0ff, 0xffffff]), function* (b) { for (let i = 0; i < 2; i++) { yield* b.face(0.3); yield* b.charge(9, 2.1, 11, 0.9, b.cfg.damage); yield 0.4; } }]],
  masterSanta: [
    [swing(1.9, 1.6), b => b.lobs('giant', 2, 1.7, { gap: 0.5 }), sleighRide, stomp(2.8), summon],
    [blasts, swing(1.9, 1.6), starRing, sleighRide, b => b.lobs('giant', 4, 1.6, { gap: 0.35 }), summon, blasts],
  ],
};
function* sleighRide(b) { yield* b.face(0.2); b.ride = thing('sleigh'); b.game.scene.add(b.ride); sfx('bells'); yield* b.charge(13, 2.4, 9.5, 1.3, b.cfg.damage + 2); if (b.ride) b.game.scene.remove(b.ride); b.game.fx.burst(b.x, 0.6, b.z, { n: 24, colors: [0xffc93c, 0xe2273b] }); b.ride = null; }
function* summon(b) {                                    // a few trees come to help (never more than three at once)
  const n = Math.min(b.phase + 1, 3) - (b.game.enemies.length - 1); if (n <= 0) return; b.act2 = 'magic'; sfx('magic'); yield 0.9; const r = b.room;
  for (let i = 0; i < n; i++) { const at = b.game.world.freeSpot(i % 2 ? r.x1 - 2 : r.x0 + 2, r.z + (i - 1) * 2.5, 0.5), e = b.game.addEnemy(pick(['treeBauble', 'treeStar', 'treeSpin']), at.x, at.z, r); e.hp = e.maxHp = 25; e.set('rest'); b.game.fx.explosion(at.x, at.z, 1, [0x4be07a, 0xffc93c, 0xffffff]); }
}
function* blasts(b) {                                    // magic under each elf, twice
  for (let k = 0; k < 2; k++) { const spots = b.elves.map(p => ({ x: p.x, z: p.z, r: 1.8 })); if (!spots.length) return; yield* b.hit([...spots, { ...b.clamp(b.x + (Math.random() - 0.5) * 9, b.z + (Math.random() - 0.5) * 6), r: 1.8 }], 1.25, b.cfg.damage, 'magic'); sfx('boom'); for (const s of spots) b.game.fx.explosion(s.x, s.z, 1.8, [0xc05cff, 0x4be0ff, 0xffffff]); yield 0.25; }
}
function* starRing(b) { b.act2 = 'magic'; yield* b.face(0.7); for (let i = 0; i < 10; i++) b.game.items.shoot({ from: b, angle: b.angle + i / 10 * 6.283, speed: 4.2, model: 'star', damage: 10 }); yield 0.5; }

// --------------------------------------------------------------- goodbyes ---
const fling = (b, name, vx, up) => { const o = thing(name); o.scale.setScalar(1.3); b.game.fx.play(o, 2, k => { o.position.set(b.x + vx * k, 2.4 + up * k - 9 * k * k * 0.9, b.z + k); o.position.y = Math.max(0.3, o.position.y); o.rotation.z = k * 9; }); };
const once = (b, key, fn) => { b.did ??= {}; if (!b.did[key]) { b.did[key] = 1; fn(); } };
const GOODBYE = {
  // wobbles, drops the hammer, and goes down like a balloon
  megaElf(b, k) { const { root, p } = b; root.rotation.z = Math.sin(k * 40) * 0.25 * (1 - k); if (k > 0.25) once(b, 'drop', () => { p.weapon.visible = false; sfx('thump'); fling(b, 'mint', 2, 1); }); if (k > 0.35) { const q = (k - 0.35) / 0.65; root.position.set(b.x + Math.sin(q * 22) * 1.6 * (1 - q), q * 2.2, b.z + Math.cos(q * 17) * 1.2 * (1 - q)); root.scale.set(1 - q * 0.97, 1 - q * 0.97, 1 - q * 0.97); root.rotation.z = q * 14; b.game.fx.burst(root.position.x, root.position.y + 0.5, root.position.z, { n: 1, colors: [0xffc93c, 0x4be07a], speed: 2 }); } },
  // spins round and round, loses the hat, and lands head first in a pile of presents
  smallSanta(b, k) { const { root, p } = b; once(b, 'hat', () => { p.hat.visible = false; fling(b, 'hat', -2.5, 6); }); root.rotation.y += 0.5 * (1 - k); if (k > 0.45) { once(b, 'pile', () => { for (let i = 0; i < 5; i++) { const o = thing('box' + (i % 3 + 1)); o.position.set(b.x + Math.sin(i * 1.3) * 0.8, 0, b.z + Math.cos(i * 1.3) * 0.5); o.rotation.y = i; b.game.fx.play(o, 1.6, () => {}); } sfx('pop'); }); const q = (k - 0.45) / 0.55; root.position.y = Math.sin(Math.min(1, q * 1.4) * Math.PI) * 1.8 + 0.5 * q; root.rotation.x = Math.min(1, q * 1.4) * Math.PI; if (q > 0.72) p.legL.rotation.x = Math.sin(k * 90) * 0.6; } },
  // nose falls off, hat falls off, and flop: a happy heap of snow
  snowman(b, k) { const { root, p } = b; root.rotation.z = Math.sin(k * 34) * 0.16 * Math.min(1, k * 4); if (k > 0.2) once(b, 'nose', () => { p.nose.visible = false; fling(b, 'mint', 1.5, 2); sfx('pop'); }); if (k > 0.38) once(b, 'hat', () => { p.hat.visible = false; fling(b, 'hat', -2, 5); }); if (k > 0.5) { const q = (k - 0.5) * 2; root.rotation.z = 0; root.scale.set(1 + q * 0.6, Math.max(0.12, 1 - q), 1 + q * 0.5); b.game.fx.burst(b.x, 0.8 * (1 - q), b.z, { n: 2, colors: [0xffffff, 0xd8f0ff], speed: 5 }); } },
  // skids to a stop, shakes its antlers, and turns into snowflakes. Only the bell is left.
  reindeer(b, k, dt) { const { root, p } = b; if (k < 0.3) { root.position.x = b.x + Math.sin(b.angle) * k * 3; root.position.z = b.z + Math.cos(b.angle) * k * 3; root.rotation.x = -0.35; b.game.fx.burst(root.position.x, 0.1, root.position.z, { n: 1, speed: 3 }); } else if (k < 0.65) { root.rotation.x = LEAN2; p.head.rotation.z = Math.sin(k * 80) * 0.5; } else { p.head.rotation.z = 0; const q = (k - 0.65) / 0.35; root.scale.setScalar(Math.max(0.01, 1 - q)); root.position.y = q * 1.5; b.game.fx.burst(root.position.x, 1.2, root.position.z, { n: 4, colors: [0xffffff, 0xbfe8ff], speed: 4, grav: 1, life: 1.3 }); once(b, 'bell', () => { const o = thing('bell'); b.game.scene.add(o); o.position.set(root.position.x, 0.35, root.position.z); b.game.extras.push(o); sfx('bells'); }); } },
  // rises into the air, bursts into coloured lights, and the hat flies away
  masterSanta(b, k) { const { root, p } = b; root.position.y = k * 2.4; root.rotation.y += 0.05 + k * 0.5; p.armL.rotation.x = p.armR.rotation.x = -2.9; b.game.fx.burst(b.x, 1 + k * 3, b.z, { n: 3, colors: [0xff4b5c, 0xffc93c, 0x4be07a, 0x4da6ff, 0xc05cff], speed: 6, up: 5, life: 1.3 }); if (k > 0.5) once(b, 'hat', () => { p.hat.visible = false; fling(b, 'hat', 3, 14); }); if (k > 0.75) { root.scale.setScalar(Math.max(0.01, 1 - (k - 0.75) * 4)); once(b, 'rain', () => { for (let i = 0; i < 14; i++) { const o = thing(i % 2 ? 'star' : 'box' + (i % 3 + 1)), x = b.x + Math.sin(i * 2.4) * (1 + i * 0.3), z = b.z + Math.cos(i * 2.4) * (1 + i * 0.2); o.scale.setScalar(0.7); b.game.fx.play(o, 2.4, q => { o.position.set(x, Math.max(0.2, 7 - q * 16 - i * 0.2), z); o.rotation.y = q * 6 + i; }); } }); } },
};
