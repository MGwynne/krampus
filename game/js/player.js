// ---------------------------------------------------------------------------
// player.js: the Rogue Elf. Walking, facing, the candy-cane sword, health, XP.
// ---------------------------------------------------------------------------
import * as T from '../lib/three.module.js';
import { PLAYER, HAZARDS, SANTA, XP_LEVELS } from './config.js';
import { BUILD, add } from './models.js';
import { trophy } from './progress.js';
import { Flash, turnTo, drawnAngle, lean, view } from './actor.js';
import { steer } from './eyes.js';
import { JINGLE, hasJingle, jingle } from './stronger.js';
import { sfx } from './audio.js';

// Facing as an angle: 0 is down (towards the camera).
const FACING = { down: [0, 1, 0], right: [1, 0, Math.PI / 2], up: [0, -1, Math.PI], left: [-1, 0, -Math.PI / 2] };

export function newStats() {        // everything that is saved between floors
  return { maxHealth: PLAYER.maxHealth, health: PLAYER.maxHealth, swordDamage: PLAYER.swordDamage, magic: 1, itemSpeed: 1, tough: 0, xp: 0, level: 1, item: null, defeated: 0, time: 0, reindeer: [], secret: null };
}

// After the list, every level takes a bit longer than the one before.
const xpAt = level => { const k = level - XP_LEVELS.length; return XP_LEVELS[level - 1] ?? XP_LEVELS.at(-1) + k * 550 + k * k * 30; };
export class Player {
  constructor(game, stats) {
    this.game = game; this.s = stats;
    this.elf = BUILD[trophy() ? 'goldElf' : 'elf'](); this.santa = null; this.santaTime = 0; this.rising = 0; this.blessed = false;
    this.wear(this.elf); const { root } = this;
    this.marker = new T.Mesh(new T.ConeGeometry(0.2, 0.34, 4), new T.MeshBasicMaterial({ color: 0x5bff9c, depthTest: false, transparent: true })); this.marker.rotation.x = Math.PI; this.marker.renderOrder = 9; this.marker.visible = false; root.add(this.marker);
    this.x = this.z = 0; this.radius = PLAYER.radius;
    this.angle = 0; this.swingWait = 0; this.swingAnim = 1; this.hurtWait = 0; this.itemWait = 0; this.shieldTime = 0; this.jingleWait = 0;
    this.walk = 0; this.moving = false; this.fallen = 0; this.flip = false; this.bumpX = this.bumpZ = 0; this.slideX = this.slideZ = 0;
  }
  // Which body are we in? The game only ever talks to this.root and this.p.
  wear({ root, p }) {
    const { scene } = this.game, old = this.root;
    if (old) { root.position.copy(old.position); root.rotation.copy(old.rotation); this.flash.stop(); scene.remove(old); scene.add(root); old.visible = true; }
    this.root = root; this.p = p; this.flash = new Flash(root); if (this.marker) root.add(this.marker);
  }
  // Boss rush only: the elf falls... light comes down... and Santa himself stands up.
  channelSanta() {
    const { game } = this; this.blessed = true; this.rising = 1.7; this.s.health = Math.round(this.s.maxHealth * SANTA.healthAfter); this.bumpX = this.bumpZ = 0;
    game.items.clear(); sfx('solve'); game.hud.banner('Saint Nicholas answers!', 'Not today, Krampus.');
    // A beam from the sky: in a flat 2D view, "from above" simply means "from the top of the screen".
    const g = new T.Group(); for (const [w, o] of view.first ? [] : [[2.6, 0.22], [1.5, 0.35], [0.7, 0.5]]) { const m = game.fx.flat(new T.PlaneGeometry(w, 16).translate(0, 8, 0), 0xfff1a8, o, 0.05); m.material.depthTest = false; m.renderOrder = 4; const c = game.fx.flat(new T.CircleGeometry(w / 2, 32), 0xfff1a8, o, 0.05); c.scale.y = 0.5; g.add(m, c); }
    game.fx.play(g, 2.1, k => { g.position.set(this.x, 0, this.z + 0.3); g.scale.x = Math.max(0.01, Math.min(1, k * 5) * Math.min(1, (1 - k) * 5)); if (Math.random() < 0.6) game.fx.burst(this.x, 2, this.z, { n: 1, colors: [0xffe27a, 0xffffff], speed: 1, up: 1, grav: 2, spread: 1, life: 1 }); });
  }
  riseUp() {
    const { game } = this; this.santa ??= BUILD.santa(); this.fallen = 0; this.p.body.rotation.x = 0; this.wear(this.santa); this.santaTime = SANTA.time;
    sfx('level'); sfx('boom'); game.fx.bump(0.4); for (const r of [3, 5, 8]) game.fx.ring(this.x, this.z, r, 0xffe27a, 0.3 + r * 0.07); game.fx.burst(this.x, 1, this.z, { n: 70, colors: [0xffe27a, 0xffffff, 0xff6b81], speed: 7, up: 6, life: 1.2 });
    for (const e of [...game.enemies]) e.hurt(SANTA.arrive, 'magic', this.x, this.z);
  }
  get front() { return { x: Math.sin(this.angle), z: Math.cos(this.angle) }; }
  get nextLevelXp() { return xpAt(this.s.level); }
  get lastLevelXp() { return this.s.level > 1 ? xpAt(this.s.level - 1) : 0; }

