// ---------------------------------------------------------------------------
// player.js: one elf. Pip and Pom use exactly the same code, with their own numbers (this.s).
// ---------------------------------------------------------------------------
import { give, newStats } from './keep.js';
import { glow, shrug } from './golden.js';
export { newStats };
import { PLAYER, REVIVE, SOLO, HEROES, OUTFITS, ITEMS, DIZZY, MANA, SPELLS, xpFor } from './config.js';
import { heroModel, person, thing } from './models.js';
import { heroDesign, weaponModel } from './makers.js';
import { cast } from './spells.js';
import { useWeapon } from './weapons.js';
import { Brain } from './brain.js';
import { callFriend } from './friend.js';
import { Paint } from './build.js';
import { turnTo } from '../../game/js/actor.js';
import { steer } from '../../game/js/eyes.js';
import { JINGLE, hasJingle, jingle } from '../../game/js/stronger.js';
import { aura, gap, strikeWith, wiggle } from './elements.js';
import { canUse, flambe, luck, show, stepClass, useClass } from './classes.js';
import { part } from './later.js';
import { sfx } from './audio.js';
import * as T from '../../game/lib/three.module.js';

const DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const LEAN = -0.22;                        // everybody leans back a little, so you can see their faces

// A baddie has no cape or candy cane, so it gets empty ones: then the same poses fit everybody.
const bodyOf = type => { const { root, p } = person(type), none = () => { const g = new T.Group(); root.add(g); return g; }; p.sword ??= p.weapon || none(); p.cape ??= none(); p.armless = !p.armR; for (const k of ['legL', 'legR', 'armL', 'armR', 'head']) p[k] ??= none(); root.scale.setScalar(0.72); return { root, p }; };
const QUIET = { held: [], dir: null, take: () => false, down: () => false };      // the keys do nothing for an elf who has code

