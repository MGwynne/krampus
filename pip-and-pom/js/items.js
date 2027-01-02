// ---------------------------------------------------------------------------
// items.js: the six special items, and everything that flies through the air.
//   shot = goes in a straight line      lob = flies in an arc and lands on a marked spot
// ---------------------------------------------------------------------------
import { ITEMS, OUTFITS } from './config.js';
import { thing } from './models.js';
import { part } from './later.js';
import { gap } from './elements.js';
import { sfx } from './audio.js';
import * as T from '../../game/lib/three.module.js';

export class Items {
  constructor(game) { this.game = game; this.shots = []; this.lobs = []; this.rangs = []; }
  use(player) {
    const id = player.s.item, cfg = ITEMS[id], { game } = this;
    if (!cfg) { game.hud.toast(player.i, 'No special item yet. Look in chests!'); return; }
    if (player.itemWait > 0) { sfx('no'); return; }
    if (id === 'heart') { const ghosts = game.haunted && part('ghost').warm(player); if (player.s.health >= player.maxHealth && !ghosts) { game.fx.text(player.x, 1.8, player.z, 'Already full!', 'xp'); return; } player.heal(cfg.heal); sfx('heal'); game.fx.burst(player.x, 0.9, player.z, { n: 16, colors: [0xff4460, 0xffb0c0], up: 5, grav: 3 }); }
    if (id === 'shield') { player.shield = cfg.time; sfx('shield'); game.fx.ring(player.x, player.z, 1.5, 0xffd23c); }
    if (id === 'snowball') { this.shoot({ from: player, angle: player.angle, speed: 9.5, model: 'snowball', damage: cfg.damage * player.power, friendly: true, size: 1.3 }); sfx('throw'); }
    if (id === 'bomb') { const d = Math.min(3, game.world.reach(player.x, player.z, player.angle, 0.3, 3)); this.lob({ from: player, to: { x: player.x + Math.sin(player.angle) * d, z: player.z + Math.cos(player.angle) * d }, model: 'mint', r: cfg.radius, damage: cfg.damage * player.power, friendly: true, time: 0.45, fuse: 0.6 }); }
    if (id === 'boomerang') { this.boomerang(player, cfg); sfx('throw'); }
    if (id === 'treesword') { player.tree = cfg.time; player.swingWait = 0; sfx('outfit'); game.fx.burst(player.x, 1, player.z, { n: 24, colors: [0x2a9d5a, 0xffc93c, 0xe2273b], up: 5 }); game.fx.ring(player.x, player.z, 1.6, 0x4be07a); }
    player.itemWait = cfg.wait * player.s.wait * (OUTFITS[player.outfit].itemWait || 1); player.itemTotal = player.itemWait;
  }
  // Flies out, turns round, and follows its elf home. It can hit everybody once on each trip, and brings hearts back with it.
  boomerang(player, cfg) { const obj = thing('boomerang'), a = player.angle; obj.scale.setScalar(1.35 * (cfg.size || 1)); this.game.scene.add(obj); this.rangs.push({ src: this.game.tally.src, obj, player, x: player.x + Math.sin(a) * 0.4, z: player.z + Math.cos(a) * 0.4, a, gone: 0, reach: cfg.reach, speed: cfg.speed, damage: cfg.damage * (cfg.weapon ? 1 : player.power), weapon: cfg.weapon, size: cfg.size || 1, onHit: cfg.hit, back: false, hit: new Set(), t: 0 }); }
  stepBoomerangs(dt) {
    const { game } = this; this.rangs = this.rangs.filter(b => {
      const p = b.player; b.t += dt; if (b.back) b.a = Math.atan2(p.x - b.x, p.z - b.z); const slow = b.back ? Math.min(1, 0.35 + b.t * 2.2) : Math.max(0.35, 1 - (b.gone / b.reach) ** 3), d = b.speed * slow * dt, nx = b.x + Math.sin(b.a) * d, nz = b.z + Math.cos(b.a) * d;
      const turn = () => { b.back = true; b.t = 0; b.hit.clear(); }; if (!b.back && game.world.blocked(nx, nz, 0.2, true)) turn(); else { b.x = nx; b.z = nz; b.gone += d; if (!b.back && b.gone >= b.reach) turn(); }
      for (const e of [...game.enemies]) if (e.state !== 'dying' && !b.hit.has(e) && gap(e, b.x, b.z) < e.radius + 0.42 * b.size) { b.hit.add(e); game.tally.as(b.src, () => { e.hurt(b.damage, 'item', b.x - Math.sin(b.a), b.z - Math.cos(b.a), 5); b.onHit?.(e); }); }
      for (const q of [...game.pickups]) if (q.kind === 'heart' && q.t > 0.5 && Math.hypot(q.x - b.x, q.z - b.z) < 0.7 && p.s.health < p.maxHealth && !p.down) game.collect(p, q);
      b.obj.position.set(b.x, 0.8, b.z); b.obj.rotation.y -= dt * 22; const home = b.back && Math.hypot(p.x - b.x, p.z - b.z) < 0.55; if (home) sfx('land'); if (home || (b.back && b.t > 5)) { game.scene.remove(b.obj); return false; } return true;
    });
  }
  shoot({ from, angle, speed, model, damage, friendly = false, snow = false, bounces = 0, size = 1, r = 0.28, y = 0.75, life = 4, dizzy = false, hit = null, seek = null, onGone = null, by = null }) {
    const obj = thing(model); obj.scale.setScalar(size); obj.rotation.y = angle; const d = (from.radius || 0.3) + 0.25;
    this.shots.push({ obj, x: from.x + Math.sin(angle) * d, z: from.z + Math.cos(angle) * d, y, vx: Math.sin(angle) * speed, vz: Math.cos(angle) * speed, r: r * size, damage, friendly, snow, bounces, model, life, dizzy, hit, seek, onGone, by, owner: from, src: this.game.tally.src }); this.game.scene.add(obj); if (!friendly) sfx('throw');
  }
  lob({ from, to, model, r, damage, friendly = false, snow = false, ice = 0, time = 1.1, fuse = 0, size = 1, y = 1, dizzy = false }) {
    const { game } = this, obj = typeof model === 'function' ? model() : thing(model), spot = { x: to.x, z: to.z, r }; obj.scale.setScalar(size); game.scene.add(obj); game.fx.warn(spot, time + fuse, friendly ? 0x5bff9c : 0xff2b2b);
    if (!friendly) game.dangers.push({ s: spot, end: game.clock + time, by: from }); sfx('throw'); this.lobs.push({ obj, x0: from.x, z0: from.z, y, spot, t: 0, time, fuse, damage, friendly, snow, ice, model, dizzy, owner: from, src: game.tally.src });
  }
  update(dt) {
    const { game } = this, { world, fx } = game; this.stepBoomerangs(dt);
    this.shots = this.shots.filter(s => {
      if (!s.friendly && game.stopped > 0) return true;                                  // time stands still
      if (s.seek && game.enemies.includes(s.seek) && s.seek.state !== 'dying') { const v = Math.hypot(s.vx, s.vz), a = Math.atan2(s.seek.x - s.x, s.seek.z - s.z); s.vx = Math.sin(a) * v; s.vz = Math.cos(a) * v; }
      const nx = s.x + s.vx * dt, nz = s.z + s.vz * dt; s.life -= dt; let gone = s.life <= 0;
      const hitX = world.blocked(nx, s.z, s.r * 0.6, !s.by), hitZ = world.blocked(s.x, nz, s.r * 0.6, !s.by);
      if (hitX || hitZ) { if (s.bounces > 0) { s.bounces--; if (hitX) s.vx *= -1; if (hitZ) s.vz *= -1; sfx('land'); } else gone = true; } else { s.x = nx; s.z = nz; }
      if (s.friendly) { const e = game.enemies.find(q => q.state !== 'dying' && gap(q, s.x, s.z) < q.radius + s.r); if (e) { game.tally.as(s.src, () => { e.hurt(s.damage, 'item', s.x - s.vx, s.z - s.vz, 7); s.hit?.(e); }); gone = true; } }
      else for (const p of game.targets(s.owner)) if (p !== s.by && !p.down && Math.hypot(p.x - s.x, p.z - s.z) < p.radius + s.r) { game.tally.foe = s.owner; (p.struck || p.hurt).call(p, s.damage, s.x - s.vx, s.z - s.vz, { snow: s.snow, dizzy: s.dizzy }); game.tally.foe = null; gone = true; }
      s.obj.position.set(s.x, s.y + (s.model === 'bauble' ? Math.abs(Math.sin(s.life * 6)) * 0.35 - 0.2 : 0), s.z); if (s.model === 'arrow') s.obj.rotation.y = Math.atan2(s.vx, s.vz); else { s.obj.rotation.x += dt * 5; s.obj.rotation.z += dt * 4; }
      if (gone) { if (s.onGone) game.tally.as(s.src, () => s.onGone(s)); game.scene.remove(s.obj); fx.burst(s.x, s.y, s.z, { n: 10, colors: s.model.includes('ball') ? [0xffffff, 0xcfeaff] : s.model === 'gravyshot' ? [0x7a3f18, 0x9a5526, 0xc27a3c] : s.model === 'moonbeam' ? [0xfff0a8, 0xb48cff] : [0xffc93c, 0xe2273b], speed: 2.5 }); if (s.friendly || s.model.includes('ball')) sfx('splat'); }
      return !gone;
    });
    this.lobs = this.lobs.filter(l => {
      if (!l.friendly && game.stopped > 0) return true;
      l.t += dt; const k = Math.min(1, l.t / l.time); l.obj.position.set(l.x0 + (l.spot.x - l.x0) * k, l.y * (1 - k) + 0.15 + Math.sin(k * Math.PI) * 2.6, l.z0 + (l.spot.z - l.z0) * k); if (k < 1) l.obj.rotation.y += dt * 6; else l.obj.scale.multiplyScalar(1 + dt * 0.8);
      if (l.t < l.time + l.fuse) return true;
      game.scene.remove(l.obj); const cold = l.snow; fx.explosion(l.spot.x, l.spot.z, l.spot.r, cold ? [0xffffff, 0x9fe0ff, 0xffffff] : [0xffd76a, 0xff7aa0, 0xffffff]); sfx(cold ? 'splat' : 'boom'); fx.bump(0.1, l.spot);
      if (l.friendly) game.tally.as(l.src, () => { for (const e of [...game.enemies]) if (gap(e, l.spot.x, l.spot.z) < l.spot.r + e.radius) e.hurt(l.damage, 'item', l.spot.x, l.spot.z, 8); }); else game.strike(l.spot, l.damage, { x: l.spot.x, z: l.spot.z, owner: l.owner, cfg: { snow: l.snow, dizzy: l.dizzy } });
      if (l.ice) this.icePatch(l.spot.x, l.spot.z, l.spot.r, l.ice);
      return false;
    });
  }
  icePatch(x, z, r, seconds, color = 0x7cc8f2) {                          // slippery for a while, then it melts
    const patch = { x, z, r }, { game } = this, world = game.world, m = new T.Mesh(new T.CircleGeometry(r, 28), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.025, z);
    world.patches.push(patch); game.fx.play(m, seconds, k => { m.material.opacity = 0.75 * Math.min(1, (1 - k) * 4); }, () => { world.patches = world.patches.filter(p => p !== patch); });
  }
  clear() { [...this.shots, ...this.lobs, ...this.rangs].forEach(s => this.game.scene.remove(s.obj)); this.shots = []; this.lobs = []; this.rangs = []; }
}