  update(dt) {
    const { input, room } = this.game;
    this.swingWait -= dt; this.hurtWait -= dt; this.shieldTime -= dt;
    this.itemWait = Math.max(0, this.itemWait - dt);
    this.s.time += dt; this.jingleWait = Math.max(0, this.jingleWait - dt); if (hasJingle(this.s) && !this.s.jingle) this.learnJingle();
    if (this.rising > 0) { this.moving = false; this.fallen = Math.max(this.fallen, 0.001); if ((this.rising -= dt) <= 0) this.riseUp(); this.animate(dt); return; }
    if (this.santaTime > 0 && (this.santaTime -= dt) <= 0) { this.wear(this.elf); this.hurtWait = 1.5; sfx('magic'); this.game.fx.burst(this.x, 1, this.z, { n: 40, colors: [0xffe27a, 0xffffff], speed: 4, up: 5 }); this.game.hud.toast('Santa has gone. You can do this, elf!', 3); }

    // --- walk: the newest direction key wins, always at the same speed ---
    // Seen from above, a key is a direction. Through the elf's eyes, left and right turn, and up is forwards.
    let dir = view.first ? null : FACING[input.dir]; if (view.first) { const go = input.go ? input.go() : steer(this, input.held, dt); dir = go && [...go, this.angle]; } else this.backwards = false;
    this.moving = !!dir;
    const { hazards } = this.game, icy = hazards?.slippery(this.x, this.z);
    if (icy) this.slide(dir, dt);
    else if (dir) {
      const [dx, dz, angle] = dir, step = this.pace * (hazards?.grip(this.x, this.z) ?? 1) * dt;
      this.angle = angle; this.slideX = dx * this.pace; this.slideZ = dz * this.pace;
      if (room.move(this, dx * step, dz * step) && !view.first) this.slipRoundCorner(dx, dz, step);
    } else this.slideX = this.slideZ = 0;
    // a small shove after being hit
    if (this.bumpX || this.bumpZ) {
      room.move(this, this.bumpX * dt, this.bumpZ * dt);
      this.bumpX *= 0.8; this.bumpZ *= 0.8;
      if (Math.hypot(this.bumpX, this.bumpZ) < 0.3) this.bumpX = this.bumpZ = 0;
    }
    for (const b of room.bumpers) {            // chests and switches are round and solid
      const d = Math.hypot(this.x - b.x, this.z - b.z) || 0.01, over = b.r + this.radius - d;
      if (over > 0) room.move(this, (this.x - b.x) / d * over, (this.z - b.z) / d * over);
    }

    // --- sword ---
    if ((input.take('attack') || input.attackHeld) && this.swingWait <= 0) this.swing();
    if (input.take('item')) this.game.items.use(this);
    if (input.take('jingle')) this.jingle();
    this.animate(dt);
  }

