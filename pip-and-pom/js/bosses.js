// ---------------------------------------------------------------------------
// bosses.js: the bosses: five in the story, and four in the Tanglewood. Each boss is a list of moves, played one after another.
// A move is a little recipe: show a warning, wait, hit, rest. "yield 1" means "wait 1 second".
// ---------------------------------------------------------------------------
import { BOSSES, SOLO } from './config.js';
import { Enemy } from './enemies.js';
import { thing } from './models.js';
import { dist, angleTo, turnTo, pick } from '../../game/js/actor.js';
import { popUp } from './dark.js';
import { sfx } from './audio.js';

export const PHASE = {};                                 // what else happens when a boss gets angry: see glitch.js
const COLORS = { megaElf: [0x2fae55, 0xffc93c], smallSanta: [0xe2273b, 0xffffff], snowman: [0xffffff, 0x9fe0ff], reindeer: [0xa8693a, 0xffdf8a], masterSanta: [0xe2273b, 0xffc93c], gnarlwick: [0x3b2a4a, 0xb3202f], mamaBramble: [0x5c4658, 0x8a2440], nightwhisper: [0x241a34, 0xcfc3a0], krampus: [0x3d2b38, 0xc81e2e] };

export class Boss extends Enemy {
  constructor(game, type, x, z, room, own) {                // own = the numbers of a boss from the Workshop
    super(game, type, x, z, room, own ? { family: 'mine', rest: 1, windup: 1, ...own } : { ...BOSSES[type], hp: Math.round(BOSSES[type].hp * (game.solo ? SOLO.bossHealth : 1)), family: 'santa', rest: 1 });
    this.isBoss = true; this.colors = this.cfg.colors || COLORS[type]; this.tall = 3; this.size = own ? this.size : 1; this.phase = 1; this.pace = game.mode.boss; this.speed = this.pace; this.act2 = ''; this.name = this.cfg.name; this.wind = 0; this.dig = 0; if (type === 'nightwhisper') this.p.hat.visible = false;      // the hat comes later
  }
  get next() { return 1 - this.phase / (this.cfg.phases || 1); }                      // how much health is left when it gets angry: half, or two thirds and then one third
  start() { this.game.tally.boss(this); this.set('fight'); this.script = this.play(); this.pause = 1.4; }
  think(dt) {
    if (this.state !== 'fight') return;
    if (this.phase < (this.cfg.phases || 1) && this.hp <= this.maxHp * this.next) { this.nextPhase(); return; }
    this.every?.(dt); this.pause -= dt; let guard = 0;
    while (this.pause <= 0 && guard++ < 50) { const n = this.script.next(); if (n.done) { this.script = this.play(); this.pause = 0.3; } else this.pause = n.value; }
  }
  *play() { for (const m of (this.cfg.moves || MOVES[this.type])[this.phase - 1]) { yield* this.chase(1.3 / this.speed, 2.4); if (!this.target) { yield 0.3; continue; } yield* m(this); this.act2 = 'rest'; yield 0.9 / this.speed; this.act2 = ''; } }
  // Walk towards the nearest elf for a while (or until close).
  *chase(seconds, near) {
    this.every = dt => { const who = this.target; if (who) { this.angle = turnTo(this.angle, angleTo(this, who), dt * 6); if (dist(this, who) > near) { this.moving = true; this.game.world.move(this, Math.sin(this.angle) * this.cfg.speed * this.speed * (this.sticky > this.game.clock ? 0.7 : 1) * dt, Math.cos(this.angle) * this.cfg.speed * this.speed * dt); } } };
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
  get elves() { return this.game.players.filter(p => !p.down && !(p.hidden > 0) && this.game.world.roomAt(p.x, p.z) === this.room).sort((a, b) => dist(this, a) - dist(this, b)); }
  clamp(x, z) { const r = this.room; return { x: Math.max(r.x0, Math.min(r.x1, x)), z: Math.max(r.z0, Math.min(r.z1, z)) }; }
  front(d, r) { return { x: this.x + Math.sin(this.angle) * d, z: this.z + Math.cos(this.angle) * d, r }; }
  cancel() { for (const w of this.warnings || []) w.remove(); this.warnings = []; this.every = null; this.wind = 0; this.leaping = false; this.trail = null; this.dig = 0; this.y = 0; if (this.state === 'fight') this.invincible = false; if (this.ride) { this.game.scene.remove(this.ride); this.ride = null; } super.cancel(); }
  freeze(s) { if (this.state !== 'fight' || this.act2 === 'magic') return; const again = this.cold <= 0; super.freeze(s); if (again) { this.script = this.play(); this.pause = 0.4; this.act2 = ''; } }
  doze(s, text) { if (this.state !== 'fight' || this.act2 === 'magic') return; super.doze(s, text); this.script = this.play(); this.pause = 0.4; this.act2 = ''; }

  nextPhase() {
    this.cancel(); this.hp = Math.min(this.hp, Math.round(this.maxHp * this.next)); this.phase++; this.invincible = true; this.set('change'); this.act2 = 'magic'; sfx('magic'); sfx('intro'); this.game.hud.banner(...((this.phase === 3 && this.cfg.change2) || this.cfg.change)); PHASE[this.type]?.(this); if (this.type === 'nightwhisper') { this.p.hat.visible = true; sfx('bells'); } this.game.fx.bump(0.3, this); this.game.items.clear();
    if (this.type === 'masterSanta') { this.aura = thing('bigstar'); this.game.scene.add(this.aura); } this.game.after(2.2, () => { if (this.state !== 'change') return; this.invincible = false; this.speed = (this.cfg.fury || 1.2) * this.pace; this.set('fight'); this.script = this.play(); this.pause = 0.5; this.act2 = ''; });
  }
  // Every boss says goodbye in its own way. Then the chest appears.
  defeat() {
    this.cancel(); this.paint.freeze(false); this.set('dying'); this.y = 0; sfx('bossDown'); if (this.aura) this.game.scene.remove(this.aura);
    const { game, root } = this; game.bossDefeated(this); const stays = ['masterSanta', 'nightwhisper'].includes(this.type); if (stays) game.extras.push(root); game.fx.play(stays ? null : root, 2.6, (k, dt) => (GOODBYE[this.type] || GOODBYE.mine)(this, k, dt || 0.016), () => { if (stays) return; game.fx.burst(this.x, 0.8, this.z, { n: 60, colors: [...this.colors, 0xffc93c, 0xffffff], speed: 7, up: 8, size: 0.14, life: 1.4 }); sfx('boom'); });
  }

  pose(dt) {
    const { p, root, act2: a, wind: w } = this; if (this.state === 'dying') return;
    root.position.set(this.x, this.y, this.z); root.rotation.x = LEAN2; root.rotation.y = turnTo(root.rotation.y, this.angle, dt * 10); this.walk += dt * (this.moving ? 8 : 2.2); const s = Math.sin(this.walk), go = this.moving ? 0.5 : 0, B = p.body;
    B.rotation.set(0, 0, go ? s * 0.07 : 0); B.position.y = go ? Math.abs(Math.cos(this.walk)) * 0.1 : 0; p.head.rotation.x = this.state === 'sleep' ? 0.2 : 0;
    if (p.legL) { p.legL.rotation.x = s * go; p.legR.rotation.x = -s * go; } if (p.legs) p.legs.forEach((l, i) => { l.rotation.x = s * go * (i % 3 ? -1 : 1); });
    if (p.armL) { p.armL.rotation.x = -s * go; p.armR.rotation.x = s * go - 0.2; }
    if (p.jaw) p.jaw.rotation.x = /^(swing|charge|magic|howl)/.test(a) ? 0.7 : 0.15 + s * 0.08; if (p.tail) p.tail.rotation.z = s * 0.12; if (p.ring) p.ring.rotation.y += dt * (a === 'magic' ? 5 : 0.9); if (this.type === 'nightwhisper') B.position.y = 0.22 + s * 0.08;
    POSE[this.type]?.(this);
    if (a === 'howl') { p.head.rotation.x = -0.8; B.rotation.x = -0.15; if (p.armL) p.armL.rotation.x = p.armR.rotation.x = -2; } root.scale.y = 1; root.position.y = this.y - this.dig * 4.2;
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
export const stomp = r => function* (b) { yield* b.hit({ x: b.x, z: b.z, r }, 1.1, b.cfg.damage, 'stomp'); sfx('thump'); b.game.fx.bump(0.3, b); b.game.fx.ring(b.x, b.z, r, 0xffffff, 0.4); };
export const swing = (d, r, time = 0.95) => function* (b) { yield* b.face(0.15); yield* b.hit(b.front(d, r), time); sfx('thump'); b.game.fx.bump(0.18, b); };
const burst = (r, colors) => function* (b) { yield* b.hit({ x: b.x, z: b.z, r }, 1.1, b.cfg.damage, b.p.armL ? 'magic' : 'swing'); sfx('ice'); b.game.fx.explosion(b.x, b.z, r, colors); };
// ------------------------------------------------------- the Tanglewood ---
// A line of tendrils runs along the ground towards each elf, one after another.
const roots = (n, r = 1.05) => function* (b) {
  b.act2 = 'howl'; sfx('howl'); yield* b.face(0.3); const lines = b.elves.map(p => angleTo(b, p)); if (!lines.length) return; let last = 0;
  for (let i = 1; i <= n; i++) { const spots = lines.map(a => b.clamp(b.x + Math.sin(a) * i * 1.75, b.z + Math.cos(a) * i * 1.75)).filter(s => !b.game.world.blocked(s.x, s.z, 0.2)); for (const at of spots) erupt(b, at, r, 1 + i * 0.13); last = 1 + i * 0.13; }
  yield last / b.speed; b.act2 = '';
};
function erupt(b, at, r, time) {
  const { game } = b, s = { ...at, r }; time /= b.speed; game.fx.warn(s, time, 0x9a4dff); game.dangers.push({ s, end: game.clock + time, by: b }); const phase = b.phase;
  game.after(time, () => { if (b.state !== 'fight' || b.phase !== phase || game.state !== 'playing') return; game.strike(s, b.cfg.damage, b); popUp(game, s, r); sfx('root'); });
}
// Puppies come to help, never more than "most" at once.
const call = (types, most) => helpers(types, most, [0x5cffd8, 0x5a3f6b, 0xb48cff]);
export const helpers = (types, most, colors) => function* (b) {
  const n = most - (b.game.enemies.length - 1); if (n <= 0) return; b.act2 = 'howl'; sfx('howl'); yield 0.9; const r = b.room;
  for (let i = 0; i < Math.min(n, 2); i++) { const at = b.game.world.freeSpot(i % 2 ? r.x1 - 2 : r.x0 + 2, r.z + (Math.random() - 0.5) * 5, 0.5), e = b.game.addEnemy(pick(types), at.x, at.z, r); e.hp = e.maxHp = Math.min(e.hp, 26); e.cfg.splits = null; e.set('rest'); b.game.fx.explosion(at.x, at.z, 1, colors); }
};
// Down into the ground, along underneath, and up again under an elf. Follow the wobbling floor!
const burrow = times => function* (b) {
  for (let k = 0; k < times; k++) {
    b.act2 = 'dig'; b.leaping = b.invincible = true; sfx('root'); b.every = dt => { b.dig = Math.min(1, b.dig + dt * 2.2); b.game.fx.burst(b.x, 0.1, b.z, { n: 2, colors: [0x3b2a4a, 0x5a3f6b], speed: 3, up: 3 }); }; yield 0.55;
    const who = b.elves[k % Math.max(1, b.elves.length)], to = b.clamp(who?.x ?? b.room.x, who?.z ?? b.room.z), from = { x: b.x, z: b.z }, time = 1.35 / b.speed, s = { ...to, r: 1.75 }; let t = 0; b.warnings = [b.game.fx.warn(s, time)]; b.game.dangers.push({ s, end: b.game.clock + time, by: b });
    b.every = dt => { t += dt; const q = Math.min(1, t / time * 1.25); b.x = from.x + (to.x - from.x) * q; b.z = from.z + (to.z - from.z) * q; b.stayHome(); b.game.fx.burst(b.x, 0.1, b.z, { n: 1, colors: [0x5cffd8, 0x5a3f6b], speed: 2, up: 3 }); }; yield time;
    b.warnings = []; b.every = dt => { b.dig = Math.max(0, b.dig - dt * 7); }; b.game.strike(s, b.cfg.damage, b); sfx('boom'); b.game.fx.bump(0.3, b); b.game.fx.explosion(b.x, b.z, 1.75, [0x5a3f6b, 0x5cffd8, 0xffffff]); yield 0.3; b.every = null; b.dig = 0; b.leaping = b.invincible = false; b.act2 = 'rest'; yield 0.8;
  }
};
// It fades, and is suddenly somewhere else.
export function* blink(b) { const r = b.room, at = b.game.world.freeSpot(r.x + (Math.random() - 0.5) * 8, r.z + (Math.random() - 0.5) * 4, 1.1); b.act2 = 'magic'; sfx('whisper'); b.game.fx.explosion(b.x, b.z, 1.2, [0x3a2a7a, 0xb48cff, 0xf6ecc4]); b.x = at.x; b.z = at.z; b.stayHome(); b.game.fx.explosion(b.x, b.z, 1.2, [0x3a2a7a, 0xb48cff, 0xf6ecc4]); yield 0.5; }
// Moonbeams all round, with a gap to stand in. They make you dizzy.
export const moons = (n, rounds = 1, { model = 'moonbeam', dizzy = true } = {}) => function* (b) { for (let k = 0; k < rounds; k++) { b.act2 = 'magic'; yield* b.face(0.6); const gap = Math.floor(Math.random() * n); sfx('magic'); for (let i = 0; i < n; i++) if (i !== gap) b.game.items.shoot({ from: b, angle: b.angle + i / n * 6.283, speed: 4, model, damage: Math.round(b.cfg.damage * 0.7), dizzy }); yield 0.5; } };
export const charge = (length, width, speed, warn) => function* (b) { yield* b.face(0.25); yield* b.charge(length, width, speed, warn, b.cfg.damage); };
// Krampus jumps right across the room.
export function* pounce(b) {
  const who = b.elves[0]; if (!who) return; const to = b.clamp(who.x, who.z), from = { x: b.x, z: b.z }, s = { ...to, r: 1.9 }, time = 1.2 / b.speed; b.angle = angleTo(b, who); b.act2 = 'stomp'; b.warnings = [b.game.fx.warn(s, time)]; b.game.dangers.push({ s, end: b.game.clock + time, by: b }); let t = 0; b.leaping = true; sfx('dash');
  b.every = dt => { t += dt; const k = Math.max(0, Math.min(1, (t / time - 0.4) / 0.6)); b.x = from.x + (to.x - from.x) * k; b.z = from.z + (to.z - from.z) * k; b.y = Math.sin(k * Math.PI) * 3; b.stayHome(); }; yield time; b.every = null; b.y = 0; b.leaping = false; b.act2 = 'stomp!'; b.warnings = []; b.game.strike(s, b.cfg.damage, b); sfx('thump'); b.game.fx.bump(0.35, b); b.game.fx.ring(b.x, b.z, 1.9, 0xff7a2c, 0.4); yield 0.3;
}
function* chains(b) { yield* b.hit({ x: b.x, z: b.z, r: 2.7 }, 1.05, b.cfg.damage, 'spin'); sfx('spin'); sfx('bells'); b.game.fx.ring(b.x, b.z, 2.7, 0xa9b2c2, 0.4); }

const present = (n, opts) => b => b.lobs('present', n, 1.25, opts);
export const MOVES = {
  megaElf: [[swing(1.8, 1.45), stomp(2.7), b => b.lobs('bauble', 3, 1.15), swing(1.8, 1.45)]],
  smallSanta: [[present(3, { gap: 0.3 }), function* spin(b) { yield* b.face(0.1); yield* b.charge(4.5, 2.4, 6, 0.85, b.cfg.damage, 'spin'); }, burst(2.6, [0xffffff, 0x9fe0ff, 0xffffff]), function* (b) { yield* b.face(0.3); sfx('throw'); b.act2 = 'throw!'; for (let i = -1; i <= 1; i++) b.game.items.shoot({ from: b, angle: b.angle + i * 0.45, speed: 5.5, model: 'snowball', damage: Math.round(b.cfg.damage * 0.7), snow: true }); yield 0.4; }]],
  snowman: [[b => b.lobs('bigball', 2, 1.6, { gap: 0.25 }), function* roll(b) { yield* b.face(0.2); let last = 0; b.trail = () => { if ((last += 1) % 14 === 0) b.game.items.icePatch(b.x, b.z, 1.1, 6); }; yield* b.charge(12, 2.4, 7.5, 1.2, b.cfg.damage, 'roll'); b.trail = null; b.rollAngle = 0; }, b => b.lobs('bigball', 4, 1.45, { gap: 0.4, ice: 4 }), stomp(2.8)]],
  reindeer: [[function* (b) { yield* b.face(0.25); yield* b.charge(13, 2.1, 11, 1.1, b.cfg.damage); }, swing(1.7, 1.6, 0.85), burst(3, [0xffffff, 0x9fe0ff, 0xffffff]), function* (b) { for (let i = 0; i < 2; i++) { yield* b.face(0.3); yield* b.charge(9, 2.1, 11, 0.9, b.cfg.damage); yield 0.4; } }]],
  gnarlwick: [[swing(1.9, 1.5), roots(5), call(['thornpup'], 2), charge(9, 2.1, 9, 1.1), swing(1.9, 1.5, 0.85), stomp(2.7)]],
  mamaBramble: [
    [swing(2.1, 1.6), charge(12, 2.4, 10, 1.15), roots(6), call(['thornpup', 'thornhound'], 3), b => b.lobs('spore', 3, 1.4, { gap: 0.35 })],
    [burrow(2), roots(6, 1.2), swing(2.1, 1.6, 0.85), b => b.lobs('spore', 5, 1.4, { gap: 0.25 }), burrow(3), call(['thornpup', 'thornhound'], 3)],
  ],
  nightwhisper: [
    [moons(9), blink, swing(1.8, 1.5), roots(6), blasts, blink, call(['dreamling'], 2)],
    [present(4, { gap: 0.25 }), blink, moons(10, 2), blasts, charge(11, 2.3, 9, 1.05), blink, roots(7, 1.2), b => b.lobs('giant', 3, 1.7, { gap: 0.4 }), call(['dreamling', 'thornpup'], 3)],      // now it has a hat, it throws presents
  ],
  krampus: [
    [swing(1.9, 1.55), pounce, b => b.lobs('coal', 4, 1.25, { gap: 0.3 }), chains, charge(12, 2.2, 11, 1), swing(1.9, 1.55, 0.8)],
    [pounce, pounce, roots(7, 1.15), chains, b => b.lobs('coal', 6, 1.25, { gap: 0.2 }), charge(12, 2.2, 12, 0.95), charge(12, 2.2, 12, 0.85), call(['thornpup', 'giftHop'], 3)],
  ],
  masterSanta: [
    [swing(1.9, 1.6), b => b.lobs('giant', 2, 1.7, { gap: 0.5 }), sleighRide, stomp(2.8), summon],
    [blasts, swing(1.9, 1.6), starRing, sleighRide, b => b.lobs('giant', 4, 1.6, { gap: 0.35 }), summon, blasts],
  ],
};
// The moves you can choose for a boss in the Workshop.
export const BOSS_MOVES = {
  smash: b => swing(b.radius + 0.9, 1.5)(b), stomp: b => stomp(b.radius + 1.6)(b), charge: charge(11, 2.2, 10, 1.1), leap: pounce, spin: chains, presents: present(4, { gap: 0.3 }), snowballs: b => b.lobs('bigball', 3, 1.5, { gap: 0.35 }),
  stars: b => starRing(b), dizzy: moons(9), magic: b => blasts(b), roots: roots(6), dig: burrow(2), blink, helpers: b => call(b.cfg.helpers, 3)(b),
  spores: b => b.lobs('spore', 4, 1.45, { gap: 0.3 }), coals: b => b.lobs('coal', 5, 1.25, { gap: 0.22 }),
};
function* sleighRide(b) { yield* b.face(0.2); b.ride = thing('sleigh'); b.game.scene.add(b.ride); sfx('bells'); yield* b.charge(13, 2.4, 9.5, 1.3, b.cfg.damage + 2); if (b.ride) b.game.scene.remove(b.ride); b.game.fx.burst(b.x, 0.6, b.z, { n: 24, colors: [0xffc93c, 0xe2273b] }); b.ride = null; }
function* summon(b) {                                    // a few trees come to help (never more than three at once)
  const n = Math.min(b.phase + 1, 3) - (b.game.enemies.length - 1); if (n <= 0) return; b.act2 = 'magic'; sfx('magic'); yield 0.9; const r = b.room;
  for (let i = 0; i < n; i++) { const at = b.game.world.freeSpot(i % 2 ? r.x1 - 2 : r.x0 + 2, r.z + (i - 1) * 2.5, 0.5), e = b.game.addEnemy(pick(['treeBauble', 'treeStar', 'treeSpin']), at.x, at.z, r); e.hp = e.maxHp = 25; e.set('rest'); b.game.fx.explosion(at.x, at.z, 1, [0x4be07a, 0xffc93c, 0xffffff]); }
}
function* blasts(b) {                                    // magic under each elf, twice
  for (let k = 0; k < 2; k++) { const spots = b.elves.map(p => ({ x: p.x, z: p.z, r: 1.8 })); if (!spots.length) return; yield* b.hit([...spots, { ...b.clamp(b.x + (Math.random() - 0.5) * 9, b.z + (Math.random() - 0.5) * 6), r: 1.8 }], 1.25, b.cfg.damage, 'magic'); sfx('boom'); for (const s of spots) b.game.fx.explosion(s.x, s.z, 1.8, [0xc05cff, 0x4be0ff, 0xffffff]); yield 0.25; }
}
function* starRing(b) { b.act2 = 'magic'; yield* b.face(0.7); for (let i = 0; i < 10; i++) b.game.items.shoot({ from: b, angle: b.angle + i / 10 * 6.283, speed: 4.2, model: 'star', damage: Math.round(b.cfg.damage * 0.7) }); yield 0.5; }

// --------------------------------------------------------------- goodbyes ---
const fling = (b, name, vx, up) => { const o = thing(name); o.scale.setScalar(1.3); b.game.fx.play(o, 2, k => { o.position.set(b.x + vx * k, 2.4 + up * k - 9 * k * k * 0.9, b.z + k); o.position.y = Math.max(0.3, o.position.y); o.rotation.z = k * 9; }); };
const once = (b, key, fn) => { b.did ??= {}; if (!b.did[key]) { b.did[key] = 1; fn(); } };
export const POSE = {};                                  // a boss that moves in its own way: see dungeon.js
export const GOODBYE = {
  // bosses from the Workshop: wobble, spin, and shoot up like a rocket
  mine(b, k) { const { root } = b; if (k < 0.45) { root.rotation.z = Math.sin(k * 60) * 0.22; b.game.fx.burst(b.x, 1.2, b.z, { n: 1, colors: b.colors, speed: 4, up: 4 }); } else { once(b, 'up', () => sfx('dash')); const q = (k - 0.45) / 0.55; root.rotation.z = 0; root.rotation.y += 0.45; root.position.y = q * q * 5; root.scale.setScalar(Math.max(0.01, b.size * (1 - q * q))); } },
  // wobbles, drops the hammer, and goes down like a balloon
  megaElf(b, k) { const { root, p } = b; root.rotation.z = Math.sin(k * 40) * 0.25 * (1 - k); if (k > 0.25) once(b, 'drop', () => { p.weapon.visible = false; sfx('thump'); fling(b, 'mint', 2, 1); }); if (k > 0.35) { const q = (k - 0.35) / 0.65; root.position.set(b.x + Math.sin(q * 22) * 1.6 * (1 - q), q * 2.2, b.z + Math.cos(q * 17) * 1.2 * (1 - q)); root.scale.set(1 - q * 0.97, 1 - q * 0.97, 1 - q * 0.97); root.rotation.z = q * 14; b.game.fx.burst(root.position.x, root.position.y + 0.5, root.position.z, { n: 1, colors: [0xffc93c, 0x4be07a], speed: 2 }); } },
  // spins round and round, loses the hat, and lands head first in a pile of presents
  smallSanta(b, k) { const { root, p } = b; once(b, 'hat', () => { p.hat.visible = false; fling(b, 'hat', -2.5, 6); }); root.rotation.y += 0.5 * (1 - k); if (k > 0.45) { once(b, 'pile', () => { for (let i = 0; i < 5; i++) { const o = thing('box' + (i % 3 + 1)); o.position.set(b.x + Math.sin(i * 1.3) * 0.8, 0, b.z + Math.cos(i * 1.3) * 0.5); o.rotation.y = i; b.game.fx.play(o, 1.6, () => {}); } sfx('pop'); }); const q = (k - 0.45) / 0.55; root.position.y = Math.sin(Math.min(1, q * 1.4) * Math.PI) * 1.8 + 0.5 * q; root.rotation.x = Math.min(1, q * 1.4) * Math.PI; if (q > 0.72) p.legL.rotation.x = Math.sin(k * 90) * 0.6; } },
  // nose falls off, hat falls off, and flop: a happy heap of snow
  snowman(b, k) { const { root, p } = b; root.rotation.z = Math.sin(k * 34) * 0.16 * Math.min(1, k * 4); if (k > 0.2) once(b, 'nose', () => { p.nose.visible = false; fling(b, 'mint', 1.5, 2); sfx('pop'); }); if (k > 0.38) once(b, 'hat', () => { p.hat.visible = false; fling(b, 'hat', -2, 5); }); if (k > 0.5) { const q = (k - 0.5) * 2; root.rotation.z = 0; root.scale.set(1 + q * 0.6, Math.max(0.12, 1 - q), 1 + q * 0.5); b.game.fx.burst(b.x, 0.8 * (1 - q), b.z, { n: 2, colors: [0xffffff, 0xd8f0ff], speed: 5 }); } },
  // skids to a stop, shakes its antlers, and turns into snowflakes. Only the bell is left.
  reindeer(b, k, dt) { const { root, p } = b; if (k < 0.3) { root.position.x = b.x + Math.sin(b.angle) * k * 3; root.position.z = b.z + Math.cos(b.angle) * k * 3; root.rotation.x = -0.35; b.game.fx.burst(root.position.x, 0.1, root.position.z, { n: 1, speed: 3 }); } else if (k < 0.65) { root.rotation.x = LEAN2; p.head.rotation.z = Math.sin(k * 80) * 0.5; } else { p.head.rotation.z = 0; const q = (k - 0.65) / 0.35; root.scale.setScalar(Math.max(0.01, 1 - q)); root.position.y = q * 1.5; b.game.fx.burst(root.position.x, 1.2, root.position.z, { n: 4, colors: [0xffffff, 0xbfe8ff], speed: 4, grav: 1, life: 1.3 }); once(b, 'bell', () => { const o = thing('bell'); b.game.scene.add(o); o.position.set(root.position.x, 0.35, root.position.z); b.game.extras.push(o); sfx('bells'); }); } },
  // the lantern in its chest goes out, and leaves grow all over it: only a friendly old tree is left
  gnarlwick(b, k) { const { root, p } = b; root.rotation.z = Math.sin(k * 30) * 0.12 * (1 - k); p.armL.rotation.z = 0.9 * k; p.armR.rotation.z = -0.9 * k; p.head.rotation.x = 0.4 * k; b.game.fx.burst(b.x, 1 + k * 2.5, b.z, { n: 1, colors: [0x4be07a, 0x5cffd8, 0xffc93c], speed: 2.5, up: 3, grav: 2, life: 1.2 }); if (k > 0.75) root.scale.setScalar(Math.max(0.01, 1 - (k - 0.75) * 4)); },
  // turns round and round like a puppy, lies down, and falls asleep in a heap of flowers
  mamaBramble(b, k) { const { root, p } = b; if (k < 0.4) root.rotation.y += 0.28 * (1 - k); else { const q = Math.min(1, (k - 0.4) * 4); p.body.position.y = -0.35 * q; p.legs.forEach((l, i) => { l.rotation.x = (i < 2 ? -1.4 : 1.4) * q; }); p.head.rotation.x = 0.35 * q; once(b, 'flop', () => { sfx('thump'); b.game.fx.bump(0.25, b); }); b.game.fx.burst(b.x, 1.3, b.z, { n: 1, colors: [0xd14a9a, 0xb48cff, 0xffc93c], speed: 3, up: 5, grav: 3, life: 1.4 }); } if (k > 0.85) root.scale.setScalar(Math.max(0.01, 1 - (k - 0.85) * 6.5)); },
  // sinks to the ground, but does not go away. See darkfilm.js.
  nightwhisper(b, k) { const { root, p } = b; root.rotation.z = Math.sin(k * 26) * 0.16; root.position.y = -0.35 * k; p.head.rotation.x = 0.4 * k; if (Math.random() < 0.4) b.game.fx.burst(b.x, 1.8, b.z, { n: 2, colors: [0xf6ecc4, 0xb48cff, 0xe2273b], speed: 4, up: 4, life: 1.1 }); },
  // staggers and drops to his knees, but he is not finished yet. See finalfilm.js.
  krampus(b, k) { const { root, p } = b, q = Math.min(1, k * 1.8); root.rotation.z = Math.sin(k * 30) * 0.18 * (1 - k); root.position.y = -0.55 * q; p.legL.rotation.x = p.legR.rotation.x = 1.3 * q; p.armL.rotation.x = p.armR.rotation.x = -0.4; p.head.rotation.x = 0.45 * q; once(b, 'down', () => sfx('roar')); if (Math.random() < 0.4) b.game.fx.burst(b.x, 1.8, b.z, { n: 2, colors: [0xffd76a, 0xff7a2c, 0xffffff], speed: 4, up: 4, life: 1.1 }); },
  // staggers and sparks. The film in ending.js shows what happens next.
  masterSanta(b, k) { const { root, p } = b; root.rotation.z = Math.sin(k * 30) * 0.2 * (1 - k * 0.5); root.position.y = -0.4 * Math.min(1, k * 1.6); p.legL.rotation.x = p.legR.rotation.x = 1.3 * Math.min(1, k * 1.6); p.armL.rotation.x = p.armR.rotation.x = -0.6; p.head.rotation.x = 0.4 * k; if (Math.random() < 0.5) b.game.fx.burst(b.x, 1.5, b.z, { n: 3, colors: [0xff4b5c, 0xffc93c, 0x4be07a, 0x4da6ff, 0xc05cff], speed: 5, up: 5, life: 1.1 }); },
};
