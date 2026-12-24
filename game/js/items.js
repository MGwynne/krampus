// ---------------------------------------------------------------------------
// items.js: the four special items, plus everything that flies through the air.
// ---------------------------------------------------------------------------
import * as T from '../lib/three.module.js';
import { ITEMS } from './config.js';
import { add, peppermint } from './models.js';
import { sfx } from './audio.js';

export class Items {
  constructor(game) { this.game = game; this.shots = []; this.bubble = null; }

  use(player) {
    const { game } = this, id = player.s.item, cfg = ITEMS[id];
    if (!cfg) return;                                       // nothing equipped: the button does nothing
    if (player.itemWait > 0) { sfx('bad'); return; }
    if (id === 'heart' && player.s.health >= player.s.maxHealth) { game.hud.toast('You are already at full health.'); return; }
    player.itemWait = cfg.cooldown * player.s.itemSpeed;
    const f = player.front, power = (cfg.damage || 0) * player.s.magic;
    if (id === 'snowball') {
      sfx('throw');
      const g = new T.Group(); add(g, 'sph', [0.24, 14], 0xffffff, [0, 0, 0], { glow: 0.25 }); add(g, 'sph', [0.3, 14], 0x9fe0ff, [0, 0, 0], { opacity: 0.35 });
      this.shoot({ x: player.x + f.x * 0.4, z: player.z + f.z * 0.4, vx: f.x * 11, vz: f.z * 11, r: 0.28, obj: g, friendly: true, damage: power, trail: [0xffffff, 0xbfeaff] });
    } else if (id === 'heart') player.heal(cfg.heal);
    else if (id === 'shield') {
      player.shieldTime = cfg.time; sfx('ice');
      const g = new T.Group(); add(g, 'gem', [0.95, 1], 0x8fe3ff, [0, 0.7, 0], { opacity: 0.32 });
      for (let i = 0; i < 6; i++) add(g, 'gem', [0.12], 0xd8f7ff, [Math.sin(i * 1.047) * 0.95, 0.5 + (i % 2) * 0.5, Math.cos(i * 1.047) * 0.95], { glow: 0.5 });
      game.fx.play(g, cfg.time, (k, dt) => { g.position.set(player.x, 0, player.z); g.rotation.y += (dt || 0) * 2.5; g.visible = k < 0.8 || Math.floor(k * 60) % 2 === 0; });
    } else if (id === 'peppermint') {
      sfx('throw');
      const d = Math.min(3, game.room.reach(player.x, player.z, player.angle, 0.2, 3)), x = player.x + f.x * d, z = player.z + f.z * d;
      const m = peppermint(0.24); game.fx.warn({ x, z, r: cfg.radius }, 0.65, 0x5bff9c);
      this.lob(m, player.x, 1, player.z, x, z, 0.4, () => {
        game.fx.play(m.clone(), 0.25, null, null).obj.position.set(x, 0.2, z);
        game.after(0.25, () => {
          sfx('boom'); game.fx.bump(0.18); game.fx.explosion(x, z, cfg.radius, [0xffffff, 0xff3049, 0xffc2cc]);
          for (const e of [...game.enemies]) if (Math.hypot(e.x - x, e.z - z) < cfg.radius + e.radius) e.hurt(power, 'magic', x, z);
          for (const t of game.things) if (t.onBlast && Math.hypot(t.x - x, t.z - z) < cfg.radius + 0.6) t.onBlast();
        });
      });
    }
  }

  // A straight-flying shot: {x, z, vx, vz, r, obj, damage, friendly}
  shoot(s) { s.y = s.y ?? 0.7; s.life = 4; this.shots.push(s); this.game.scene.add(s.obj); s.obj.position.set(s.x, s.y, s.z); return s; }

  // Something thrown in an arc that lands at (tx, tz).
  lob(obj, x, y, z, tx, tz, time, landed) {
    this.game.fx.play(obj, time, k => {
      obj.position.set(x + (tx - x) * k, y * (1 - k) + 0.15 * k + Math.sin(k * Math.PI) * 1.7, z + (tz - z) * k); obj.rotation.x = k * 9; obj.rotation.z = k * 5;
    }, landed);
  }

  update(dt) {
    const { game } = this, p = game.player;
    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.z += s.vz * dt;
      s.obj.position.set(s.x, s.y, s.z); s.obj.rotation.y += dt * 9; if (s.tumble) s.obj.rotation.x += dt * 7;
      if (s.trail && Math.random() < 0.6) game.fx.burst(s.x, s.y, s.z, { n: 1, colors: s.trail, speed: 0.4, up: 0.4, grav: 1, size: 0.07, life: 0.4 });
      if (s.friendly) {
        const e = game.enemies.find(q => Math.hypot(q.x - s.x, q.z - s.z) < q.radius + s.r);
        if (e) { e.hurt(s.damage, 'magic', s.x - s.vx, s.z - s.vz); s.life = 0; sfx('ice'); }
      } else if (Math.hypot(p.x - s.x, p.z - s.z) < p.radius + s.r) { if (!s.harmless) p.hurt(s.damage, s.x - s.vx, s.z - s.vz); s.life = 0; }
      if (game.room.blocked(s.x, s.z, s.r * 0.5, true)) s.life = 0;
      if (s.life <= 0) { game.scene.remove(s.obj); game.fx.burst(s.x, s.y, s.z, { n: 9, colors: s.trail || [0xffffff], speed: 2.5 }); }
    }
    this.shots = this.shots.filter(s => s.life > 0);
  }
  clear() { this.shots.forEach(s => this.game.scene.remove(s.obj)); this.shots = []; }
}