  get pace() { return PLAYER.speed * (this.game.twist?.fast || 1); }
  // On ice (Extreme only) you keep the speed you had, and only slowly get the speed you want.
  slide(dir, dt) {
    const [dx, dz, angle] = dir || [0, 0, this.angle], k = Math.min(1, HAZARDS.iceGrip * dt), { room } = this.game;
    this.angle = angle; this.slideX += (dx * this.pace - this.slideX) * k; this.slideZ += (dz * this.pace - this.slideZ) * k;
    if (room.move(this, this.slideX * dt, 0)) this.slideX = 0;
    if (room.move(this, 0, this.slideZ * dt)) this.slideZ = 0;
  }

  // If only a corner is in the way, slide round it instead of stopping dead.
  slipRoundCorner(dx, dz, step) {
    const { room } = this.game;
    for (const k of [0.15, 0.3, 0.42]) for (const s of [-1, 1]) {
      const sx = dz ? s : 0, sz = dx ? s : 0;
      if (!room.blocked(this.x + sx * k + dx * 0.1, this.z + sz * k + dz * 0.1, this.radius)) { room.move(this, sx * step * 0.8, sz * step * 0.8); return; }
    }
  }

  swing() {
    const holy = this.santaTime > 0, reach = holy ? SANTA.reach : PLAYER.swingReach, radius = holy ? SANTA.radius : PLAYER.swingRadius;
    const f = this.front, hx = this.x + f.x * reach, hz = this.z + f.z * reach;
    if (holy) this.throwStar(f);
    this.swingWait = PLAYER.swingCooldown; this.swingAnim = 0; this.flip = !this.flip;
    sfx('swing');
    this.game.fx.slash(this.x, this.z, this.angle, this.flip);
    // Everything touching the hit circle in front of the elf takes damage.
    for (const e of [...this.game.enemies]) {
      if (Math.hypot(e.x - hx, e.z - hz) < radius + e.radius) e.hurt(this.s.swordDamage * (holy ? SANTA.damage : 1) * (this.game.twist?.strong || 1), 'sword', this.x, this.z);
    }
    for (const t of this.game.things) if (t.onSword && Math.hypot(t.x - hx, t.z - hz) < PLAYER.swingRadius + 0.4) t.onSword();
  }

  // The big one, from level 8: a ring of golden bells that rolls out over half the room, and further at higher levels.
  learnJingle() { this.s.jingle = true; sfx('level'); this.game.fx.ring(this.x, this.z, 2.4, 0xffc93c, 0.6); this.game.hud.toast('🔔 New power: the Jingle Boom! Press Q (or tap 🔔) when monsters are all around you.', 7); }
  jingle() {
    if (!hasJingle(this.s)) return; if (this.jingleWait > 0) { sfx('bad'); return; }
    this.jingleWait = this.jingleTotal = JINGLE.wait * this.s.itemSpeed; sfx('bells'); sfx('boom'); jingle(this.game, this, this.s.swordDamage * JINGLE.damage * this.s.magic, 'magic');
  }

  throwStar(f) {
    const g = new T.Group(); add(g, 'gem', [0.3], 0xffe27a, [0, 0, 0], { glow: 1.2 }); add(g, 'gem', [0.42], 0xffffff, [0, 0, 0], { opacity: 0.4 });
    this.game.items.shoot({ x: this.x + f.x * 0.9, z: this.z + f.z * 0.9, vx: f.x * 12, vz: f.z * 12, r: 0.4, obj: g, friendly: true, damage: SANTA.star, trail: [0xffe27a, 0xffffff] });
  }

