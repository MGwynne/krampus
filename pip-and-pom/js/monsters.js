// ---------------------------------------------------------------------------
// monsters.js: how the monsters and bosses from the Workshop behave. They are the same as the others
// (enemies.js and bosses.js), but they can have several attacks, their own way of moving, and talents.
// ---------------------------------------------------------------------------
import { Brain } from './brain.js';
import { Enemy } from './enemies.js';
import { Boss, BOSS_MOVES } from './bosses.js';
import { monsterDesign, bodyWidth } from './makers.js';
import { popUp } from './dark.js';
import { ATTACKS } from './parts.js';
import { dist, angleTo, pick } from '../../game/js/actor.js';
import { sfx } from './audio.js';

const has = (d, t) => d.talents?.includes(t), tiles = speed => 0.8 + speed * 0.4;       // speed 1 to 10, in tiles a second
export const isDesign = type => typeof type === 'object';
const small = d => ({ ...d, size: d.size * 0.65, health: Math.max(3, Math.round(d.health / 3)), strength: Math.max(1, Math.round(d.strength * 0.6)), talents: d.talents.filter(t => t !== 'splits') });
const settings = d => ({ family: 'mine', design: d, colors: [d.color, d.color2], hp: d.health, damage: d.strength, speed: tiles(d.speed), windup: 0.8, rest: 1.3, brain: 'swing', blast: 1, leap: 3.4, xp: Math.round(6 + d.health / 8 + d.strength / 2), size: d.size / 100, radius: Math.min(0.9, bodyWidth(d) * d.size / 100), blocks: has(d, 'shield') ? 0.35 : 0, splits: has(d, 'splits') ? small(d) : null });

// Legs, wheels, wings and wobbling. Used for monsters and bosses, and in the Workshop too.
export function wobble(d, p, t, dt, moving) {
  if (d.legs === 'float') p.body.position.y += Math.sin(t * 2.4) * 0.08; if (p.flame) p.flame.scale.set(1, 1 + Math.sin(t * 17) * 0.13, 1);
  p.wheels?.forEach(w => { w.rotation.x += dt * (moving ? 9 : 0); }); if (p.tail) p.tail.rotation.y = Math.sin(t * 4) * 0.35;
  if (d.legs === 'slime') { const k = Math.sin(t * (moving ? 9 : 3)) * (moving ? 0.09 : 0.03); p.body.scale.set(p.body.scale.z * (1 - k), p.body.scale.z * (1 + k), p.body.scale.z); }
}

