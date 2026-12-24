// ---------------------------------------------------------------------------
// bosses.js: each boss is a script that reads from top to bottom, just like a
// Scratch script: walk, show a warning, wait, hit, rest, repeat.
// "yield* wait(b, 1)" means the same as Scratch's "wait 1 seconds".
// "do { ... } while (again(b))" does an attack once, or on Hard sometimes twice.
// ---------------------------------------------------------------------------
import * as T from '../lib/three.module.js';
import { BOSSES } from './config.js';
import { Flash } from './actor.js';
import { Enemy } from './enemies.js';
import { angleTo, ahead, pick, turnTo } from './actor.js';
import { add, pivot, mat } from './models.js';
import { sfx } from './audio.js';

const COLORS = { king: [0xc67a35, 0xfff6e8, 0xe2273b], general: [0x24439c, 0xf2c795, 0xffc93c], mimic: [0xe9ac52, 0x5d2f14, 0xd08a35], terror: [0xf0a03c, 0xd9542b, 0xfff0dc], krampus: [0x3d2b38, 0xc81e2e, 0x120a10] };

export class Boss extends Enemy {
  constructor(game, type, x, z) {
    super(game, type, x, z, { ...BOSSES[type], damage: 0, brain: 'boss' });
    this.isBoss = true; this.colors = COLORS[type]; this.tall = 2.8; this.angle = 0; this.act = 'idle'; this.phase = 1; this.forms = type === 'krampus' ? game.diff.krampus : 1;
    this.set(type === 'mimic' ? 'hidden' : 'intro');
    this.script = null;
  }
  update(dt) {
    this.dt = dt; this.t += dt; this.moving = false;
    if (this.state === 'dying') { if (this.script.next().done) { this.set('defeated'); this.game.bossDefeated(this); } return; }
    if (this.state === 'hidden') { if (this.far < 4) this.wake(); }
    else if (this.state === 'intro') { if (this.t > 1.8) { this.set('fight'); this.script = SCRIPTS[this.type](this); } }
    else this.script.next();
    this.flash.update(dt); this.poseBoss(dt);
  }
  wake() { this.set('intro'); this.t = 0.6; sfx('roar'); this.game.fx.bump(0.2); this.game.bossIntro(this); }
  push() { /* bosses are too heavy to shove */ }

  hurt(damage, how, x, z) {
    if (this.state === 'dying' || this.invincible) return;
    if (this.state === 'hidden') this.wake();
    super.hurt(damage, how, x, z);
  }
  afterHurt() {
    if (this.clever && this.cfg.helper && !this.helped && this.hp <= this.maxHp / 2) {       // Hard: call for help, once
      this.helped = true; this.game.fx.text(this.x, 3.2, this.z, 'Help me!', 'xp');
      for (const s of [-1, 1]) this.game.addEnemy(this.cfg.helper, s * 6, -3.5);
    }
    const next = this.maxHp * (1 - this.phase / this.forms);                             // two forms change at half health; three at 2/3 and 1/3
    if (this.phase < this.forms && this.hp <= next) {                                    // only Krampus has more than one form
      this.hp = Math.round(next); this.phase++; this.invincible = true; this.warning?.remove(); this.y = 0; this.script = enrage(this);
    }
  }
  defeat() {
    this.hp = 0; this.set('dying'); this.flash.stop(); this.warning?.remove(); this.y = 0;
    this.game.bossFalling(this);
    sfx('bossDown'); this.script = DEATHS[this.type](this);
  }

