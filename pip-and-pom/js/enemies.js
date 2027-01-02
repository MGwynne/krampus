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
import { taint } from './elements.js';
import { sfx } from './audio.js';

const COLORS = { santa: [0xe2273b, 0xffffff], elf: [0x8a4fd1, 0xffc93c], snowman: [0xffffff, 0xbfe4ff], tree: [0x1f9a4c, 0xffc93c], gift: [0x8c4fd1, 0xffc93c], card: [0xfff6e0, 0xe2273b], thorn: [0x5c4658, 0xb3202f], puff: [0x3d1c30, 0xb3202f], dream: [0xc9bfa6, 0xb3202f] };
const JUMPS = ['pounce', 'roll'], RADIUS = { santa: 0.42, elf: 0.38, snowman: 0.45, tree: 0.48, gift: 0.42, card: 0.4, thorn: 0.4, puff: 0.42, dream: 0.4 };

export const KINDS = {};                                 // the ones that are not like the others: see glitch.js
export class Enemy {
  constructor(game, type, x, z, room, cfg = MINIONS[type]) {
    const m = game.mode; cfg = { ...cfg, hp: Math.round(cfg.hp * m.hp), damage: Math.max(1, Math.round(cfg.damage * m.damage)), speed: cfg.speed * m.speed, windup: cfg.windup * m.windup, rest: cfg.rest * m.rest, xp: Math.round((cfg.xp || 0) * (m.xp || 1)) };      // easy, normal, hard or extreme
    this.game = game; this.type = type; this.cfg = cfg; this.room = room; this.x = x; this.z = z; this.y = 0; this.hp = this.maxHp = cfg.hp; this.size = cfg.size || 1; this.radius = cfg.radius || RADIUS[cfg.family] * this.size;
    const { root, p } = this.makeModel(); this.root = root; this.made = [...root.children]; this.p = p; this.paint = new Paint(root); this.colors = cfg.colors || COLORS[cfg.family]; this.angle = 0; this.walk = Math.random() * 6; this.cold = 0; this.pushX = this.pushZ = 0; this.blockWait = 0; this.blocking = 0; this.wait = 0.5 + Math.random();
    this.state = 'sleep'; this.t = 0; this.pose(0);
  }
  makeModel() { return person(this.type); }
  // The same character with better or simpler shapes, in the middle of the game. Not once a boss has changed: then it keeps what it has.
  remodel() { if (!this.made || this.phase > 1 || ['change', 'dying'].includes(this.state)) return; const { root, p } = this.makeModel(), { ice, sheet, coat } = this.paint, hat = this.p.hat?.visible; this.made.forEach(o => this.root.remove(o)); this.made = [...root.children]; this.root.add(...this.made); this.p = p; if (p.hat) p.hat.visible = hat; this.paint = new Paint(this.root); Object.assign(this.paint, { ice, sheet, coat }); if (ice || sheet || coat) this.paint.show(); this.pose(0); }
  set(state) { this.state = state; this.t = 0; }
  // The nearest elf who is in this room and standing up.
  get target() { let best = null; for (const p of this.game.players) if (!p.down && !(p.hidden > 0) && this.game.world.roomAt(p.x, p.z) === this.room && (!best || dist(this, p) < dist(this, best))) best = p; return best; }

