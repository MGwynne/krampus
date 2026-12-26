// ---------------------------------------------------------------------------
// enemies.js: ordinary monsters. Each one is always in exactly ONE state:
//
//   appear -> approach -> windup -> attack -> rest -> approach ...
//
// "t" counts how long it has been in that state. In Scratch: one variable
// called "state", one called "timer", and some if-blocks inside a forever loop.
//
// On Hard, creatures are "clever": each kind has one extra trick. A trick always shows
// its own warning first, so it can still be dodged.
// ---------------------------------------------------------------------------
import { ENEMIES } from './config.js';
import { BUILD, mincePie } from './models.js';
import { Flash, dist, angleTo, ahead, turnTo, inside, drawnAngle, lean, view } from './actor.js';
import { sfx } from './audio.js';

const COLORS = { grunt: [0xc67a35, 0xfff6e8], sprite: [0xf0bd6e, 0x5a1f2b], nutcracker: [0xd1202f, 0xf2c795], pudding: [0xe9ac52, 0x5d2f14], turkey: [0xbd6224, 0xfff0dc], gremlin: [0x9bd35a, 0x3b7d28], sproutling: [0x9bd35a, 0x3b7d28] };

export class Enemy {
  constructor(game, type, x, z, cfg = ENEMIES[type]) {
    this.game = game; this.type = type; this.cfg = cfg;
    const grow = 1 + Math.max(0, game.floorIndex - (FIRST_FLOOR[type] ?? 9)) * 0.12;   // old monsters return a little tougher
    this.maxHp = this.hp = Math.round(cfg.hp * grow * game.diff.health); this.damage = cfg.damage;
    const { root, p } = BUILD[type]();
    this.root = root; this.p = p; this.flash = new Flash(root); this.colors = COLORS[type];
    this.x = x; this.z = z; this.y = 0; this.radius = cfg.radius; this.flies = !!cfg.flies;
    this.angle = angleTo(this, game.player); root.rotation.y = this.angle;
    this.walk = Math.random() * 6; this.moving = false; this.side = 0; this.sideTime = 0; this.blockWait = 1; this.blocking = 0;
    this.flank = Math.random() < 0.5 ? -0.7 : 0.7; this.twice = false;     // for clever creatures
    this.warning = null; this.pushX = this.pushZ = 0;
    this.set(cfg.brain === 'ambush' ? 'hidden' : 'appear');
    this.wait = 0.6 + Math.random() * 0.6;
  }
  set(state) { this.state = state; this.t = 0; }
  get alive() { return this.state !== 'defeated'; }
  get clever() { return this.game.diff.clever; }
  get far() { return dist(this, this.game.player); }

  update(dt) {
    this.t += dt; this.moving = false; this.blockWait -= dt; this.blocking -= dt; this.wait -= dt;
    if (this.state === 'appear') { if (this.t > 0.7) this.set('approach'); }
    else BRAINS[this.cfg.brain](this, dt);
    if (this.pushX || this.pushZ) { this.game.room.move(this, this.pushX * dt, this.pushZ * dt, this.flies); this.pushX *= 0.82; this.pushZ *= 0.82; if (Math.hypot(this.pushX, this.pushZ) < 0.2) this.pushX = this.pushZ = 0; }
    this.flash.update(dt); this.pose(dt);
  }

  walkTowards(angle, speed, dt) {
    this.moving = true; this.angle = turnTo(this.angle, angle, dt * 8);
    if (this.sideTime > 0) { this.sideTime -= dt; angle += this.side * 1.5; }       // go round something
    const hit = this.game.room.move(this, Math.sin(angle) * speed * dt, Math.cos(angle) * speed * dt, this.flies);
    if (hit && this.sideTime <= 0) { this.side = Math.random() < 0.5 ? -1 : 1; this.sideTime = 0.55; }
  }

  // Show a warning shape. It takes "time" seconds to fill (longer on Easy).
  warn(shape, time, color) {
    this.shape = shape; this.windupTime = time * this.game.diff.warning;
    this.warning = this.game.fx.warn(shape, this.windupTime, color);
    return this.windupTime;
  }
  // Face the elf, lift the weapon and show where it will land.
  aimSwing(speed = 1) {
    const { cfg } = this; this.angle = angleTo(this, this.game.player); this.set('windup');
    this.warn({ x: this.x + Math.sin(this.angle) * cfg.reach, z: this.z + Math.cos(this.angle) * cfg.reach, r: cfg.hitRadius }, cfg.windup * speed);
  }
  // Clever trick: the elf stepped aside but is still close? Turn and swing once more.
  swingAgainOrRest() {
    this.twice = this.clever && !this.twice && this.far < this.cfg.reach + 1.2;
    if (this.twice) this.aimSwing(0.9); else this.set('rest');
  }
  strike(shape = this.shape, damage = this.damage) {
    this.warning = null;
    const p = this.game.player;
    return inside(shape, p.x, p.z) && p.hurt(damage, this.x, this.z);
  }