export class Player {
  constructor(game, i, stats) {
    this.game = game; this.i = i; this.s = stats; this.radius = PLAYER.radius; this.first = false; this.x = this.z = 0; this.vx = this.vz = 0; this.angle = 0; this.root = new T.Group();
    this.walk = 0; this.swing = 0; this.swingWait = 0; this.safe = 0; this.itemWait = 0; this.shield = 0; this.down = false; this.downTime = 0; this.revive = 0;
    this.dash = 0; this.dashWait = 0; this.snowWait = 0; this.guard = true; this.guardWait = 0; this.pushX = this.pushZ = 0; this.flame = false; this.cheer = 0; this.tree = 0; this.dizzy = 0; this.friendWait = 0; this.jingleWait = 0; if (stats.design?.code?.on) this.brain = new Brain(this, 'hero', stats.design);
    const ring = new T.Mesh(new T.RingGeometry(0.4, 0.52, 32), new T.MeshBasicMaterial({ color: HEROES[i].color, transparent: true, opacity: 0.9, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; ring.renderOrder = 1; this.root.add(this.ring = ring);
    const bubble = c => { const b = new T.Mesh(new T.SphereGeometry(0.95, 20, 14), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.32, depthWrite: false })); b.position.y = 0.75; b.visible = false; this.root.add(b); return b; };
    this.bubble = bubble(0xffd23c); this.halo = bubble(0xfff1a8); this.halo.scale.setScalar(0.86);
    this.stars = new T.Group(); for (let i = 0; i < 3; i++) { const s = thing('star'); s.scale.setScalar(0.45); s.position.set(Math.sin(i * 2.09) * 0.45, 0, Math.cos(i * 2.09) * 0.45); this.stars.add(s); } this.stars.position.y = 1.75; this.stars.visible = false; this.root.add(this.stars);      // round your head when you are dizzy
    this.dress(); this.mana = this.maxMana; this.castWait = 0;
  }
  // What is in your hand, if it is not the candy cane: from the Workshop, or found in a chest when you play again.
  get arms() { return this.s.design || (this.s.weapon !== 'sword' ? { weapon: this.s.weapon, made: 'candy', power: 'none' } : null); }
  get power() { return this.s.power * (OUTFITS[this.outfit].power || 1); }           // special items, spells and the Jingle Boom
  get might() { return (OUTFITS[this.outfit].sword || 1) * (this.game.twist?.strong || 1) * (this.lucky || 1); }
  get maxMana() { return this.s.mana + MANA.level * (this.s.level - 1); }
  get outfit() { return this.s.outfit; }
  get maxHealth() { return this.s.maxHealth + (OUTFITS[this.outfit].health || 0); }
  get mate() { return this.game.players[1 - this.i]; }             // nobody, when playing alone
  get name() { return this.s.design?.name || this.s.name || HEROES[this.i].name; }
  get speed() { return PLAYER.speed * (this.s.design ? this.s.design.speed / 100 : 1) * (OUTFITS[this.outfit].speed || 1) * (this.game.twist?.fast || 1); }
  dress() {
    if (this.model) this.root.remove(this.model); const { root, p } = this.s.body ? bodyOf(this.s.body) : this.s.design ? heroDesign(this.s.design, HEROES[this.i].color) : heroModel(this.i, HEROES[this.i].color, this.outfit); this.model = root; this.p = p; if (!this.s.design && this.arms) { p.sword.clear(); p.sword.add(weaponModel(this.arms)); } this.blade = thing('treesword'); this.blade.visible = false; p.sword.add(this.blade); this.paint = new Paint(root); this.root.add(root); root.rotation.x = LEAN; if (this.outfit === 'ghost' && !this.s.design && !this.s.body) this.paint.veil('elf');
    this.s.health = Math.min(this.s.health, this.maxHealth); this.guard = true; this.guardWait = 0;
  }
  wear(id) { give(this.s, `outfit:${id}`); const more = Math.max(0, (OUTFITS[id].health || 0) - (OUTFITS[this.outfit].health || 0)); show(this); this.s.outfit = id; this.dress(); this.s.health += more; this.game.fx.burst(this.x, 0.9, this.z, { n: 26, colors: [0xffc93c, 0xffffff, HEROES[this.i].color], speed: 3, up: 5 }); sfx('outfit'); this.cheer = 1; }

  arm(id) { give(this.s, `weapon:${id}`); this.s.weapon = id; this.dress(); this.game.hud.names(); sfx('outfit'); this.cheer = 1; }
  learnSpell(id) { const { s } = this, first = !s.spells.length, o = SPELLS[id], key = a => this.game.input.name(this.i, a); give(s, `spell:${id}`); s.spell = id; this.mana = this.maxMana; this.cheer = 1; sfx('outfit'); this.game.fx.ring(this.x, this.z, 2.4, o.color, 0.6); this.game.hud.toast(this.i, first ? `🔮 You can do magic! ${o.icon} ${o.name}: press ${key('spell')}. It uses mana, the purple bar.` : `${o.icon} New spell: ${o.name}! ${o.text}. ${key('swap')} changes your spell.`, 7); }
  nextSpell() { const { s } = this; if (s.spells.length < 2) return; s.spell = s.spells[(s.spells.indexOf(s.spell) + 1) % s.spells.length]; sfx('menu'); this.game.fx.text(this.x, 1.9, this.z, SPELLS[s.spell].icon + ' ' + SPELLS[s.spell].name, 'xp'); }

  update(dt) {
    const { game, brain } = this, input = brain ? QUIET : game.input.of(this.i); this.helping = null;
    this.castWait -= dt; this.mana = Math.min(this.maxMana, this.mana + MANA.back * dt); this.safe -= dt; this.swingWait -= dt; this.itemWait = Math.max(0, this.itemWait - dt); this.shield -= dt; this.tree -= dt; this.dizzy -= dt; this.friendWait = Math.max(0, this.friendWait - dt); this.jingleWait = Math.max(0, this.jingleWait - dt); if (hasJingle(this.s) && !this.s.jingle) this.learnJingle(); this.dashWait -= dt; this.snowWait -= dt; this.swing = Math.max(0, this.swing - dt); this.cheer = Math.max(0, this.cheer - dt);
    if (this.outfit === 'guardian' && !this.guard && (this.guardWait -= dt) <= 0) { this.guard = true; sfx('good'); }
    if (this.outfit === 'mushroom' && !this.down && this.s.health < this.maxHealth && (this.sprout = (this.sprout || 0) + dt) > OUTFITS.mushroom.every) { this.sprout = 0; this.s.health++; }
    stepClass(this, dt); if (this.down) { this.updateDown(dt, input); return; } this.role?.step?.(this, dt); aura(this, dt);
    const turn = this.dizzy > 0 ? -1 : 1, go = brain ? (brain.step(dt), brain.want?.map(n => n * turn)) : input.go ? input.go(turn) : this.first ? steer(this, input.held, dt, turn) : null, dir = brain || this.first ? go : input.dir, v = go || (dir ? DIR[dir].map(n => n * turn) : [0, 0]), icy = game.world.icy(this.x, this.z);
    // On ice you speed up and stop slowly. Everywhere else it is instant.
    const grip = icy ? (this.outfit === 'explorer' ? 11 : this.outfit === 'sock' ? 60 : 3.2) : 60, k = Math.min(1, grip * dt); this.vx += (v[0] * this.speed - this.vx) * k; this.vz += (v[1] * this.speed - this.vz) * k;
    if (dir && (brain || !this.first) && this.swing <= 0) this.angle = this.first ? turnTo(this.angle, Math.atan2(v[0], v[1]), dt * 6) : Math.atan2(v[0], v[1]);
    this.moving = !!dir;
    let dx = this.vx * dt, dz = this.vz * dt;
    if (this.dash > 0) { this.dash -= dt; const f = OUTFITS.reindeer.dashSpeed; dx = Math.sin(this.angle) * f * dt; dz = Math.cos(this.angle) * f * dt; for (const e of game.enemies) if (!e.isBoss && Math.hypot(e.x - this.x, e.z - this.z) < e.radius + 0.8 && !this.bumped.has(e)) { this.bumped.add(e); e.hurt(5, 'dash', this.x, this.z, 11); } game.fx.burst(this.x, 0.2, this.z, { n: 2, colors: [0xffffff, 0xffe27a], speed: 1, up: 1 }); }
    const belt = game.world.belt(this.x, this.z); if (belt && !this.down) { dx += belt[0] * dt; dz += belt[1] * dt; }                      // a conveyor belt takes you along
    dx += this.pushX * dt; dz += this.pushZ * dt; this.pushX *= 0.84; this.pushZ *= 0.84;
    game.puzzle?.push?.(this, dx, dz, dt);
    game.world.move(this, dx, dz);
    for (const e of game.enemies) if (e.isBoss && !e.leaping && e.state !== 'dying') { const d = Math.hypot(this.x - e.x, this.z - e.z) || 0.01, over = e.radius + this.radius - d; if (over > 0) game.world.move(this, (this.x - e.x) / d * over, (this.z - e.z) / d * over); }

    if ((input.take('attack') || input.down('attack')) && this.swingWait <= 0) game.tally.use(this, this.arms && !(this.tree > 0) ? this.arms.weapon : this.tree > 0 ? 'treesword' : 'sword', () => this.attack());
    const { role } = this; if (role) { if (input.take('item')) role.item?.(this); for (const a of ['spell', 'swap', 'friend']) input.take(a); }
    const item = () => { const was = this.itemWait; game.tally.use(this, this.s.item || 'item', () => { game.items.use(this); return this.itemWait > was; }); };
    if (input.take('item')) item();
    if (input.take('spell')) { if (this.s.spells.length) game.tally.use(this, this.s.spell, () => cast(this)); else item(); }
    if (input.take('swap')) this.nextSpell();
    if (input.take('friend')) this.callFriend();
    if (input.take('jingle')) this.jingle();
    if (input.take('photo')) game.photo(this);
    if (input.take('use')) { if (this.near) this.near.use(this); else if (this.petNear) this.petNear.pat(this); else if (this.role) this.role.use?.(this); else if (this.outfit === 'reindeer' && this.dashWait <= 0) this.startDash(); else if (canUse(this)) useClass(this); }
    const other = this.mate; if (other?.down && this.near == null && input.down('use') && Math.hypot(other.x - this.x, other.z - this.z) < REVIVE.range) { this.helping = other; other.beingHelped = dt; }
    if (input.take('wardrobe')) game.openWardrobe(this);
    this.animate(dt);
  }
  // The big one, from level 8: a ring of golden bells that rolls out over half the room, and further at higher levels.
  learnJingle() { this.s.jingle = true; this.cheer = 1; sfx('outfit'); this.game.fx.ring(this.x, this.z, 2.4, 0xffc93c, 0.6); this.game.hud.toast(this.i, `🔔 New power: the Jingle Boom! Press ${this.game.input.name(this.i, 'jingle')} when baddies are all around you.`, 7); }
  jingle() {
    const { game, s } = this; if (!hasJingle(s) && !this.role?.big) return; if (this.jingleWait > 0) { sfx('no'); return; }
    if (this.role) { if (!this.role.big) return; this.jingleWait = this.jingleTotal = 12; this.cheer = 0.4; this.role.big(this); return; }
    this.jingleWait = this.jingleTotal = JINGLE.wait * s.wait; this.cheer = 0.4; sfx('bells'); sfx('boom'); jingle(game, this, s.sword * JINGLE.damage * this.power, 'item', e => e.room === this.room); if (game.haunted) part('ghost').scare(this);
  }
  callFriend() { callFriend(this.game, this); }
  startRide() { this.ride = thing('sleigh'); this.ride.scale.setScalar(0.9); this.game.scene.add(this.ride); this.game.extras.push(this.ride); this.rideTime = 0.75; this.bumped = new Set(); }
  startDash() { this.dash = OUTFITS.reindeer.dashTime; this.dashWait = OUTFITS.reindeer.wait; this.safe = Math.max(this.safe, 0.4); this.bumped = new Set(); sfx('dash'); }
  // The Krampus Suit: the chain goes all the way round, and hits everybody near you.
  chain() {
    const { game } = this, o = OUTFITS.krampus; sfx('spin'); sfx('growl'); game.fx.ring(this.x, this.z, o.range, 0xff5a1f, 0.35); for (let i = 0; i < 12; i++) { const a = i * 0.524; game.fx.burst(this.x + Math.sin(a) * o.range * 0.85, 0.7, this.z + Math.cos(a) * o.range * 0.85, { n: 3, colors: [0xc0c8d4, 0xff7a2f, 0x8a4fd1], speed: 1.6, up: 2 }); }
    for (const e of [...game.enemies]) if (e.state !== 'dying' && Math.hypot(e.x - this.x, e.z - this.z) < o.range + e.radius) e.hurt(this.s.sword * this.might * o.damage, 'item', this.x, this.z, 9);
  }
  // The Sombrero Suit: you shake your maracas, and every baddie near you has to dance. They cannot do anything else.
  maracas() {
    const { game } = this, o = OUTFITS.sombrero, C = [0xe2273b, 0xffc93c, 0x23a558, 0xffffff]; sfx('drum1'); game.after(0.12, () => sfx('drum3')); game.after(0.24, () => sfx('drum2')); game.fx.ring(this.x, this.z, o.range, 0xffc93c, 0.5); game.fx.text(this.x, 2.3, this.z, '¡Olé!', 'xp'); for (let i = 0; i < 10; i++) { const a = i * 0.628; game.fx.burst(this.x + Math.sin(a) * o.range * 0.7, 0.6, this.z + Math.cos(a) * o.range * 0.7, { n: 2, colors: C, speed: 2, up: 4 }); }
    for (const e of game.enemies) if (e.state !== 'dying' && e.state !== 'sleep' && Math.hypot(e.x - this.x, e.z - this.z) < o.range + e.radius) e.doze(e.isBoss ? o.time * 0.6 : o.time, '♪ ♫');
  }
  // The Glitch Suit: a copy of you jumps out. It runs from baddie to baddie for a while, and nobody can hurt it.
  copy() {
    const { game } = this, o = OUTFITS.glitch, { root, p } = heroModel(this.i, HEROES[this.i].color, 'glitch'), C = [0x39f3ff, 0xff3fd0, 0xffffff]; let x = this.x, z = this.z, wait = 0.15, n = 0; sfx('bzzt'); game.fx.burst(x, 0.8, z, { n: 24, colors: C, speed: 4 }); game.fx.text(x, 2.1, z, 'Copy!', 'xp');
    game.fx.play(root, o.time, (k, dt) => {
      if ((wait -= dt || 1 / 60) <= 0) { wait = 0.5; const e = game.enemies.filter(q => q.state !== 'dying' && q.state !== 'sleep' && q.room === this.room).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (e) { const a = ++n * 2.1; game.fx.burst(x, 0.8, z, { n: 6, colors: C, speed: 2 }); x = e.x + Math.sin(a) * (e.radius + 0.55); z = e.z + Math.cos(a) * (e.radius + 0.55); root.rotation.y = a + Math.PI; e.hurt(this.s.sword * this.might * o.hit, 'item', x, z, 3); sfx('swing'); } }
      root.position.set(x + (Math.random() < 0.12 ? (Math.random() - 0.5) * 0.4 : 0), 0, z); p.armR.rotation.x = -2.6 + (0.5 - wait) * 5; root.scale.setScalar(k > 0.92 ? Math.max(0.01, (1 - k) * 12) : 1);
    });
  }
  attack() {
    if (this.role) { this.role.attack(this); return; }
    this.lucky = luck(this); this.strikeNow(); this.lucky = 1;
  }
  strikeNow() {
    if (this.outfit === 'glitch' && (this.copies = (this.copies || 0) + 1) % OUTFITS.glitch.every === 0) this.copy();
    if (this.outfit === 'krampus' && (this.chains = (this.chains || 0) + 1) % OUTFITS.krampus.every === 0) this.chain();
    if (this.outfit === 'sombrero' && (this.shakes = (this.shakes || 0) + 1) % OUTFITS.sombrero.every === 0) this.maracas();
    if (this.outfit === 'pudding' && (this.flames = (this.flames || 0) + 1) % OUTFITS.pudding.every === 0) flambe(this);
    if (this.arms && !(this.tree > 0)) { useWeapon(this); return; }
    this.swingWait = PLAYER.swordWait; this.swing = 0.2; this.flip = !this.flip; sfx('swing');
    const { game } = this, big = this.tree > 0 && ITEMS.treesword, o = OUTFITS[this.outfit], long = o.reach || 1, reach = (big ? big.reach : PLAYER.swordReach) * long, wide = (big ? big.radius : PLAYER.swordRadius) * long, fire = this.outfit === 'dragon' && (this.swings = (this.swings || 0) + 1) % o.every === 0, x = this.x + Math.sin(this.angle) * reach, z = this.z + Math.cos(this.angle) * reach; game.fx.slash(this.x, this.z, this.angle, this.flip);
    const damage = this.s.sword * this.might * (fire ? o.damage : 1) * (big ? big.damage * this.power : 1); if (big) { game.fx.ring(x, z, wide, 0x4be07a, 0.25); game.fx.burst(x, 0.7, z, { n: 10, colors: [0x2a9d5a, 0x5fd08a, 0xffc93c, 0xe2273b], speed: 5, up: 3 }); }
    if (fire) { game.fx.ring(x, z, wide, 0xff7a2f, 0.25); game.fx.burst(x, 0.7, z, { n: 14, colors: [0xff7a2f, 0xffc93c, 0xe2273b], speed: 4, up: 3 }); }
    for (const e of [...game.enemies]) if (gap(e, x, z) < wide + e.radius) { e.hurt(damage, 'sword', this.x, this.z, big ? 8 : 5); strikeWith(this, e, damage); if (this.outfit === 'frost' && (this.chill = (this.chill || 0) + 1) % o.every === 0 && e.state !== 'dying') { e.freeze(e.isBoss ? 0.5 : o.time); sfx('ice'); } }
  }
  hurt(damage, fromX, fromZ, { snow = false, dizzy = false } = {}) {
    const { game } = this; if (!this.down && game.state === 'playing' && shrug(this)) return false; if (this.role?.hurt) return this.role.hurt(this, damage, fromX, fromZ); if (this.outfit === 'owl') dizzy = false; if (this.down || this.hidden > 0 || this.safe > 0 || game.state !== 'playing') return false;
    if (this.outfit === 'ghost' && !game.haunted && !game.extra) { this.safe = 0.3; game.fx.text(this.x, 1.8, this.z, 'Whoosh!', 'ice'); game.fx.burst(this.x, 0.8, this.z, { n: 8, colors: [0xbfd8ff, 0xffffff], speed: 2 }); return false; }                          // normal baddies cannot touch a ghost
    if (this.outfit === 'blueflame' && !game.haunted && (this.through = !this.through)) { this.safe = 0.5; game.fx.text(this.x, 1.8, this.z, 'Whoosh!', 'ice'); game.fx.burst(this.x, 0.8, this.z, { n: 12, colors: [0x2f6bff, 0xe6fbff], speed: 2 }); return false; }      // every second one
    if (this.shield > 0) { game.fx.text(this.x, 1.8, this.z, 'Ting!', 'xp'); sfx('block'); this.safe = 0.4; if (game.haunted) part('ghost').scare(this, 2.4); return false; }
    if (this.outfit === 'guardian' && this.guard) { this.guard = false; this.guardWait = OUTFITS.guardian.wait; this.safe = 0.8; game.fx.text(this.x, 1.8, this.z, 'Blocked!', 'xp'); game.fx.burst(this.x, 0.9, this.z, { n: 20, colors: [0xffc93c, 0xffffff], speed: 4 }); sfx('block'); return false; }
    if (snow && this.outfit === 'explorer') damage *= 0.5;
    damage = Math.max(1, Math.round(damage - this.s.tough - (OUTFITS[this.outfit].tough || 0)));
    game.tally.hurt(this, Math.min(damage, this.s.health), fromX, fromZ); this.s.health -= damage; this.safe = PLAYER.safeTime; this.paint.flash(); if (dizzy && this.s.health > 0) { this.dizzy = DIZZY; sfx('dizzy'); game.fx.text(this.x, 2.3, this.z, 'Dizzy!', 'ice'); } sfx('hurt'); game.fx.text(this.x, 1.8, this.z, damage, 'hurt'); game.fx.bump(0.12, this); game.hud.flash(this.i);
    const a = Math.atan2(this.x - fromX, this.z - fromZ); this.pushX = Math.sin(a) * 6; this.pushZ = Math.cos(a) * 6;
    if (this.outfit === 'snowman' && this.snowWait <= 0) { const o = OUTFITS.snowman; this.snowWait = o.wait; game.fx.ring(this.x, this.z, o.range, 0x9fe8ff, 0.5); sfx('ice'); for (const e of game.enemies) if (Math.hypot(e.x - this.x, e.z - this.z) < o.range + e.radius) e.freeze(e.isBoss ? 0.8 : o.time); }
    if (this.outfit === 'bramble') { const o = OUTFITS.bramble; game.fx.ring(this.x, this.z, o.range, 0x8a4fd1, 0.3); for (const e of [...game.enemies]) if (e.state !== 'dying' && Math.hypot(e.x - this.x, e.z - this.z) < o.range + e.radius) e.hurt(o.damage, 'thorns', this.x, this.z, 6); }
    if (this.s.health <= 0) this.fall();
    return true;
  }
  fall() { this.game.tally.down(this); this.s.health = 0; this.down = true; this.downTime = 0; this.revive = 0; this.flame = this.flame && 'kept'; this.shield = this.tree = this.dizzy = this.dash = this.pushX = this.pushZ = this.vx = this.vz = 0; sfx('down'); if (this.game.haunted) { this.paint.veil('elf'); this.game.fx.text(this.x, 2.2, this.z, 'Boo?', 'ice'); } if (this.mate) this.game.hud.toast(1 - this.i, `${this.name} needs a hug! Hold USE next to ${this.name}.`, 5); else if (this.game.getUps > 0) { this.game.getUps--; this.napping = true; this.game.hud.toast(0, 'Oof! Have a little rest...', 3); } this.game.checkAllDown(); }
  // Knocked down: sit with stars going round until somebody helps, or until rested.
  updateDown(dt, input) {
    this.downTime += dt; input.take('attack'); input.take('use'); input.take('item'); input.take('wardrobe'); input.take('friend'); input.take('jingle'); input.take('spell'); input.take('swap'); input.take('photo');
    if (this.beingHelped) { this.revive += dt / REVIVE.hold; this.beingHelped = 0; } else this.revive = this.napping ? this.downTime / SOLO.after : Math.max(0, this.revive - dt);
    // In ghost mode you are a little ghost until somebody helps you, so you can float over to your friend.
    if (this.game.haunted && !this.brain) { const d = input.go ? input.go(1) : this.first ? steer(this, input.held, dt, 1) : input.dir && DIR[input.dir]; this.moving = !!d; if (d) { if (!this.first) this.angle = Math.atan2(d[0], d[1]); this.game.world.move(this, d[0] * PLAYER.speed * 0.7 * dt, d[1] * PLAYER.speed * 0.7 * dt); } }
    if (this.revive >= 1) { if (!this.napping && this.mate) this.game.tally.count('hugs', 1, this.mate); this.getUp(REVIVE.health); } else if (this.downTime > REVIVE.wakeAfter) this.getUp(REVIVE.wakeHealth);
    this.animate(dt);
  }
  getUp(share) { this.down = this.napping = false; if (this.outfit !== 'ghost') this.paint.veil(null); this.s.health = Math.round(this.maxHealth * share); this.safe = 2.5; this.revive = 0; sfx('revive'); this.cheer = 0.8; this.game.fx.burst(this.x, 0.8, this.z, { n: 24, colors: [0xff7aa0, 0xffffff, 0xffc93c], up: 5 }); this.game.fx.text(this.x, 1.8, this.z, 'Hooray!', 'heal'); }
  heal(n) { if (this.down) return 0; n *= OUTFITS[this.outfit].heal || 1; const got = Math.min(Math.round(n), Math.round(this.maxHealth - this.s.health)); if (got > 0) { this.s.health += got; this.game.fx.text(this.x, 1.8, this.z, '+' + got, 'heal'); } return got; }
  gainXp(n) { if (this.game.extra?.noStars) return; this.s.xp += Math.round(n * (OUTFITS[this.outfit].xp || 1)); while (this.s.xp >= xpFor(this.s.level)) { this.s.level++; this.game.levelUp(this); } }

  animate(dt) {
    const { p } = this, r = this.root; r.position.set(this.x, this.high || 0, this.z); this.ring.position.y = 0.03 - (this.high || 0); this.paint.update(dt);
    this.model.rotation.y = turnTo(this.model.rotation.y, this.angle, dt * 16); this.walk += dt * (this.moving ? 13 : 2.4);
    const s = Math.sin(this.walk), go = this.moving && !this.down ? 0.75 : 0;
    p.legL.rotation.x = s * go; p.legR.rotation.x = -s * go; p.armL.rotation.x = -s * go; p.armR.rotation.x = s * go - 0.2; p.armL.rotation.z = 0.12; p.armR.rotation.z = -0.12; p.sword.rotation.y = 0;
    p.body.position.y = go ? Math.abs(Math.cos(this.walk)) * 0.07 : Math.max(0, s) * 0.015; p.body.rotation.x = go * 0.1; p.body.rotation.z = 0; p.cape.rotation.x = go ? 0.45 + s * 0.12 : 0.05; p.head.rotation.z = go ? 0 : s * 0.03; p.legs?.forEach((l, i) => { l.rotation.x = s * go * (i % 3 ? -1 : 1); });
    if (this.swing > 0) { const k = 1 - this.swing / 0.2; p.armR.rotation.x = -1.7; p.armR.rotation.z = (this.flip ? 1 : -1) * (1.2 - 2.4 * k); p.body.rotation.x = 0.18; }
    if (this.dash > 0) { p.body.rotation.x = 0.6; p.armL.rotation.x = p.armR.rotation.x = 1.2; }
    if (this.cheer > 0) { p.armL.rotation.x = p.armR.rotation.x = -2.8; p.body.position.y = Math.abs(Math.sin(this.cheer * 12)) * 0.25; }
    if (this.down) { p.body.position.y = -0.2; p.body.rotation.x = -0.35; p.legL.rotation.x = p.legR.rotation.x = -1.4; p.armL.rotation.x = p.armR.rotation.x = 0.3; p.head.rotation.z = Math.sin(this.downTime * 2) * 0.15; }
    if (this.outfit === 'ghost' || (this.down && this.game.haunted)) { p.body.position.y = 0.24 + Math.sin(this.walk * 0.5) * 0.07; p.legL.rotation.x = p.legR.rotation.x = 0.35; if (this.down) { p.body.rotation.x = this.moving ? 0.35 : 0; p.armL.rotation.x = p.armR.rotation.x = -1.4 + Math.sin(this.downTime * 3) * 0.2; } }      // floating
    if (this.whirl > 0) this.model.rotation.y = this.whirl * 26; if (this.ride) { this.ride.position.set(this.x, 0, this.z); this.ride.rotation.y = this.angle; p.body.position.y = 0.45; p.legL.rotation.x = p.legR.rotation.x = -1.4; }
    if (p.star) p.star.rotation.y += dt * 2; wiggle(p, this.game.clock); if (this.arms?.weapon === 'boomerang') p.sword.visible = !this.game.items.rangs.some(b => b.weapon && b.player === this);
    this.blade.visible = this.tree > 0 && (this.tree > 1 || Math.floor(this.tree * 8) % 2 === 0); this.stars.visible = this.dizzy > 0; this.stars.rotation.y += dt * 6;
    this.model.visible = this.down || this.safe <= 0 || this.safe > PLAYER.safeTime || Math.floor(this.safe * 14) % 2 === 0;
    glow(this, dt); this.bubble.visible = this.shield > 0 && (this.shield > 1 || Math.floor(this.shield * 8) % 2 === 0); this.halo.visible = this.outfit === 'guardian' && this.guard && !this.down;
  }
}