  hurt(damage, fromX, fromZ) {
    if (this.santaTime > 0 || this.rising > 0) return false;                  // nobody hurts Santa
    if (this.hurtWait > 0 || this.fallen || this.game.state !== 'playing') return false;
    if (this.shieldTime > 0) { this.hurtWait = 0.3; sfx('ice'); this.game.fx.text(this.x, 1.6, this.z, 'Blocked!', 'ice'); return false; }
    const d = Math.max(1, Math.round(damage * this.game.diff.damage) - this.s.tough);
    this.s.health = Math.max(0, this.s.health - d);
    this.hurtWait = PLAYER.hurtTime;
    this.flash.start(0.12);
    this.game.fx.text(this.x, 2.3, this.z, `-${d}`, 'hurt'); this.game.fx.bump(0.12); sfx('hurt');
    this.game.hud.hurt();
    const a = Math.atan2(this.x - fromX, this.z - fromZ);
    this.bumpX = Math.sin(a) * 6; this.bumpZ = Math.cos(a) * 6;
    if (this.s.health <= 0 && this.game.rush && !this.blessed) { this.channelSanta(); return true; }
    if (this.s.health <= 0) { this.fallen = 0.001; this.game.playerDefeated(); }
    return true;
  }
  heal(n) {
    const got = Math.min(n, this.s.maxHealth - this.s.health);
    this.s.health += got;
    this.game.fx.text(this.x, 1.6, this.z, `+${got}`, 'heal'); sfx('heal');
    this.game.fx.burst(this.x, 0.8, this.z, { n: 12, colors: [0xff6b81, 0xffc2cc], speed: 1.5, up: 3, grav: 3, life: 0.8 });
  }
  gainXp(n) {
    this.s.xp += n;
    this.game.fx.text(this.x, 1.9, this.z, `+${n} XP`, 'xp');
    while (this.s.xp >= this.nextLevelXp) { this.s.level++; this.game.levelUps++; }
  }

  animate(dt) {
    const { p } = this;
    this.flash.update(dt);
    this.root.position.set(this.x, 0, this.z); this.root.rotation.x = lean();
    this.root.rotation.y = turnTo(this.root.rotation.y, drawnAngle(this.angle), dt * 18);
    this.walk += dt * (this.moving ? 13 : 2.5);
    const s = Math.sin(this.walk), amt = this.moving ? 0.75 : 0;
    p.legL.rotation.x = s * amt; p.legR.rotation.x = -s * amt;
    p.armL.rotation.x = -s * amt * 0.8;
    p.body.position.y = this.moving ? Math.abs(Math.cos(this.walk)) * 0.07 : s * 0.012;
    p.head.rotation.z = this.moving ? s * 0.06 : 0; p.tail.rotation.x = this.moving ? s * 0.25 - 0.2 : s * 0.06;
    p.cape.rotation.x = this.moving ? 0.45 + s * 0.12 : 0.03;
    this.swingAnim = Math.min(1, this.swingAnim + dt / 0.2);
    const k = this.swingAnim, side = this.flip ? 1 : -1;
    if (k < 1) { p.body.rotation.y = side * (1.0 - 2.0 * k); p.armR.rotation.x = -1.45; p.sword.rotation.x = 1.45; }
    else { p.body.rotation.y *= 0.7; p.armR.rotation.x = -0.35 + s * amt * 0.5; p.sword.rotation.x = -0.75; }
    if (this.fallen) { this.fallen += dt; const f = Math.min(1, this.fallen / 0.5); p.body.rotation.x = -f * 1.5; p.body.position.y = 0.2 * f; }
    if (p.halo) { p.halo.rotation.z += dt * 0.7; if (this.santaTime < 2.5) p.halo.visible = Math.floor(this.santaTime * 6) % 2 === 0; else p.halo.visible = true; }     // the halo flickers when time is nearly up
    // Something big in front of the elf? Show a marker so you never lose yourself.
    this.marker.visible = !this.fallen && this.game.enemies.some(e => e.z > this.z && e.z - this.z < e.radius * 3 && Math.abs(e.x - this.x) < e.radius + 0.5);
    this.marker.position.y = 2.1 + Math.sin(this.walk) * 0.08; this.marker.rotation.y = -this.root.rotation.y;
    this.root.visible = !(this.hurtWait > 0 && !this.fallen && Math.floor(this.hurtWait * 16) % 2);
  }
}