  hurt(damage, how, fromX, fromZ) {
    if (!this.alive || this.invincible) return;
    if (this.state === 'hidden') { this.set('reveal'); this.game.fx.text(this.x, 1.3, this.z, 'Surprise!', 'xp'); }
    // Nutcrackers sometimes block the sword, but never while attacking or resting.
    if (how === 'sword' && this.cfg.blocks && this.state === 'approach' && this.blockWait <= 0 && Math.random() < this.cfg.blocks) {
      this.blockWait = 3; this.blocking = 0.45; sfx('block');
      this.game.fx.text(this.x, 1.7, this.z, 'Block!', 'ice'); this.game.fx.burst(this.x, 0.9, this.z, { n: 8, colors: [0xffffff, 0xffe27a], speed: 3, size: 0.05 });
      return;
    }
    damage = Math.round(damage);
    this.hp -= damage;
    this.flash.start(); sfx('hit');
    this.game.fx.text(this.x, (this.tall ?? 1.4), this.z, damage, 'dmg');
    this.game.fx.burst(this.x, 0.7, this.z, { n: 7, colors: this.colors, speed: 3 });
    this.push(fromX, fromZ);
    if (this.hp <= 0) this.defeat(); else this.afterHurt?.();
  }
  push(fromX, fromZ) { const a = Math.atan2(this.x - fromX, this.z - fromZ); this.pushX = Math.sin(a) * 5; this.pushZ = Math.cos(a) * 5; }

  defeat() {
    this.set('defeated'); this.flash.stop(); this.warning?.remove();
    sfx('defeat');
    this.game.fx.burst(this.x, 0.5, this.z, { n: 20, colors: this.colors, speed: 4, up: 4, size: 0.12, life: 0.9 });
    const { root } = this, spin = Math.random() < 0.5 ? -1 : 1;       // tumble, squash and vanish
    this.game.fx.play(root, 0.45, k => { root.rotation.x = lean() - k * 1.1; root.rotation.y += spin * 0.12; root.position.y = Math.sin(k * 3.1) * 0.6; root.scale.setScalar(1 - k * k); });
    this.game.enemyDefeated(this);
  }