export class Monster extends Enemy {
  constructor(game, design, x, z, room) { super(game, 'mine', x, z, room, settings(design)); this.design = design; this.base = this.cfg; this.flee = 0; this.blinkWait = 2; this.medicWait = 3; this.seen = 0; this.choose(); if (design.code?.on) this.brain = new Brain(this, design.gadgets ? 'robot' : 'monster', design); }
  makeModel() { return monsterDesign(this.cfg.design); }
  // Before every attack it picks one of its attacks. Then it knows how close it wants to be.
  choose(which = pick(this.design.attacks)) { const c = ATTACKS[which].cfg; this.cfg = { ...this.base, ...c, damage: Math.max(1, Math.round(this.base.damage * c.strong)), rest: c.rest * (this.raging ? 0.6 : 1), circles: this.design.move === 'circle' }; }
  set(state) { super.set(state); if (state === 'walk' && this.base) this.choose(); }
  think(dt, who) {
    const { game, design: d } = this; this.seen -= dt;
    if (has(d, 'medic') && (this.medicWait -= dt) <= 0) {
      this.medicWait = 4; const sick = game.enemies.filter(e => e !== this && e.room === this.room && e.state !== 'dying' && e.hp < e.maxHp && dist(e, this) < 5);
      if (sick.length) { game.fx.ring(this.x, this.z, 2.2, 0x4be07a, 0.5); sfx('heal'); } for (const e of sick) { const n = Math.min(e.maxHp - e.hp, Math.max(2, Math.round(Math.min(e.maxHp, 100) * 0.15))); e.hp += n; game.fx.text(e.x, 1.8, e.z, '+' + n, 'heal'); }
    }
    if (this.brain && this.state === 'walk' && !(this.flee > 0)) { this.y = 0; this.brain.step(dt); return; }      // it has code
    if (this.state === 'walk') { this.y = 0; if (who && this.special(dt, who)) return; } else if (this.state !== 'leap') this.y = 0;
    super.think(dt, this.state === 'windup' && this.straight ? this.straight : who);
  }
  special(dt, who) {
    const { game, design: d } = this;
    if (this.flee > 0) { this.flee -= dt; this.go(angleTo(who, this), this.base.speed * 1.15, dt); return true; }
    if (d.move === 'circle' && this.wait > 0 && dist(this, who) < 3.6) { this.go(angleTo(this, who) + (dist(this, who) < 2.2 ? 2 : 1.4), this.base.speed, dt); return true; }
    if (d.move === 'blink' && (this.blinkWait -= dt) <= 0) {
      this.blinkWait = 3 + Math.random() * 1.5; this.wait = Math.max(this.wait, 0.4); this.blink(who); return true;
    }
    return false;
  }
  blink(who) {
      const { game } = this, r = this.room, a = Math.random() * 6.283, at = game.world.freeSpot(Math.max(r.x0, Math.min(r.x1, who.x + Math.sin(a) * 2.6)), Math.max(r.z0, Math.min(r.z1, who.z + Math.cos(a) * 2.6)), this.radius); 
      game.fx.explosion(this.x, this.z, 0.8, [0x8a4fd1, 0xb48cff, 0xffffff]); this.x = at.x; this.z = at.z; this.stayHome(); game.fx.explosion(this.x, this.z, 0.8, [0x8a4fd1, 0xb48cff, 0xffffff]); sfx('pop');
  }
  go(angle, speed, dt) {
    const move = this.brain ? this.brain.style : this.design.move;
    if (move === 'zigzag') angle += Math.sin(this.walk * 0.5) * 0.95;
    if (move === 'hop') { this.hop = ((this.hop || 0) + dt) % 0.65; const k = this.hop / 0.42; if (k >= 1) return; this.y = Math.sin(k * Math.PI) * 0.5; speed *= 1.6; }
    super.go(angle, speed, dt);
  }
  act(who) { super.act(who); this.seen = 0.8; if (this.cfg.brain === 'root' && who) this.grab(who); if (this.brain) return; if (this.design.move === 'circle') this.wait = 0.8 + Math.random() * 1.6; if (this.design.move === 'shy') this.flee = 1.5; }
  // Roots come up where you are standing now. Move!
  grab(who) { const { game } = this, s = { x: who.x, z: who.z, r: this.cfg.blast }, damage = this.cfg.damage; game.fx.warn(s, 0.95, 0x9a4dff); game.dangers.push({ s, end: game.clock + 0.95, by: this }); game.after(0.95, () => { if (game.state !== 'playing') return; game.strike(s, damage, { ...s, owner: this }); popUp(game, s, s.r); sfx('root'); }); }
  hurt(damage, how, fromX, fromZ, push = 5) {
    const before = this.hp; super.hurt(damage, how, fromX, fromZ, push / Math.max(0.7, this.size)); this.seen = 1.2; if (this.hp >= before) return;
    if (how === 'sword' && has(this.design, 'thorns')) { const p = this.game.players.find(q => !q.down && Math.hypot(q.x - fromX, q.z - fromZ) < 0.1); if (p && dist(p, this) < this.radius + 1.3) p.hurt(Math.max(1, this.base.damage / 3), this.x, this.z); }
    if (has(this.design, 'rage') && !this.raging && this.state !== 'dying' && this.hp <= this.maxHp / 2) { this.raging = true; this.base.speed *= 1.5; this.cfg.speed = this.base.speed; this.game.fx.text(this.x, 2, this.z, 'GRRR!', 'hurt'); this.game.fx.burst(this.x, 1, this.z, { n: 16, colors: [0xff3b2c, 0xff8a1f], up: 5 }); sfx('bark'); }
  }
  defeat() {
    if (has(this.design, 'undead') && !this.again && this.game.boss?.state !== 'dying') { this.again = true; this.hp = Math.max(1, Math.round(this.maxHp * 0.4)); this.cancel(); this.set('rest'); this.game.fx.text(this.x, 2, this.z, 'Not yet!', 'hurt'); this.game.fx.burst(this.x, 0.3, this.z, { n: 20, colors: [0x5cffd8, 0x5a3f6b], up: 6 }); sfx('howl'); return; }
    this.root.visible = true; const { game } = this, s = { x: this.x, z: this.z, r: 1.7 }, damage = this.base.damage; super.defeat(); if (!has(this.design, 'bang') || game.boss?.state === 'dying') return;
    game.fx.warn(s, 0.9); game.dangers.push({ s, end: game.clock + 0.9 }); game.after(0.9, () => { if (game.state !== 'playing') return; game.strike(s, damage, s); game.fx.explosion(s.x, s.z, s.r); sfx('boom'); game.fx.bump(0.15, s); });
  }
  pose(dt) {
    super.pose(dt); const d = this.cfg.design; wobble(d, this.p, this.walk * 0.4, dt, this.moving);
    if (has(d, 'sneaky') && this.state !== 'dying') { const show = this.state !== 'walk' || this.cold > 0 || this.seen > 0 || !this.target || dist(this, this.target) < 2.8; if (!show && Math.random() < dt * 5) this.game.fx.burst(this.x, 0.4, this.z, { n: 1, colors: [0xb48cff, 0xffffff], speed: 0.6, up: 1.5 }); this.root.visible = show; }
  }
}

