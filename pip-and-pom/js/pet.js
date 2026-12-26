// ---------------------------------------------------------------------------
// pet.js: your pet. It trots after its elf and helps a little in a fight. Nothing can hurt it, and nobody attacks it.
// In the story it is a Christmas cat, who gets a bit stronger with every level of yours. In the Workshop you make your own
// (the choices are in parts.js, how it looks is in makers.js), and it can run on code too.
// Walk up to it and press USE to stroke it.
// ---------------------------------------------------------------------------
import { PET, SPELLS } from './config.js';
import { ANIMALS, PET_1 } from './parts.js';
import { petDesign } from './makers.js';
import { Brain, wayTo } from './brain.js';
import { magic } from './weapons.js';
import { angleTo, turnTo, dist, pick } from '../../game/js/actor.js';
import { sfx } from './audio.js';

// The cats of Pip and Pom.
export const CATS = [{ ...PET_1, id: 'cat', name: 'Mittens' }, { ...PET_1, id: 'cat', name: 'Tinsel', color: 0x8f8a9a, wears: 'elf', neck: 'scarf', color2: 0xf6fbff }];
// Even the last bosses cannot resist a cat. They say so before the fight, but only the first time.
export const WANTS = {
  masterSanta: { voice: 'santa-5', lines: ['🎅 Ho ho! What a CUTE little cat!', '🎅 When I win, that cat is MINE!'] },
  krampus: { voice: 'krampus-7', lines: ['😈 Aww! A fluffy kitty!', '😈 I want it. It will sleep on my throne!'] },
  santa2: { lines: ['🤖 SCANNING... RESULT: FLUFFY.', '🤖 I WILL REPLACE IT WITH A ROBOT CAT.'] },
  gameOver: { lines: ['👾 IS THAT... A BONUS CAT?', '👾 PRESS X TO GIVE ME THE CAT.'] },
};
const SHOTS = { snowball: 'snowball', star: 'star', flame: 'flame' };