  // act is the name of what the boss is doing; it only changes how it looks.
  poseBoss(dt) {
    const real = this.state, { p } = this, { act } = this;
    this.state = real === 'hidden' ? 'hidden' : act === 'windup' ? 'windup' : act === 'charge' ? 'attack' : act === 'rest' || act === 'hit' ? 'rest' : 'approach';
    const t = this.t; this.t = this.actT = (this.actT || 0) + dt;
    this.flap = act === 'flap';
    this.pose(dt); this.t = t; this.state = real;
    if (act === 'spin') this.root.rotation.y += dt * 16;
    if (p.armL && (act === 'roar' || act === 'cast' || real === 'intro')) { const up = Math.sin(this.actT * 20) * 0.08; p.armL.rotation.x = p.armR.rotation.x = -2.5 + up; p.body.rotation.x = -0.15; }
    if (p.armL && act === 'charge') { p.armL.rotation.x = p.armR.rotation.x = -1.4; p.body.rotation.x = 0.35; p.legL.rotation.x = Math.sin(this.actT * 24); p.legR.rotation.x = -p.legL.rotation.x; }
    if (p.whip) p.whip.rotation.x = act === 'hit' || act === 'spin' ? 0.5 : act === 'windup' ? 0.2 : 1.1 + Math.sin(this.actT * 3) * 0.08;
    if (p.tongue && p.whip) p.tongue.rotation.z = Math.sin(performance.now() * 0.005) * 0.2;
  }
  doing(act) { this.act = act; this.actT = 0; }
}

// ------------------------------------------------- building blocks for scripts ---
function* wait(b, seconds) { let t = 0; while (t < seconds) { t += b.dt; yield; } }
function* rest(b, seconds, act = 'rest') { b.doing(act); yield* wait(b, seconds * b.game.diff.rest); b.dizzy = false; b.doing('idle'); }
function* walk(b, near, seconds, speed = b.cfg.speed) {
  b.doing('walk'); let t = 0;
  while (t < seconds && b.far > near) { t += b.dt; b.walkTowards(angleTo(b, b.game.player), speed, b.dt); yield; }
}
function* turn(b, seconds = 0.25) { let t = 0; while (t < seconds) { t += b.dt; b.angle = turnTo(b.angle, angleTo(b, b.game.player), b.dt * 12); yield; } b.angle = angleTo(b, b.game.player); }
// Warn, wait, then hit everything inside the shape.
function* attack(b, shape, seconds, damage, o = {}) {
  b.doing('windup'); yield* wait(b, b.warn(shape, seconds));
  b.doing(o.act || 'hit'); b.strike(shape, damage); sfx(o.sound || 'thump'); b.game.fx.bump(o.bump ?? 0.12);
  if (shape.r && !shape.half) b.game.fx.ring(shape.x, shape.z, shape.r, o.color || 0xffffff);
}
function* charge(b, damage, speed, windup, width) {
  yield* turn(b);
  const len = b.game.room.reach(b.x, b.z, b.angle, b.radius);
  b.doing('windup'); yield* wait(b, b.warn({ x: b.x, z: b.z, angle: b.angle, length: len + b.radius, width }, windup)); b.warning = null;
  b.doing('charge'); sfx('roar');
  let left = len, hit = false;
  while (left > 0) {
    const step = speed * b.dt; left -= step;
    if (b.game.room.move(b, Math.sin(b.angle) * step, Math.cos(b.angle) * step)) left = 0;
    if (!hit && b.far < b.radius + 0.4) hit = b.game.player.hurt(damage, b.x, b.z);
    if (Math.random() < 0.5) b.game.fx.burst(b.x, 0.1, b.z, { n: 2, colors: [0xffffff, 0xcccccc], speed: 1.5, up: 1.5 });
    yield;
  }
  sfx('thump'); b.game.fx.bump(0.25); b.dizzy = true;
  b.game.fx.text(b.x, 3, b.z, 'dizzy!', 'xp');
}
const front = (b, d) => ({ x: b.x + Math.sin(b.angle) * d, z: b.z + Math.cos(b.angle) * d });
function fan(b, count, gap, speed, damage, make, trail) {
  for (let i = 0; i < count; i++) {
    const a = b.angle + (i - (count - 1) / 2) * gap, at = front(b, b.radius);
    b.game.items.shoot({ x: at.x, z: at.z, vx: Math.sin(a) * speed, vz: Math.cos(a) * speed, r: 0.26, damage, obj: make(), trail, tumble: true });
  }
}
// On Hard, half of all attacks are followed by a second one (never a third).
function again(b) { b.twice = b.clever && !b.twice && Math.random() < 0.5; return b.twice; }
// Several warnings at once, which all land together.
function* attackAll(b, shapes, seconds, damage, sound = 'ice') {
  const time = seconds * b.game.diff.warning; b.doing('cast'); b.windupTime = time; shapes.forEach(s => b.game.fx.warn(s, time)); yield* wait(b, time);
  b.doing('hit'); sfx(sound); b.game.fx.bump(0.25);
  for (const s of shapes) { b.strike(s, damage); if (s.length) for (let d = 1; d < s.length; d += 1.1) b.game.fx.burst(s.x + Math.sin(s.angle) * d, 0.3, s.z + Math.cos(s.angle) * d, { n: 3, colors: ICY, speed: 2, up: 5 }); else b.game.fx.ring(s.x, s.z, s.r, 0xbfeaff); }
}
const ICY = [0xffffff, 0xbfeaff, 0x5cc8ff];
// Pick an attack, but not the same one twice in a row.
function next(b, list) { const c = list.filter(x => x !== b.last); return b.last = pick(c.length ? c : list); }