export class MyBoss extends Boss {
  constructor(game, d, x, z, room) {
    const scale = bossScale(d), moves = d.attacks.map(a => BOSS_MOVES[a]), hat = d.angry === 'hat', dark = d.angry === 'dark';
    super(game, 'mine', x, z, room, { name: d.name, design: d, colors: [d.color, d.color2], hp: d.health, damage: d.strength, speed: tiles(d.speed), radius: Math.min(1.3, bodyWidth(d) * scale), xp: 100, helpers: game.floor.helpers, phases: d.angry === 'no' ? 1 : 2, change: hat ? [`${d.name} found a hat!`, 'Ho ho... oh no.'] : dark ? [`${d.name} turns dark!`, 'Watch the ground!'] : [`${d.name} is furious!`, 'Watch out!'], fury: hat || dark ? 1.2 : 1.4, moves: [moves, hat ? [BOSS_MOVES.presents, ...moves] : dark ? [BOSS_MOVES.roots, ...moves, BOSS_MOVES.dizzy] : moves] });
  }
  get brain() { const { design } = this.cfg; return design.code?.on ? this.mind ??= new Brain(this, 'boss', design) : null; }
  think(dt) { super.think(dt); if (this.state === 'fight') this.brain?.draw(); }
  *play() { if (this.brain) yield* this.brain.main(); else yield* super.play(); }
  makeModel() { const m = monsterDesign(this.cfg.design, bossScale(this.cfg.design)); m.p.hat.visible = false; return m; }
  nextPhase() { super.nextPhase(); if (this.cfg.design.angry === 'hat') { this.p.hat.visible = true; sfx('bells'); } if (this.cfg.design.angry === 'dark') { this.game.fx.explosion(this.x, this.z, 3, [0x3a2a7a, 0xb48cff, 0x5cffd8]); sfx('howl'); } }
  pose(dt) { super.pose(dt); if (this.state === 'dying') return; const { p, size } = this; this.root.scale.setScalar(size); if (p.wingL) { const f = 0.35 + Math.sin(this.walk * 2.2) * 0.45; p.wingL.rotation.y = -f; p.wingR.rotation.y = f; } wobble(this.cfg.design, p, this.walk * 0.4, dt, this.moving); }
}
export const bossScale = d => d.size / 100 * 1.55;