  // ------------------------------------------------------------ animation ---
  pose(dt) {
    const { p, root, state, t } = this, wind = state === 'windup' ? Math.min(1, t / (this.windupTime || 1)) : 0;
    root.position.set(this.x, this.y, this.z);
    root.rotation.y = turnTo(root.rotation.y, drawnAngle(this.angle), dt * 12); root.rotation.x = lean();
    if (state === 'appear') root.scale.setScalar(Math.min(1, t / 0.35) * (1 + 0.25 * Math.sin(Math.min(1, t / 0.5) * Math.PI)));
    else root.scale.setScalar(1);
    this.walk += dt * (this.moving ? 9 : 2.2);
    const s = Math.sin(this.walk), amt = this.moving ? 0.6 : 0, hit = state === 'rest' && t < 0.22;
    if (p.legL) { p.legL.rotation.x = s * amt; p.legR.rotation.x = -s * amt; }
    if (p.armL) {
      p.armL.rotation.x = this.blocking > 0 ? -2.1 : -s * amt;
      p.armR.rotation.x = wind ? -2.7 * Math.min(1, wind * 1.6) : hit ? -0.5 : this.blocking > 0 ? -1.9 : s * amt - 0.2;
      p.body.rotation.x = wind ? -0.18 * wind : hit ? 0.35 : 0;
      p.body.position.y = this.moving ? Math.abs(Math.cos(this.walk)) * 0.06 : 0;
      if (p.cape) p.cape.rotation.x = this.moving ? 0.25 + s * 0.08 : 0;
    }
    if (this.type === 'sprite') {
      p.body.position.y = 0.6 + s * 0.09 + wind * 0.2; p.body.rotation.x = wind ? -0.4 * wind : this.moving ? 0.15 : 0;
      const f = Math.sin(performance.now() * 0.035) * 0.6; p.wingL.rotation.z = f; p.wingR.rotation.z = -f;
    }
    if (p.lid) this.posePudding(wind, hit, s);
    if (p.wingL && p.legL) {                                      // turkeys
      const run = state === 'attack';
      p.body.rotation.z = this.moving ? s * 0.12 : 0;
      p.body.rotation.x = wind ? -0.35 * wind : run ? 0.4 : 0;
      p.body.position.y = wind ? Math.abs(Math.sin(t * 16)) * 0.06 : 0;
      if (run) { p.legL.rotation.x = Math.sin(t * 38) * 1.1; p.legR.rotation.x = -p.legL.rotation.x; }
      const flap = this.flap ? Math.sin(t * 26) * 0.9 : wind ? 0.7 + Math.sin(t * 24) * 0.25 : run ? -0.5 : 0.1;
      p.wingL.rotation.z = -flap; p.wingR.rotation.z = flap;
      p.head.rotation.z = state === 'rest' && this.dizzy ? Math.sin(t * 9) * 0.4 : 0;
    }
    if (this.cfg.brain === 'leaper') { const sq = wind ? 1 - wind * 0.3 : 1; root.scale.set(2 - sq, sq, 2 - sq).multiplyScalar(state === 'appear' ? Math.min(1, t / 0.35) : 1); if (state === 'attack') { p.armL.rotation.x = p.armR.rotation.x = -2.4; } }
  }
  posePudding(wind, hit, s) {
    const { p, state, t } = this, asleep = state === 'hidden';
    p.face.visible = p.eyesOpen.visible = !asleep; p.lid.children.forEach(c => { if (c.name === 'tooth') c.visible = !asleep; });
    p.peek.visible = asleep && Math.sin(this.walk * 1.4) > 0.35;            // blink ... blink ...
    p.body.rotation.z = asleep && Math.sin(this.walk * 0.7) > 0.9 ? Math.sin(performance.now() * 0.04) * 0.06 : 0;
    const open = asleep ? 0 : wind ? 0.5 + wind * 0.75 : hit ? 0.1 : state === 'reveal' ? Math.min(1, t * 3) : 0.35 + 0.25 * s;
    p.lid.rotation.x = -open;
  }
}
const FIRST_FLOOR = { grunt: 0, sprite: 0, nutcracker: 1, pudding: 2, turkey: 3, gremlin: 4 };

