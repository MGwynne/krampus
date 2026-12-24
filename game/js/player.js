// ---------------------------------------------------------------------------
// player.js: the Rogue Elf. Walking, facing, the candy-cane sword, health, XP.
// ---------------------------------------------------------------------------
import * as T from '../lib/three.module.js';
import { PLAYER, HAZARDS, XP_LEVELS } from './config.js';
import { BUILD } from './models.js';
import { trophy } from './progress.js';
import { Flash, turnTo, drawnAngle, LEAN } from './actor.js';
import { sfx } from './audio.js';

// Facing as an angle: 0 is down (towards the camera).
const FACING = { down: [0, 1, 0], right: [1, 0, Math.PI / 2], up: [0, -1, Math.PI], left: [-1, 0, -Math.PI / 2] };

export function newStats() {        // everything that is saved between floors
  return { maxHealth: PLAYER.maxHealth, health: PLAYER.maxHealth, swordDamage: PLAYER.swordDamage, magic: 1, itemSpeed: 1, tough: 0, xp: 0, level: 1, item: null, defeated: 0, time: 0 };
}

export class Player {
  constructor(game, stats) {
    this.game = game; this.s = stats;
    const { root, p } = BUILD[trophy() ? 'goldElf' : 'elf']();
    this.root = root; this.p = p; this.flash = new Flash(root);
    this.marker = new T.Mesh(new T.ConeGeometry(0.2, 0.34, 4), new T.MeshBasicMaterial({ color: 0x5bff9c, depthTest: false, transparent: true })); this.marker.rotation.x = Math.PI; this.marker.renderOrder = 9; this.marker.visible = false; root.add(this.marker);
    this.x = this.z = 0; this.radius = PLAYER.radius;
    this.angle = 0; this.swingWait = 0; this.swingAnim = 1; this.hurtWait = 0; this.itemWait = 0; this.shieldTime = 0;
    this.walk = 0; this.moving = false; this.fallen = 0; this.flip = false; this.bumpX = this.bumpZ = 0; this.slideX = this.slideZ = 0;
  }
  get front() { return { x: Math.sin(this.angle), z: Math.cos(this.angle) }; }
  get nextLevelXp() { return XP_LEVELS[this.s.level - 1] ?? XP_LEVELS.at(-1) + (this.s.level - XP_LEVELS.length) * 600; }
  get lastLevelXp() { return this.s.level > 1 ? XP_LEVELS[this.s.level - 2] ?? this.nextLevelXp - 600 : 0; }

  update(dt) {
    const { input, room } = this.game;
    this.swingWait -= dt; this.hurtWait -= dt; this.shieldTime -= dt;
    this.itemWait = Math.max(0, this.itemWait - dt);
    this.s.time += dt;

    // --- walk: the newest direction key wins, always at the same speed ---
    const dir = input.dir;
    this.moving = !!dir;
    const { hazards } = this.game, icy = hazards?.slippery(this.x, this.z);
    if (icy) this.slide(dir, dt);
    else if (dir) {
      const [dx, dz, angle] = FACING[dir], step = PLAYER.speed * (hazards?.grip(this.x, this.z) ?? 1) * dt;
      this.angle = angle; this.slideX = dx * PLAYER.speed; this.slideZ = dz * PLAYER.speed;
      if (room.move(this, dx * step, dz * step)) this.slipRoundCorner(dx, dz, step);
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
    this.animate(dt);
  }

  // On ice (Extreme only) you keep the speed you had, and only slowly get the speed you want.
  slide(dir, dt) {
    const [dx, dz, angle] = dir ? FACING[dir] : [0, 0, this.angle], k = Math.min(1, HAZARDS.iceGrip * dt), { room } = this.game;
    this.angle = angle; this.slideX += (dx * PLAYER.speed - this.slideX) * k; this.slideZ += (dz * PLAYER.speed - this.slideZ) * k;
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
    const f = this.front, hx = this.x + f.x * PLAYER.swingReach, hz = this.z + f.z * PLAYER.swingReach;
    this.swingWait = PLAYER.swingCooldown; this.swingAnim = 0; this.flip = !this.flip;
    sfx('swing');
    this.game.fx.slash(this.x, this.z, this.angle, this.flip);
    // Everything touching the hit circle in front of the elf takes damage.
    for (const e of [...this.game.enemies]) {
      if (Math.hypot(e.x - hx, e.z - hz) < PLAYER.swingRadius + e.radius) e.hurt(this.s.swordDamage, 'sword', this.x, this.z);
    }
    for (const t of this.game.things) if (t.onSword && Math.hypot(t.x - hx, t.z - hz) < PLAYER.swingRadius + 0.4) t.onSword();
  }

  hurt(damage, fromX, fromZ) {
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
    this.root.position.set(this.x, 0, this.z); this.root.rotation.x = LEAN;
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
    // Something big in front of the elf? Show a marker so you never lose yourself.
    this.marker.visible = !this.fallen && this.game.enemies.some(e => e.z > this.z && e.z - this.z < e.radius * 3 && Math.abs(e.x - this.x) < e.radius + 0.5);
    this.marker.position.y = 2.1 + Math.sin(this.walk) * 0.08; this.marker.rotation.y = -this.root.rotation.y;
    this.root.visible = !(this.hurtWait > 0 && !this.fallen && Math.floor(this.hurtWait * 16) % 2);
  }
}