const cookie = () => { const g = new T.Group(); add(g, 'cyl', [0.24, 0.24, 0.09, 16], 0xc67a35); add(g, 'tor', [0.19, 0.025], 0xfff6e8, [0, 0.05, 0], { rot: [1.57, 0, 0] }); add(g, 'sph', [0.05, 8], 0xe2273b, [0, 0.06, 0]); return g; };
const feather = () => { const g = new T.Group(); add(g, 'cap', [0.09, 0.42], 0xf0a03c, [0, 0, 0], { rot: [1.57, 0, 0], scale: [1, 1, 0.4], glow: 0.2 }); return g; };
export const darkBolt = () => { const g = new T.Group(); add(g, 'gem', [0.24], 0xff2b45, [0, 0, 0], { glow: 1.2 }); add(g, 'sph', [0.34, 12], 0x6b0f5e, [0, 0, 0], { opacity: 0.45 }); return g; };
const gravy = () => { const g = new T.Group(); add(g, 'sph', [0.27, 12], 0x7a3f1a, [0, 0, 0], { glow: 0.1 }); return g; };

// ------------------------------------------------------------- boss scripts ---
const SCRIPTS = {
  *king(b) {
    while (true) {
      yield* walk(b, 2.2, 2.2);
      const move = b.far < 2.8 ? next(b, ['fist', 'stomp', 'fist']) : next(b, ['throw', 'fist']);
      yield* turn(b);
      if (move === 'fist') { do { yield* turn(b); yield* attack(b, { ...front(b, 1.7), r: 1.35 }, 0.8, 11); } while (again(b)); yield* rest(b, 1.1); }
      else if (move === 'stomp') { yield* attack(b, { x: b.x, z: b.z, r: 2.5 }, 1.05, 12, { bump: 0.3 }); yield* rest(b, 1.4); }
      else { b.doing('cast'); yield* wait(b, 0.7 * b.game.diff.warning); fan(b, b.clever ? 5 : 3, 0.36, 5.5, 8, cookie, [0xc67a35, 0xfff6e8]); sfx('throw'); yield* rest(b, 1.0); }
    }
  },

  *general(b) {
    let calls = 0;
    while (true) {
      yield* walk(b, 2.3, 1.8);
      if (calls < 2 && b.hp < b.maxHp * (calls ? 0.35 : 0.7) && b.game.enemies.length === 1) {       // at most two calls for help
        calls++; b.doing('cast'); sfx('intro'); b.game.fx.text(b.x, 3.2, b.z, 'Soldiers! To me!', 'xp');
        yield* wait(b, 0.8);
        for (const s of b.clever ? [-1, 0, 1] : [-1, 1]) b.game.addEnemy('nutcracker', s * 6, -3.5);
        yield* rest(b, 1); continue;
      }
      const move = b.far < 2.9 ? next(b, ['sweep', 'sweep2', 'charge']) : next(b, ['charge', 'step']);
      if (move === 'charge') { do yield* charge(b, 13, 11, 1.0, 1.7); while (again(b)); yield* rest(b, 1.7); }
      else if (move.startsWith('sweep')) { do { yield* turn(b); yield* attack(b, { x: b.x, z: b.z, angle: b.angle, r: 3.1, half: 1.15 }, 0.85, 12, { sound: 'swing' }); } while (again(b)); yield* rest(b, 1.1); }
      else yield* walk(b, 2.5, 1.2);
    }
  },

  *mimic(b) {
    while (true) {
      let t = 0; b.doing('walk');                                 // hops towards you
      while (t < 1.5 && b.far > 2.4) { t += b.dt; const hop = (t * 1.6) % 1; b.y = hop < 0.6 ? Math.sin(hop / 0.6 * Math.PI) * 0.7 : 0; if (hop < 0.6) b.walkTowards(angleTo(b, b.game.player), 2.8, b.dt); yield; }
      b.y = 0;
      const move = next(b, b.far < 5.5 ? ['bite', 'gravy', 'bite2'] : ['gravy', 'gravy2']);
      yield* turn(b);
      if (move.startsWith('bite')) {
        const d = Math.min(3.4, b.game.room.reach(b.x, b.z, b.angle, b.radius)), sx = b.x, sz = b.z, to = front(b, d);
        b.doing('windup'); yield* wait(b, b.warn({ x: sx, z: sz, angle: b.angle, length: d + 1.3, width: 2.2 }, 0.95));
        b.doing('charge'); const shape = b.shape; let k = 0;
        while (k < 1) { k = Math.min(1, k + b.dt / 0.22); b.x = sx + (to.x - sx) * k; b.z = sz + (to.z - sz) * k; b.y = Math.sin(k * Math.PI) * 0.8; yield; }
        b.y = 0; b.strike(shape, 14); sfx('thump'); b.game.fx.bump(0.25); yield* rest(b, 1.5);
      } else {
        b.doing('windup'); b.windupTime = 0.5; yield* wait(b, 0.5);
        for (let i = 0; i < (b.clever ? 6 : 4); i++) {
          const pl = b.clever && i % 2 ? ahead(b.game.player, 0.8) : b.game.player, off = i ? 2.1 : 0, a = i * 2.1 + Math.random();
          b.game.lobPie(b.x, 1.8, b.z, pl.x + Math.sin(a) * off, pl.z + Math.cos(a) * off, 1.15, 11, 0.6 * b.game.diff.warning, gravy(), [0x7a3f1a, 0x9a5a1e, 0xd08a35]);
          sfx('throw'); yield* wait(b, 0.18);
        }
        yield* rest(b, 1.5);
      }
    }
  },

  *terror(b) {
    while (true) {
      yield* walk(b, 2.6, 1.3);
      const move = next(b, b.far < 2.8 ? ['peck', 'charge', 'gust'] : ['charge', 'gust', 'charge2']);
      if (move.startsWith('charge')) { do yield* charge(b, 16, 12, 1.0, 2.1); while (again(b)); yield* rest(b, 1.8); }
      else if (move === 'peck') { do { yield* turn(b); yield* attack(b, { ...front(b, 1.9), r: 1.3 }, 0.7, 13); } while (again(b)); yield* rest(b, 1); }
      else {
        yield* turn(b); b.doing('flap'); sfx('swing');
        yield* wait(b, 0.85 * b.game.diff.warning);
        for (let i = 0; i < (b.clever ? 3 : 2); i++) { yield* turn(b, 0.1); fan(b, 5 - i, 0.34, 6, 10, feather, [0xf0a03c, 0xfff0dc]); sfx('throw'); yield* wait(b, 0.6); }
        yield* rest(b, 1.1);
      }
    }
  },

  *krampus(b) {                                                    // phase 1: the Chain Beast
    while (true) {
      yield* walk(b, 2.6, 1.8);
      const move = next(b, b.far < 3.4 ? ['swing', 'spin', 'charge'] : ['charge', 'swing']);
      if (move === 'swing') { do { yield* turn(b); yield* attack(b, { x: b.x, z: b.z, angle: b.angle, r: 3.7, half: 0.95 }, 0.9, 14, { sound: 'swing' }); } while (again(b)); yield* rest(b, 1.2); }
      else if (move === 'spin') { yield* attack(b, { x: b.x, z: b.z, r: 2.9 }, 1.1, 14, { act: 'spin', bump: 0.2 }); yield* wait(b, 0.35); yield* rest(b, 1.5); }
      else { do yield* charge(b, 16, 12, 1.0, 1.9); while (again(b)); yield* rest(b, 1.7); }
    }
  },
};