// ------------------------------------------------------------------ brains ---
const BRAINS = {
  // Walk up to the elf, lift the weapon, swing, have a rest.
  // Clever: come round the side instead of straight on, and swing twice.
  melee(e, dt) {
    const { cfg } = e, player = e.game.player;
    if (e.state === 'approach') {
      e.walkTowards(angleTo(e, player) + (e.clever && e.far > 2 ? e.flank : 0), cfg.speed, dt);
      if (e.far < cfg.reach + 0.45 && e.wait <= 0) e.aimSwing();
    } else if (e.state === 'windup') { if (e.t >= e.windupTime) { e.strike(); sfx('swing'); e.swingAgainOrRest(); } }
    else if (e.t > cfg.rest * e.game.diff.rest) e.set('approach');
  },

  // Keep away, and lob an exploding mince pie at where the elf is standing.
  // Clever: throw a second one at where the elf is running to.
  thrower(e, dt) {
    const { cfg, game } = e, player = game.player, a = angleTo(e, player);
    if (e.state === 'approach') {
      if (e.far < cfg.near) { e.walkTowards(a + Math.PI, cfg.speed, dt); e.angle = a; }
      else if (e.far > cfg.far) e.walkTowards(a, cfg.speed, dt);
      else { e.walkTowards(a + Math.PI / 2, cfg.speed * 0.45, dt); e.angle = a; if (e.wait <= 0) { e.set('windup'); e.windupTime = cfg.windup; } }
    } else if (e.state === 'windup') {
      e.angle = a;
      if (e.t >= e.windupTime) {
        const x = player.x + (Math.random() - 0.5), z = player.z + (Math.random() - 0.5);
        game.lobPie(e.x, 1, e.z, x, z, cfg.blast, e.damage, cfg.fuse * game.diff.warning, mincePie());
        if (e.clever && player.moving) { const to = ahead(player, 1); game.lobPie(e.x, 1, e.z, to.x, to.z, cfg.blast, e.damage, cfg.fuse * game.diff.warning, mincePie()); }
        e.wait = cfg.rest * game.diff.rest + Math.random() * 0.6; e.set('approach');
      }
    }
  },

  // Pretend to be lunch. Then jump out. Clever: bite twice.
  ambush(e, dt) {
    const { cfg } = e, player = e.game.player;
    if (e.state === 'hidden') { if (e.far < cfg.wake) { e.set('reveal'); e.game.fx.text(e.x, 1.4, e.z, '!', 'hurt'); sfx('roar'); } }
    else if (e.state === 'reveal') { e.angle = angleTo(e, player); e.y = Math.sin(Math.min(1, e.t / 0.5) * Math.PI) * 0.6; if (e.t > 0.7) { e.y = 0; e.set('approach'); } }
    else if (e.state === 'approach') {
      const hop = (e.t * 1.9) % 1;                                     // only moves while in the air
      e.y = hop < 0.6 ? Math.sin(hop / 0.6 * Math.PI) * 0.45 : 0;
      if (hop < 0.6) e.walkTowards(angleTo(e, player), cfg.speed * 1.5, dt);
      if (e.far < cfg.reach + 0.5 && e.y < 0.05) { e.y = 0; e.aimSwing(); }
    } else if (e.state === 'windup') { if (e.t >= e.windupTime) { e.strike(); sfx('hit'); e.pushX = Math.sin(e.angle) * 5; e.pushZ = Math.cos(e.angle) * 5; e.swingAgainOrRest(); } }
    else if (e.t > cfg.rest * e.game.diff.rest) e.set('approach');
  },

  // Shuffle about, aim, then run in a dead straight line.
  // Clever: turn round at the end and charge once more before getting dizzy.
  charger(e, dt) {
    const { cfg, game } = e, player = game.player;
    if (e.state === 'approach') {
      e.walkTowards(angleTo(e, player), cfg.speed, dt);
      if (e.wait <= 0 && e.far < 8) {
        e.angle = angleTo(e, player); e.set('windup');
        e.run = Math.min(9, game.room.reach(e.x, e.z, e.angle, e.radius));
        e.warn({ x: e.x, z: e.z, angle: e.angle, length: e.run + e.radius, width: cfg.chargeWidth }, cfg.windup);
      }
    } else if (e.state === 'windup') { if (e.t >= e.windupTime) { e.warning = null; e.hitOnce = false; e.set('attack'); sfx('swing'); } }
    else if (e.state === 'attack') {
      const step = cfg.chargeSpeed * dt, stuck = game.room.move(e, Math.sin(e.angle) * step, Math.cos(e.angle) * step);
      e.run -= step;
      if (!e.hitOnce && e.far < e.radius + player.radius + 0.12) e.hitOnce = player.hurt(e.damage, e.x, e.z);
      if (e.run <= 0 || stuck) { e.twice = e.clever && !e.twice; e.dizzy = !e.twice; e.wait = 0; e.set(e.twice ? 'approach' : 'rest'); sfx('thump'); game.fx.burst(e.x, 0.3, e.z, { n: 10, colors: [0xffffff, 0xffe27a] }); }
    } else if (e.t > cfg.rest * game.diff.rest) { e.dizzy = false; e.wait = 0.7 + Math.random(); e.set('approach'); }
  },

  // Scamper in a zigzag, crouch, leap and scratch.
  // Clever: leap at where the elf is running to, not where it is.
  leaper(e, dt) {
    const { cfg } = e, player = e.game.player;
    if (e.state === 'approach') {
      if (!(e.zigTime > 0)) { e.zigTime = 0.35 + Math.random() * 0.5; e.zig = (Math.random() - 0.5) * 2; }
      e.zigTime -= dt;
      e.walkTowards(angleTo(e, player) + e.zig, cfg.speed, dt);
      if (e.far < cfg.leap && e.wait <= 0) {
        const to = e.clever ? ahead(player, 0.4) : player, a = angleTo(e, to), d = Math.min(dist(e, to), e.game.room.reach(e.x, e.z, a, e.radius));
        e.angle = a; e.fromX = e.x; e.fromZ = e.z; e.toX = e.x + Math.sin(a) * d; e.toZ = e.z + Math.cos(a) * d;
        e.set('windup'); e.warn({ x: e.toX, z: e.toZ, r: cfg.hitRadius }, cfg.windup + 0.25);
      }
    } else if (e.state === 'windup') { if (e.t >= e.windupTime - 0.25) e.set('attack'); }
    else if (e.state === 'attack') {
      const k = Math.min(1, e.t / 0.25);
      e.x = e.fromX + (e.toX - e.fromX) * k; e.z = e.fromZ + (e.toZ - e.fromZ) * k; e.y = Math.sin(k * Math.PI) * 0.8;
      if (k === 1) { e.y = 0; e.strike(); sfx('swing'); e.wait = 0.4; e.set('rest'); }
    } else if (e.t > cfg.rest * e.game.diff.rest) e.set('approach');
  },
};