export class Pet {
  constructor(game, owner, design) {
    Object.assign(this, { game, owner, design, name: design.name, mate: owner, i: owner.i, radius: 0.28, hp: 100, maxHp: 100, t: 0, swingWait: 0, jump: 0, pats: 0, sit: 0, lost: 0, walk: 0, angle: owner.angle, size: design.size / 100, tall: 0.7 + design.size / 100 * 0.6 });
    const { root, p } = petDesign(design); this.root = root; this.p = p; this.arms = { power: design.power }; game.scene.add(root); this.beside(false); if (design.code?.on) this.brain = new Brain(this, 'pet', design);
  }
  // Much less than its elf does. In the Workshop it is whatever you like.
  get damage() { const { s } = this.owner; return s.design ? this.design.strength : Math.min(PET.damage + PET.level * (s.level - 1), s.sword * PET.most); }
  get room() { return this.game.world.roomAt(this.x, this.z) || this.owner.room; }
  get speed() { return 1.4 + this.design.speed * 0.45; }
  get near() { return this.design.attack === 'paws' ? 0.5 : 4.5; }          // how close it wants to be
  heal(n) { this.owner.heal(n); }
  beside(puff = true) { const { owner: o } = this, at = this.game.world.freeSpot(o.x - Math.sin(o.angle) * 0.9, o.z - Math.cos(o.angle) * 0.9, 0.3); this.x = at.x; this.z = at.z; this.lost = 0; if (puff) this.game.fx.burst(this.x, 0.3, this.z, { n: 10, colors: [0xffffff, 0xffc93c], speed: 2 }); }
  go(angle, dt, pace = 1) { const v = this.speed * pace * dt; this.moving = true; this.angle = turnTo(this.angle, angle, dt * 9); this.game.world.move(this, Math.sin(angle) * v, Math.cos(angle) * v); }
  to(q, dt) { if (!(this.lookAgain > this.game.clock)) { this.lookAgain = this.game.clock + 0.15; this.way = wayTo(this.game.world, this, q); } this.go(this.way, dt); }
  // It leaves everybody alone who is asleep, so it never starts a fight, or spoils a Sleepy Song.
  get foes() { const { room } = this; return this.game.enemies.filter(e => e.room === room && !['dying', 'sleep'].includes(e.state) && !e.invincible && !(e.nap > 0)); }
  gap(e) { return dist(this, e) - e.radius - this.radius; }
  attack(e = this.brain ? this.brain.aimed : this.foe) {
    if (this.swingWait > 0) return; const { game, design: d, damage } = this; this.swingWait = PET.wait / d.quick; this.jump = 0.25; const hit = q => magic(this, q, damage); if (e) this.angle = angleTo(this, e);
    if (SHOTS[d.attack]) { game.items.shoot({ from: this, angle: this.angle, speed: 9, model: SHOTS[d.attack], damage, friendly: true, size: 0.7, y: 0.5, life: 1.2, hit }); return; }
    if (e && this.gap(e) < 0.65) { e.hurt(damage, 'pet', this.x, this.z, 1.5); hit(e); }
  }
  // Somebody is stroking it!
  pat(player) {
    const { game, design: d } = this; if (this.sit > 1.6) return; const a = ANIMALS[d.animal]; this.pats++; game.tally.count('pats', 1, player); this.sit = 2.2; this.angle = angleTo(this, player); game.fx.text(this.x, this.tall + 0.5, this.z, pick(a.says), 'xp'); sfx(a.noise);
    game.fx.burst(this.x, this.tall, this.z, { n: 9, colors: [0xff5fa8, 0xff9fb6, 0xffffff], speed: 1.4, up: 3 }); if (this.pats % 5 === 0) { this.jump = 0.25; game.fx.text(this.x, this.tall + 1, this.z, '💖', 'xp'); }
  }
  update(dt) {
    const { owner: o, game } = this; this.t += dt; this.swingWait -= dt; this.sit -= dt; this.jump = Math.max(0, this.jump - dt); this.moving = false;
    // Left behind a door, or stuck? Then it pops up next to its elf.
    this.lost = this.room === o.room ? 0 : this.lost + dt; if (dist(this, o) > 9 && this.room !== o.room || this.lost > 2.5) this.beside();
    if (this.sit > 0 && !this.foes.length) { /* enjoying it */ } else if (this.brain) this.brain.step(dt); else this.think(dt);
    this.big = (this.big || 1) + ((this.huge > 0 ? 3.2 : 1) - (this.big || 1)) * Math.min(1, dt * 5); if (this.huge > 0) this.trample(dt); this.pose(dt);
  }
  // The Giant Pet spell: every step it takes is a stomp.
  trample(dt) {
    const o = SPELLS.giant, { game, owner: p } = this; if ((this.huge -= dt) <= 0) { sfx('pop'); game.fx.burst(this.x, 1, this.z, { n: 24, colors: [0xffffff, 0xffc93c], speed: 3 }); return; } if ((this.stomp -= dt) > 0 || !this.foes.some(e => dist(e, this) < 6)) return;
    this.stomp = o.every; this.jump = 0.25; sfx('thump'); game.fx.bump(0.12, this); game.fx.ring(this.x, this.z, o.reach, 0xff8a1f, 0.35); for (const e of this.foes) if (dist(e, this) < o.reach + e.radius) e.hurt(p.s.sword * p.s.power * o.damage, 'item', this.x, this.z, 7);
  }
  think(dt) {
    const { owner: o } = this, near = this.foes.filter(e => dist(e, o) < 7 + e.radius), e = this.foe = near.length ? near.reduce((a, b) => (dist(a, this) < dist(b, this) ? a : b)) : null;
    if (e) { if (this.gap(e) < this.near) { this.angle = turnTo(this.angle, angleTo(this, e), dt * 9); this.attack(e); } else this.to(e, dt); } else if (dist(this, o) > (this.coming ? 1.1 : 1.8)) { this.coming = true; this.to(o, dt); } else this.coming = false;
  }
  pose(dt) {
    const { root, p, size } = this, hop = Math.sin(this.jump / 0.25 * Math.PI), happy = this.sit > 0; this.walk += dt * (this.moving ? 14 : 3); const s = Math.sin(this.walk), go = this.moving ? 0.7 : 0;
    root.position.set(this.x, hop * 0.35 + (this.moving ? Math.abs(s) * 0.05 : 0), this.z); root.rotation.set(-0.22, this.angle, 0); root.scale.setScalar(size * (this.big || 1)); wag(p, this.t * (happy ? 3 : 1), s * go); p.body.rotation.x = hop * 0.3 - (happy ? 0.12 : 0); p.head.rotation.z = happy ? Math.sin(this.t * 7) * 0.22 : Math.sin(this.t * 1.7) * 0.05;
  }
  leave() { this.game.scene.remove(this.root); }
}
// Legs, wings and tail. The Workshop uses it too.
export function wag(p, t, step) { p.legs.forEach((l, i) => { l.rotation.x = p.legs.length === 2 ? step * (i ? 1 : -1) : step * (i === 0 || i === 3 ? 1 : -1); }); if (p.tail) p.tail.rotation.y = Math.sin(t * 5) * 0.4; if (p.wingL) { p.wingL.rotation.z = -0.2 - Math.sin(t * 9) * 0.35; p.wingR.rotation.z = 0.2 + Math.sin(t * 9) * 0.35; } }
