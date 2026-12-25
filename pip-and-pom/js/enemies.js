// ---------------------------------------------------------------------------
// enemies.js: the minions. Each one is always in exactly ONE state:
//   sleep -> walk -> windup -> rest -> walk ...
// It sleeps until a player comes into its room, and it never leaves its room.
// ---------------------------------------------------------------------------
import { MINIONS } from './config.js';
import { person } from './models.js';
import { Paint } from './build.js';
import { LEAN } from './player.js';
import { dist, angleTo, turnTo, inside } from '../../game/js/actor.js';
import { sfx } from './audio.js';

const COLORS = { santa: [0xe2273b, 0xffffff], elf: [0x8a4fd1, 0xffc93c], snowman: [0xffffff, 0xbfe4ff], tree: [0x1f9a4c, 0xffc93c] };
const RADIUS = { santa: 0.42, elf: 0.38, snowman: 0.45, tree: 0.48 };

export class Enemy {
  constructor(game, type, x, z, room, cfg = MINIONS[type]) {
    this.game = game; this.type = type; this.cfg = cfg; this.room = room; this.x = x; this.z = z; this.y = 0; this.hp = this.maxHp = cfg.hp; this.size = cfg.size || 1; this.radius = cfg.radius || RADIUS[cfg.family] * this.size;
    const { root, p } = person(type); this.root = root; this.p = p; this.paint = new Paint(root); this.colors = COLORS[cfg.family]; this.angle = 0; this.walk = Math.random() * 6; this.cold = 0; this.pushX = this.pushZ = 0; this.blockWait = 0; this.blocking = 0; this.wait = 0.5 + Math.random();
    this.state = 'sleep'; this.t = 0; this.pose(0);
  }
  set(state) { this.state = state; this.t = 0; }
  // The nearest elf who is in this room and standing up.
  get target() { let best = null; for (const p of this.game.players) if (!p.down && this.game.world.roomAt(p.x, p.z) === this.room && (!best || dist(this, p) < dist(this, best))) best = p; return best; }