const FORMS = {
  2: { title: 'The Dark Lord',   shout: 'Krampus is ENRAGED!',    text: 'The Dark Lord awakens',              aura: [0x8a1fa0, 0xff2b45], script: b => darkLord(b) },
  3: { title: 'The Winter King', shout: 'Krampus turns to ICE!',  text: 'Beware the Winter King',             aura: [0xffffff, 0x5cc8ff], script: b => winterKing(b) },
};
function* enrage(b) {
  b.invincible = true; b.doing('roar'); b.game.items.clear();
  const form = FORMS[b.phase]; b.game.hud.bossTitle(form.title); b.game.hud.banner(form.shout, form.text); sfx('roar');
  for (let i = 0; i < 8; i++) {
    b.game.fx.bump(0.25); b.game.fx.ring(b.x, b.z, 2 + i * 0.6, form.aura[i % 2], 0.5);
    b.game.fx.burst(b.x, 1.5, b.z, { n: 14, colors: form.aura, speed: 5, up: 5, size: 0.14, life: 0.9 });
    yield* wait(b, 0.28);
  }
  if (b.aura) b.root.remove(b.aura);
  if (b.phase === 3) freezeOver(b);
  b.aura = pivot(b.root); for (let i = 0; i < 9; i++) add(b.aura, 'cone', [0.16, 0.7, 6], form.aura[i % 2], [Math.sin(i * 0.698) * 1.15, 0.3, Math.cos(i * 0.698) * 1.15], { glow: 1.1, opacity: 0.75 });
  b.invincible = false; b.doing('idle');
  yield* form.script(b);
}
// The last form: fur turns to ice, crystals grow out of his shoulders, and the floor freezes.
function freezeOver(b) {
  const NEW = { 0x3d2b38: 0x3f7fb5, 0x573d4f: 0x8fd0f0, 0xc81e2e: 0xffffff, 0x9c4a45: 0xbfe3f5 };
  b.flash.stop(); b.root.traverse(m => { const c = m.isMesh && !m.userData.outline && NEW[m.material.color.getHex()]; if (c) m.material = mat(c); });
  for (const [x, y, s, r] of [[-0.42, 1.42, 1, 0.5], [0.42, 1.42, 1, -0.5], [-0.24, 1.5, 0.7, 0.15], [0.24, 1.5, 0.7, -0.15]]) add(b.p.body, 'cone', [0.13, 0.62, 6], 0xe4f7ff, [x, y, -0.12], { rot: [-0.3, 0, r], scale: [s, s, s], glow: 0.3 });
  b.flash = new Flash(b.root); b.colors = ICY; b.game.hazards?.freeze(3);
}
function* darkLord(b) {                                             // phase 2
  while (true) {
    yield* walk(b, 2.6, 1.4, 2.1);
    const move = next(b, b.far < 3 ? ['claw', 'blast', 'bolts'] : ['bolts', 'blast', 'charge']);
    if (move === 'claw') { do { yield* turn(b); yield* attack(b, { x: b.x, z: b.z, angle: b.angle, r: 3.1, half: 1.1 }, 0.75, 16, { sound: 'swing' }); } while (again(b)); yield* rest(b, 1.1); }
    else if (move === 'charge') { do yield* charge(b, 17, 13, 0.95, 1.9); while (again(b)); yield* rest(b, 1.6); }
    else if (move === 'bolts') {
      b.doing('cast');
      for (let i = 0; i < 3; i++) { yield* turn(b, 0.55 * b.game.diff.warning); fan(b, i === 2 ? 3 : 1, 0.4, 6.5, 12, darkBolt, [0xff2b45, 0x6b0f5e]); sfx('magic'); }
      yield* rest(b, 1.4);
    } else {
      b.doing('cast'); sfx('magic');
      for (let i = 0; i < 5; i++) {
        const pl = b.clever && i % 2 ? ahead(b.game.player, 0.8) : b.game.player, x = pl.x + (i ? (Math.random() - 0.5) * 3 : 0), z = pl.z + (i ? (Math.random() - 0.5) * 3 : 0);
        b.game.groundBlast(x, z, 1.25, 14, 1.05 * b.game.diff.warning); yield* wait(b, 0.32);
      }
      yield* wait(b, 0.6); yield* rest(b, 1.4);
    }
  }
}