  update(dt) {
    this.paint.update(dt);
    if (this.cold > 0) { this.cold -= dt; if (this.warning || this.state === 'leap') this.cancel(); if (this.cold <= 0) this.paint.freeze(false); this.slide(dt); return; }
    if (this.nap > 0) { this.nap -= dt; if (this.warning || this.state === 'leap') this.cancel(); if (Math.random() < dt * 1.4) this.game.fx.text(this.x, this.tall || 1.7, this.z, 'z', 'ice'); this.slide(dt); return; }                 // fast asleep, from a spell
    this.t += dt; this.wait -= dt; this.blockWait -= dt; this.blocking -= dt; this.moving = false;
    const who = this.target; if (this.state !== 'sleep') this.think(dt, who);
    this.slide(dt); this.stayHome(); this.pose(dt);
  }
  think(dt, who) {
    const { cfg } = this;
    if (this.state === 'leap') {                                                          // in the air, from here to the marked spot
      const k = Math.min(1, this.t / 0.38), l = this.leap; this.y = cfg.brain === 'roll' ? 0 : Math.sin(k * Math.PI) * 1.1; const x = l.x + (l.to.x - l.x) * k, z = l.z + (l.to.z - l.z) * k; if (!this.game.world.blocked(x, z, this.radius * 0.9)) { this.x = x; this.z = z; }
      if (k === 1) { this.y = 0; this.game.strike(this.shape, cfg.damage, this); sfx('land'); this.game.fx.ring(this.x, this.z, cfg.blast || 0.8, 0xffffff); this.game.fx.burst(this.x, 0.1, this.z, { n: 8, colors: this.colors, speed: 3, up: 2 }); this.set('rest'); } return;
    }
    if (this.state === 'rest') { if (this.t > cfg.rest) this.set('walk'); return; }
    if (this.state === 'windup') { if (!JUMPS.includes(cfg.brain) && cfg.brain !== 'spin' && who && this.t < this.time * 0.5 && cfg.brain === 'shoot') this.angle = turnTo(this.angle, angleTo(this, who), dt * 8); if (this.t >= this.time) { this.act(who); this.set(JUMPS.includes(cfg.brain) ? 'leap' : 'rest'); } return; }
    if (!who) { this.moving = false; return; }
    const d = dist(this, who), far = JUMPS.includes(cfg.brain) ? cfg.leap * 0.85 : cfg.brain === 'swing' ? 0.95 + this.radius : cfg.brain === 'spin' ? cfg.blast * 0.75 : 5.2;
    if (['swing', 'spin', 'pounce', 'roll'].includes(cfg.brain)) { if (d > far) this.go(angleTo(this, who), cfg.speed, dt); else if (this.wait <= 0) this.windup(who); }
    else { if (d > far) this.go(angleTo(this, who), cfg.speed, dt); else if (d < 2.6) this.go(angleTo(who, this), cfg.speed, dt); else if (cfg.circles) this.go(angleTo(this, who) + 1.5, cfg.speed * 0.8, dt); else this.angle = turnTo(this.angle, angleTo(this, who), dt * 6); if (d < 7.5 && this.wait <= 0) this.windup(who); }
  }
  go(angle, speed, dt) {
    if (this.slow > this.game.clock || this.sticky > this.game.clock) speed *= 0.5;                                            // next to somebody in a Blizzard Suit, or covered in gravy
    if (this.cfg.lag) {                                                                       // a bad connection: it stands still, and then it is suddenly closer. It is a ghost, so it goes through everything but the outside walls
      this.angle = angle; if ((this.late = (this.late || 0) + dt) < this.cfg.lag) return; this.late = 0; const puff = () => this.game.fx.burst(this.x, 0.8, this.z, { n: 8, colors: this.colors, speed: 2 }); puff(); const who = this.target, far = Math.min(speed * this.cfg.lag, who ? Math.max(0.3, dist(this, who) - 1) : 9) / 6; for (let i = 0; i < 6; i++) this.game.world.move(this, Math.sin(angle) * far, Math.cos(angle) * far, true); puff(); return;
    }
    this.moving = true; this.angle = turnTo(this.angle, angle, dt * 8);
    if (this.sideTime > 0) { this.sideTime -= dt; angle += this.side * 1.4; }                 // go round something
    if (this.game.world.move(this, Math.sin(angle) * speed * dt, Math.cos(angle) * speed * dt) && !(this.sideTime > 0)) { this.side = Math.random() < 0.5 ? -1 : 1; this.sideTime = 0.6; }
  }
  // Show where it will hurt, then wait. The shape on the floor is exactly what hurts.
  windup(who) {
    const { cfg } = this; this.set('windup'); this.time = cfg.windup; this.angle = angleTo(this, who); const reach = this.radius + 0.6;
    if (cfg.brain === 'swing') this.shape = { x: this.x + Math.sin(this.angle) * reach, z: this.z + Math.cos(this.angle) * reach, r: 0.75 * Math.max(0.8, this.size) };
    else if (cfg.brain === 'pounce') { const d = Math.min(dist(this, who), cfg.leap, this.game.world.reach(this.x, this.z, this.angle, this.radius, cfg.leap)); this.shape = { x: this.x + Math.sin(this.angle) * d, z: this.z + Math.cos(this.angle) * d, r: cfg.blast }; }
    else if (cfg.brain === 'roll') { const d = this.game.world.reach(this.x, this.z, this.angle, this.radius, cfg.leap); this.shape = { x: this.x, z: this.z, angle: this.angle, length: d + this.radius, width: 1, to: { x: this.x + Math.sin(this.angle) * d, z: this.z + Math.cos(this.angle) * d } }; }
    else if (cfg.brain === 'spin') this.shape = { x: this.x, z: this.z, r: cfg.blast };
    else { this.shape = null; return; }
    this.warning = this.game.fx.warn(this.shape, this.time); this.game.dangers.push({ s: this.shape, end: this.game.clock + this.time + (JUMPS.includes(cfg.brain) ? 0.38 : 0), by: this });
  }
  cancel() { this.warning?.remove(); this.warning = null; this.game.dangers = this.game.dangers.filter(d => d.by !== this); this.y = 0; if (['windup', 'leap'].includes(this.state)) this.set('rest'); }
  act(who) {
    const { cfg, game } = this; this.warning = null; this.wait = 0.2;
    if (JUMPS.includes(cfg.brain)) { this.leap = { x: this.x, z: this.z, to: this.shape.to || this.shape }; sfx(cfg.family === 'thorn' ? 'bark' : 'dash'); }
    if (cfg.brain === 'swing') { game.strike(this.shape, cfg.damage, this); sfx('swing'); }
    if (cfg.brain === 'spin') { game.strike(this.shape, cfg.damage, this); sfx('spin'); this.spin = 1; game.fx.burst(this.x, 0.5, this.z, { n: 26, colors: [0x5fae35, 0x9bd35a], speed: 7, up: 2, size: 0.07 }); }
    if (cfg.brain === 'lob' && who) for (let i = 0; i <= game.mode.shots; i++) { const a = Math.random() * 6.283, miss = i ? 2 : 0; game.items.lob({ from: this, to: { x: who.x + Math.sin(a) * miss, z: who.z + Math.cos(a) * miss }, model: cfg.what, r: cfg.blast, damage: cfg.damage, snow: cfg.snow, ice: cfg.ice, time: 1.15 }); }
    if (cfg.brain === 'shoot') { const n = (cfg.fan || 1) + game.mode.shots; for (let i = 0; i < n; i++) game.items.shoot({ from: this, angle: this.angle + (i - Math.floor((n - 1) / 2)) * 0.5, speed: cfg.shotSpeed, model: cfg.what, damage: cfg.damage, snow: cfg.snow, bounces: cfg.bounces, dizzy: cfg.dizzy }); }
  }
  hurt(damage, how, fromX, fromZ, push = 5) {
    if (this.state === 'dying' || this.invincible) return;
    if (this.state === 'sleep') this.game.wake(this.room);
    if (how === 'sword' && this.cfg.blocks && this.state === 'walk' && this.blockWait <= 0 && this.cold <= 0 && Math.random() < this.cfg.blocks) { this.blockWait = 2.5; this.blocking = 0.5; sfx('block'); this.game.fx.text(this.x, 1.7, this.z, 'Clonk!', 'ice'); return; }
    this.nap = 0; damage = Math.round(damage); this.hp -= damage; this.game.tally.hit(this, damage, how); this.paint.flash(); sfx('hit'); this.game.fx.text(this.x, this.tall || 1.6, this.z, damage, 'dmg'); this.game.fx.burst(this.x, 0.8, this.z, { n: 7, colors: this.colors, speed: 3 });
    if (!this.isBoss) { const a = Math.atan2(this.x - fromX, this.z - fromZ); this.pushX = Math.sin(a) * push; this.pushZ = Math.cos(a) * push; }
    if (this.hp <= 0) this.defeat(); else taint(this, damage, how);
  }
  freeze(seconds) { if (this.state === 'dying' || this.state === 'sleep') return; this.cold = seconds; this.cancel(); this.paint.freeze(true); this.game.fx.text(this.x, 1.9, this.z, 'Brrr!', 'ice'); }
  doze(seconds, text = 'Zzz...') { if (this.state === 'dying' || this.state === 'sleep') return; this.nap = seconds; this.jig = text !== 'Zzz...'; this.cancel(); this.game.fx.text(this.x, 1.9, this.z, text, 'ice'); }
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
    if (p.legs) p.legs.forEach((l, i) => { l.rotation.x = state === 'leap' ? (i < 2 ? -1.1 : 1.1) : s * go * 1.3 * (i % 3 ? -1 : 1); });
    if (p.wingL) { const flap = state === 'sleep' ? 1.2 : 0.35 + Math.sin(this.walk * 2.2) * (this.cfg.family === 'card' ? 0.3 : 0.5) + wind * 0.4; p.wingL.rotation.y = -flap; p.wingR.rotation.y = flap; }
    if (p.armL) { p.armL.rotation.x = this.blocking > 0 ? -1.5 : -s * go; p.armR.rotation.x = wind ? -2.7 * Math.min(1, wind * 1.7) : hit ? -0.4 : s * go - 0.2; }
    p.body.rotation.x = wind ? -0.2 * wind : hit ? 0.35 : 0; p.body.rotation.z = this.moving ? s * 0.08 : 0; p.body.position.y = this.moving ? Math.abs(Math.cos(this.walk)) * 0.08 : 0;
    if (state === 'sleep') { p.body.rotation.x = 0.12 + s * 0.04; p.head.rotation.x = 0.25; if (p.armL) p.armL.rotation.x = p.armR.rotation.x = 0; } else p.head.rotation.x = 0;
    if (this.type === 'giftHop') { if (state === 'sleep') { p.head.rotation.x = 0; p.body.rotation.x = 0; p.body.position.y = -0.18; } else { p.head.rotation.x = -(wind ? 0.9 * wind : this.moving ? 0.25 + s * 0.2 : 0.2); p.body.position.y = this.moving ? Math.abs(s) * 0.22 : 0; } }      // asleep, it is only a present
    if (p.legs && wind) { p.body.position.y = -0.12 * wind; if (p.jaw) p.jaw.rotation.x = 0.6 * wind; } if (p.tail) p.tail.rotation.z = Math.sin(this.walk * 1.5) * 0.3; if ((this.cfg.floats || ['card', 'dream'].includes(this.cfg.family))) p.body.position.y = 0.12 + Math.sin(this.walk * 0.9) * 0.09;
    if (this.spin > 0) { this.spin -= dt * 2.2; p.body.rotation.y = this.spin * 12; } else p.body.rotation.y = 0;
    if (this.nap > 0 && this.jig) { root.rotation.y += Math.sin(t * 9) * 0.5; root.rotation.z = Math.sin(t * 9) * 0.22; root.position.y += Math.abs(Math.sin(t * 9)) * 0.25; if (p.armL) p.armL.rotation.x = p.armR.rotation.x = -2.6 + Math.sin(t * 18) * 0.4; } else root.rotation.z = 0;      // they have to dance
    if (p.star) p.star.rotation.y += dt * (wind || state === 'leap' ? 14 : 1.5);
  }
}
export { inside };