  update(dt) {
    this.paint.update(dt);
    if (this.cold > 0) { this.cold -= dt; if (this.warning) this.cancel(); if (this.cold <= 0) this.paint.freeze(false); this.slide(dt); return; }
    this.t += dt; this.wait -= dt; this.blockWait -= dt; this.blocking -= dt; this.moving = false;
    const who = this.target; if (this.state !== 'sleep') this.think(dt, who);
    this.slide(dt); this.stayHome(); this.pose(dt);
  }
  think(dt, who) {
    const { cfg } = this;
    if (this.state === 'rest') { if (this.t > cfg.rest) this.set('walk'); return; }
    if (this.state === 'windup') { if (cfg.brain !== 'spin' && who && this.t < this.time * 0.5 && cfg.brain === 'shoot') this.angle = turnTo(this.angle, angleTo(this, who), dt * 8); if (this.t >= this.time) { this.act(who); this.set('rest'); } return; }
    if (!who) { this.moving = false; return; }
    const d = dist(this, who), far = cfg.brain === 'swing' ? 0.95 + this.radius : cfg.brain === 'spin' ? cfg.blast * 0.75 : 5.2;
    if (cfg.brain === 'swing' || cfg.brain === 'spin') { if (d > far) this.go(angleTo(this, who), cfg.speed, dt); else if (this.wait <= 0) this.windup(who); }
    else { if (d > far) this.go(angleTo(this, who), cfg.speed, dt); else if (d < 2.6) this.go(angleTo(who, this), cfg.speed, dt); else this.angle = turnTo(this.angle, angleTo(this, who), dt * 6); if (d < 7.5 && this.wait <= 0) this.windup(who); }
  }
  go(angle, speed, dt) {
    this.moving = true; this.angle = turnTo(this.angle, angle, dt * 8);
    if (this.sideTime > 0) { this.sideTime -= dt; angle += this.side * 1.4; }                 // go round something
    if (this.game.world.move(this, Math.sin(angle) * speed * dt, Math.cos(angle) * speed * dt) && !(this.sideTime > 0)) { this.side = Math.random() < 0.5 ? -1 : 1; this.sideTime = 0.6; }
  }
  // Show where it will hurt, then wait. The shape on the floor is exactly what hurts.
  windup(who) {
    const { cfg } = this; this.set('windup'); this.time = cfg.windup; this.angle = angleTo(this, who); const reach = this.radius + 0.6;
    if (cfg.brain === 'swing') this.shape = { x: this.x + Math.sin(this.angle) * reach, z: this.z + Math.cos(this.angle) * reach, r: 0.75 * Math.max(0.8, this.size) };
    else if (cfg.brain === 'spin') this.shape = { x: this.x, z: this.z, r: cfg.blast };
    else { this.shape = null; return; }
    this.warning = this.game.fx.warn(this.shape, this.time); this.game.dangers.push({ s: this.shape, end: this.game.clock + this.time, by: this });
  }
  cancel() { this.warning?.remove(); this.warning = null; this.game.dangers = this.game.dangers.filter(d => d.by !== this); if (this.state === 'windup') this.set('rest'); }
  act(who) {
    const { cfg, game } = this; this.warning = null; this.wait = 0.2;
    if (cfg.brain === 'swing') { game.strike(this.shape, cfg.damage, this); sfx('swing'); }
    if (cfg.brain === 'spin') { game.strike(this.shape, cfg.damage, this); sfx('spin'); this.spin = 1; game.fx.burst(this.x, 0.5, this.z, { n: 26, colors: [0x5fae35, 0x9bd35a], speed: 7, up: 2, size: 0.07 }); }
    if (cfg.brain === 'lob' && who) game.items.lob({ from: this, to: who, model: cfg.what, r: cfg.blast, damage: cfg.damage, snow: cfg.snow, ice: cfg.ice, time: 1.15 });
    if (cfg.brain === 'shoot') { const n = cfg.fan || 1; for (let i = 0; i < n; i++) game.items.shoot({ from: this, angle: this.angle + (i - (n - 1) / 2) * 0.5, speed: cfg.shotSpeed, model: cfg.what, damage: cfg.damage, snow: cfg.snow, bounces: cfg.bounces }); }
  }
  hurt(damage, how, fromX, fromZ, push = 5) {
    if (this.state === 'dying' || this.invincible) return;
    if (this.state === 'sleep') this.game.wake(this.room);
    if (how === 'sword' && this.cfg.blocks && this.state === 'walk' && this.blockWait <= 0 && this.cold <= 0 && Math.random() < this.cfg.blocks) { this.blockWait = 2.5; this.blocking = 0.5; sfx('block'); this.game.fx.text(this.x, 1.7, this.z, 'Clonk!', 'ice'); return; }
    damage = Math.round(damage); this.hp -= damage; this.paint.flash(); sfx('hit'); this.game.fx.text(this.x, this.tall || 1.6, this.z, damage, 'dmg'); this.game.fx.burst(this.x, 0.8, this.z, { n: 7, colors: this.colors, speed: 3 });
    if (!this.isBoss) { const a = Math.atan2(this.x - fromX, this.z - fromZ); this.pushX = Math.sin(a) * push; this.pushZ = Math.cos(a) * push; }
    if (this.hp <= 0) this.defeat();
  }
  freeze(seconds) { if (this.state === 'dying' || this.state === 'sleep') return; this.cold = seconds; this.cancel(); this.paint.freeze(true); this.game.fx.text(this.x, 1.9, this.z, 'Brrr!', 'ice'); }
  slide(dt) { if (Math.hypot(this.pushX, this.pushZ) < 0.2) return; this.game.world.move(this, this.pushX * dt, this.pushZ * dt); this.pushX *= 0.84; this.pushZ *= 0.84; this.stayHome(); this.root.position.set(this.x, this.y, this.z); }
  stayHome() { const { room: r, radius: q } = this; this.x = Math.max(r.x0 - 0.5 + q, Math.min(r.x1 + 0.5 - q, this.x)); this.z = Math.max(r.z0 - 0.5 + q, Math.min(r.z1 + 0.5 - q, this.z)); }
  defeat() {
    this.cancel(); this.paint.freeze(false); this.set('dying'); sfx('defeat'); this.game.fx.burst(this.x, 0.6, this.z, { n: 22, colors: [...this.colors, 0xffc93c], speed: 4, up: 5, size: 0.11, life: 0.9 });
    const { root } = this, y = root.rotation.y; this.game.fx.play(root, 0.5, k => { root.rotation.y = y + k * 9; root.position.y = Math.sin(k * 3.1) * 0.9; root.scale.setScalar(this.size * (1 - k * k) + 0.001); });
    this.game.enemyDefeated(this);
    if (this.cfg.splits) { sfx('pop'); for (const s of [-1, 1]) { const at = this.game.world.freeSpot(this.x + s * 0.8, this.z, 0.35), e = this.game.addEnemy(this.cfg.splits, at.x, at.z, this.room); e.set('rest'); e.pushX = s * 4; } }     // two small ones, which never split again
  }
  pose(dt) {
    const { p, root, state, t } = this, wind = state === 'windup' ? Math.min(1, t / this.time) : 0, hit = state === 'rest' && t < 0.25;
    root.position.set(this.x, this.y, this.z); root.rotation.x = LEAN; root.scale.setScalar(this.size); root.rotation.y = turnTo(root.rotation.y, this.angle, dt * 12);
    this.walk += dt * (this.moving ? 10 : 2.3); const s = Math.sin(this.walk), go = this.moving ? 0.6 : 0;
    if (p.legL) { p.legL.rotation.x = s * go; p.legR.rotation.x = -s * go; }
    p.armL.rotation.x = this.blocking > 0 ? -1.5 : -s * go; p.armR.rotation.x = wind ? -2.7 * Math.min(1, wind * 1.7) : hit ? -0.4 : s * go - 0.2;
    p.body.rotation.x = wind ? -0.2 * wind : hit ? 0.35 : 0; p.body.rotation.z = this.moving ? s * 0.08 : 0; p.body.position.y = this.moving ? Math.abs(Math.cos(this.walk)) * 0.08 : 0;
    if (state === 'sleep') { p.body.rotation.x = 0.12 + s * 0.04; p.head.rotation.x = 0.25; p.armL.rotation.x = p.armR.rotation.x = 0; } else p.head.rotation.x = 0;
    if (this.spin > 0) { this.spin -= dt * 2.2; p.body.rotation.y = this.spin * 12; } else p.body.rotation.y = 0;
    if (p.star) p.star.rotation.y += dt * (wind ? 14 : 1.5);
  }
}
export { inside };