function* winterKing(b) {                                           // form 3: Extreme only
  while (true) {
    yield* walk(b, 2.6, 1.0, 2.2);
    const move = next(b, b.far < 3 ? ['star', 'claw', 'vanish'] : ['star', 'spikes', 'vanish', 'charge']);
    if (move === 'star') {                                          // a + of ice, then an x: stand in the gaps
      for (const turned of [0, Math.PI / 4]) yield* attackAll(b, [0, 1, 2, 3].map(i => { const a = turned + i * Math.PI / 2; return { x: b.x, z: b.z, angle: a, length: b.game.room.reach(b.x, b.z, a, 0.2), width: 1.3 }; }), 1.15, 15);
      yield* rest(b, 1.8);
    } else if (move === 'spikes') {                                 // spikes march towards you in three lines
      yield* turn(b); b.doing('cast'); sfx('ice');
      for (let i = 1; i <= 6; i++) { for (const k of [-0.5, 0, 0.5]) { const a = b.angle + k, x = b.x + Math.sin(a) * i * 1.7, z = b.z + Math.cos(a) * i * 1.7; if (!b.game.room.blocked(x, z, 0.2)) b.game.groundBlast(x, z, 0.85, 14, 1.0 * b.game.diff.warning, 0x2f9bff, ICY); } yield* wait(b, 0.16); }
      yield* wait(b, 0.8); yield* rest(b, 1.7);
    } else if (move === 'vanish') {                                 // gone! ... and then he lands on the warning
      b.invincible = true; b.root.visible = false; const size = b.radius; b.radius = 0; sfx('magic'); b.game.fx.burst(b.x, 1.2, b.z, { n: 40, colors: ICY, speed: 5, up: 4 });
      const p = b.game.player, to = b.game.room.freeSpot(p.x, p.z, size); yield* attackAll(b, [{ ...to, r: 2 }], 1.3, 16, 'boom');
      Object.assign(b, { x: to.x, z: to.z, radius: size, invincible: false }); b.root.visible = true; b.game.fx.burst(b.x, 0.6, b.z, { n: 40, colors: ICY, speed: 6, up: 5 }); yield* rest(b, 1.7);
    } else if (move === 'claw') { do { yield* turn(b); yield* attack(b, { x: b.x, z: b.z, angle: b.angle, r: 3.1, half: 1.1 }, 0.85, 15, { sound: 'swing' }); } while (again(b)); yield* rest(b, 1.4); }
    else { do yield* charge(b, 16, 13, 1.0, 1.9); while (again(b)); yield* rest(b, 1.8); }
  }
}

// ---------------------------------------------------------- death animations ---
// Break a model into its pieces and let them fall.
function shatter(b, o = {}) {
  const { speed = 3, up = 4, life = 2.4, only } = o, g = new T.Group(), list = [];
  b.game.scene.add(g);
  (only || b.root).updateMatrixWorld(true);
  (only || b.root).traverse(m => { if (m.isMesh && !m.userData.outline) list.push(m); });
  const bits = list.map(m => { g.attach(m); const a = Math.random() * 6.28, s = Math.random() * speed; return { m, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: up * (0.3 + Math.random()), r: (Math.random() - 0.5) * 9, y0: 0.08 + Math.random() * 0.1, size: m.scale.clone() }; });
  b.game.fx.play(g, life, (k, dt = 0.016) => {
    for (const q of bits) {
      q.vy -= 12 * dt; q.m.position.x += q.vx * dt; q.m.position.y += q.vy * dt; q.m.position.z += q.vz * dt;
      if (q.m.position.y < q.y0) { q.m.position.y = q.y0; q.vy *= -0.3; q.vx *= 0.75; q.vz *= 0.75; q.r *= 0.7; }
      q.m.rotation.x += q.r * dt; q.m.rotation.z += q.r * dt * 0.7;
      if (k > 0.8) q.m.scale.copy(q.size).multiplyScalar(Math.max(0.001, (1 - k) / 0.2));
    }
  });
}
function puddle(b, color, r, time = 6) {
  const m = new T.Mesh(new T.CircleGeometry(1, 30), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(b.x, 0.025, b.z);
  b.game.fx.play(m, time, k => { m.scale.setScalar(r * Math.min(1, k * 5)); m.material.opacity = 0.85 * Math.min(1, (1 - k) * 4); });
}
const DEATHS = {
  *king(b) {                                                        // cracks appear, then he crumbles
    const { body } = b.p;
    for (let i = 0; i < 7; i++) {
      add(i % 2 ? b.p.head : body, 'box', [0.03, 0.26, 0.02, 0.008], 0x3a1c08, [(Math.random() - 0.5) * 0.4, i % 2 ? 0 : 0.5 + Math.random() * 0.15, i % 2 ? 0.215 : 0.14], { rot: [0, 0, Math.random() * 3] });
      b.game.fx.burst(b.x, 1.4, b.z, { n: 5, colors: b.colors, speed: 2 }); sfx('hit');
      let t = 0; while (t < 0.17) { t += b.dt; b.root.position.x = b.x + (Math.random() - 0.5) * 0.12; yield; }
    }
    shatter(b, { speed: 3.5, up: 3 }); sfx('boom'); b.game.fx.bump(0.3);
    b.game.fx.burst(b.x, 0.8, b.z, { n: 70, colors: b.colors, speed: 5, up: 5, size: 0.17, life: 1.6 });
    puddle(b, 0xfff6e8, 1.7); yield* wait(b, 1.6);
  },
  *general(b) {                                                     // falls apart limb by limb; the crown rolls away
    const { p } = b;
    for (const part of [p.armL, p.armR, p.legL]) { shatter(b, { only: part, speed: 2.5, up: 3 }); sfx('block'); b.game.fx.bump(0.1); yield* wait(b, 0.38); b.root.rotation.z += 0.12; }
    const { crown } = p; b.game.scene.attach(crown);
    const a = angleTo(b, { x: 0, z: 1 }), cx = crown.position.x, cz = crown.position.z, cy = crown.position.y;
    b.game.fx.play(crown, 3.2, k => { const d = Math.min(1, k * 1.6), e = 1 - (1 - d) ** 2; crown.position.set(cx + Math.sin(a) * e * 3.6, Math.max(0.42, cy - k * k * 90), cz + Math.cos(a) * e * 3.6); crown.rotation.set(1.57, 0, e * 14); });
    shatter(b, { speed: 3, up: 3.5 }); sfx('boom'); b.game.fx.burst(b.x, 1, b.z, { n: 45, colors: b.colors, speed: 5, up: 4, size: 0.14, life: 1.3 });
    yield* wait(b, 1.8);
  },
  *mimic(b) {                                                       // deflates like a sad balloon
    puddle(b, 0x5d2f14, 2.9, 7); b.p.lid.rotation.x = -1.2;
    let t = 0;
    while (t < 1.9) {
      t += b.dt; const k = Math.min(1, t / 1.9), w = Math.sin(t * 30) * 0.08 * (1 - k);
      b.root.scale.set(1 + k * 0.7 + w, Math.max(0.03, 1 - k), 1 + k * 0.7 - w); b.root.rotation.y += b.dt * (1 - k) * 9;
      if (Math.random() < 0.5) b.game.fx.burst(b.x, 1.2 * (1 - k), b.z, { n: 3, colors: b.colors, speed: 4, up: 3, size: 0.12 });
      yield;
    }
    b.game.fx.burst(b.x, 0.2, b.z, { n: 40, colors: b.colors, speed: 4, up: 3, size: 0.13, life: 1.2 }); b.game.scene.remove(b.root); yield* wait(b, 0.7);
  },
  *terror(b) {                                                      // spins, loses its feathers, falls in a heap
    let t = 0;
    while (t < 1.7) { t += b.dt; b.root.rotation.y += b.dt * (6 + t * 13); b.root.position.y = Math.sin(Math.min(1, t / 1.7) * Math.PI) * 1.2; if (Math.random() < 0.7) b.game.fx.burst(b.x, 1.6, b.z, { n: 4, colors: [0xe2273b, 0xf0a03c, 0x2fae55, 0xfff0dc], speed: 5, up: 4, size: 0.17, grav: 4, life: 1.4 }); yield; }
    sfx('thump'); b.game.fx.bump(0.35); b.root.position.y = 0; t = 0;
    while (t < 1.6) { t += b.dt; const k = Math.min(1, t / 0.3); b.root.rotation.x = -0.5 - k * 1.15; b.root.position.y = 0.75 * k; b.p.legL.rotation.x = Math.sin(t * 20) * Math.max(0, 1 - t); b.p.legR.rotation.x = -b.p.legL.rotation.x; yield; }
    b.game.fx.burst(b.x, 0.8, b.z, { n: 40, colors: b.colors, speed: 4, up: 4, size: 0.15 }); b.game.scene.remove(b.root); yield* wait(b, 0.4);
  },
  *krampus(b) {                                                     // the chains drop, the dark magic escapes
    b.doing('roar'); shatter(b, { only: b.p.chains, speed: 2, up: 2, life: 4 }); shatter(b, { only: b.p.whip, speed: 2, up: 2, life: 4 }); sfx('block'); yield* wait(b, 0.8);
    let t = 0;
    while (t < 2.4) {
      t += b.dt; b.root.position.y = t * 0.35; b.root.rotation.y += b.dt * t * 5; b.root.position.x = b.x + (Math.random() - 0.5) * 0.1;
      if (Math.random() < 0.6) b.game.fx.burst(b.x, 1.5, b.z, { n: 6, colors: [0xff2b45, 0x120a10, 0x6b0f5e], speed: 3 + t * 2, up: 5, size: 0.16, life: 1, grav: 2 });
      if (Math.random() < 0.12) { b.game.fx.ring(b.x, b.z, 1 + t * 2, 0xff2b45, 0.5); b.game.fx.bump(0.1 + t * 0.08); }
      yield;
    }
    sfx('boom'); b.game.fx.bump(0.5); b.game.fx.explosion(b.x, b.z, 4.5, [0xff2b45, 0x6b0f5e, 0x120a10]);
    b.game.fx.burst(b.x, 1.5, b.z, { n: 160, colors: [0xff2b45, 0x120a10, 0x6b0f5e, 0xffd21f], speed: 9, up: 8, size: 0.2, life: 1.8 });
    b.game.scene.remove(b.root); yield* wait(b, 1.5);
  },
};
