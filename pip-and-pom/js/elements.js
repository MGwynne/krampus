// ---------------------------------------------------------------------------
// elements.js: the suits made of fire, ice, wind and lightning. The ghosts of the first four bosses have them.
//   wiggle(p, t)          makes the flames flicker and the tornado turn. p = the moving parts of the model
//   aura(player, dt)      what happens all the time while you wear one
//   strikeWith(player, e, damage)   what your weapon does as well, every time it hits
// ---------------------------------------------------------------------------
import { dist } from '../../game/js/actor.js';
import { sfx } from './audio.js';
import * as T from '../../game/lib/three.module.js';

const FIRE = [0xff7a2c, 0xffc93c, 0xe2273b], SNOW = [0xffffff, 0xbfe9ff, 0x7fd0ff], BLUE = [0x2f6bff, 0x39c8ff, 0xe6fbff], WIND = [0xe8f6f0, 0xbfe0d8, 0xffffff], BOLT = [0xffe14a, 0xffffff, 0x9fd8ff];
// How far is it from here to a baddie? The snake counts all along its tail.
export const gap = (e, x, z) => (e.gap ? e.gap(x, z) : Math.hypot(e.x - x, e.z - z));
const others = (e, far) => e.game.enemies.filter(q => q !== e && q.room === e.room && !['dying', 'sleep'].includes(q.state) && dist(q, e) < far + q.radius).sort((a, b) => dist(a, e) - dist(b, e));

export function wiggle(p, t) {
  p.licks?.forEach((l, i) => { l.scale.y = 0.85 + 0.3 * Math.sin(t * 8 + i * 2.1) + 0.15 * Math.sin(t * 13 + i); l.rotation.z = Math.sin(t * 5 + i) * 0.16; });
  p.whirl?.forEach((w, i) => { w.rotation.y = -t * (7 - i * 0.7); w.position.x = Math.sin(t * 3 + i * 0.9) * 0.035 * i; w.position.z = Math.cos(t * 2.6 + i * 0.9) * 0.035 * i; });
  p.drift?.forEach((d, i) => { d.rotation.y = t * (i % 2 ? -1.1 : 1.5); d.position.y = Math.sin(t * 2 + i * 2) * 0.06; });
  p.sparks?.forEach((s, i) => { s.rotation.y = t * (1.4 + i * 0.3) + i * 2; s.scale.setScalar(0.9 + 0.2 * Math.sin(t * 4 + i * 1.7)); });
}

// Fire: it goes on burning, and jumps over to whoever is standing next to it.
function burn(p, e, damage, jumps, colors = FIRE) {
  const { game } = p; if (e.state === 'dying' || e.burning > game.clock) return; e.burning = game.clock + 2.6; let t = 0, n = 0;
  game.fx.play(null, 2.4, (k, dt) => {
    if (e.state === 'dying' || !game.enemies.includes(e)) return; dt ||= 1 / 60; t += dt; if (Math.random() < dt * 26) game.fx.burst(e.x, 0.5 + Math.random() * 0.6 * e.size, e.z, { n: 1, colors, speed: 0.6, up: 3, grav: -1, life: 0.5, size: 0.13, spread: e.radius * 0.8 });
    if (t > 0.55) { t = 0; n++; e.hurt(Math.max(1, damage * 0.16), 'item', e.x, e.z, 0); if (n === 2 && jumps > 0) for (const q of others(e, colors === BLUE ? 3.4 : 1.9).slice(0, 2)) burn(p, q, damage, jumps - 1, colors); }
  });
}
// Wind: up they go, round and round, and down with a bump.
function lift(p, e, damage) {
  const { game } = p; if (e.state === 'dying' || e.flew > game.clock) return; if (e.isBoss) { e.flew = game.clock + 1.5; game.fx.ring(e.x, e.z, 1.8, 0xe8f6f0, 0.4); e.hurt(damage * 0.35, 'item', p.x, p.z); return; }
  e.flew = game.clock + 3; e.cancel(); const { update } = e, a = Math.atan2(e.x - p.x, e.z - p.z); let t = 0; sfx('dash'); game.fx.text(e.x, 2, e.z, 'Wheee!', 'ice');
  e.update = dt => {
    t += dt; const k = Math.min(1, t / 0.95); e.paint.update(dt); game.world.move(e, Math.sin(a) * 2.6 * dt, Math.cos(a) * 2.6 * dt, true); e.stayHome(); e.root.position.set(e.x, Math.sin(k * Math.PI) * 2.1, e.z); e.root.rotation.y += dt * 17; if (Math.random() < dt * 30) game.fx.burst(e.x, 0.3 + Math.random() * 1.4, e.z, { n: 1, colors: WIND, speed: 2.5, up: 0.6, life: 0.4 });
    if (k < 1) return; e.update = update; if (e.state !== 'dying') e.set('rest'); sfx('thump'); game.fx.ring(e.x, e.z, 1.3, 0xe8f6f0); for (const q of others(e, 1.2)) q.hurt(damage * 0.3, 'item', e.x, e.z, 5); e.hurt(damage * 0.45, 'item', e.x, e.z, 0);
  };
}
// The Fire Tornado: every few hits a whirl of flames runs off across the room, and picks up everybody on the way.
export function twister(p, damage) {
  const { game } = p, g = new T.Group(), a = p.angle, C = [0xff5a1f, 0xffa02e, 0xffe98a], M = C.map(color => new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })), rings = Array.from({ length: 7 }, (_, i) => { const m = new T.Mesh(new T.TorusGeometry(0.2 + i * 0.11, 0.06, 6, 18, 4.6), M[i % 3]); m.rotation.x = Math.PI / 2; const w = new T.Group(); w.position.y = 0.1 + i * 0.27; w.add(m); g.add(w); return w; });
  let x = p.x, z = p.z; const met = new Set(); sfx('wind'); game.fx.text(p.x, 2.3, p.z, 'FWOOOSH!', 'xp'); g.position.set(x, 0, z);
  game.fx.play(g, 1.5, (k, dt) => {
    dt ||= 1 / 60; const nx = x + Math.sin(a) * 6 * dt, nz = z + Math.cos(a) * 6 * dt; if (!game.world.blocked(nx, nz, 0.3)) { x = nx; z = nz; } g.position.set(x, 0, z); g.scale.setScalar(Math.min(1, k * 6, (1 - k) * 6) + 0.01); rings.forEach((w, i) => { w.rotation.y = -k * (26 - i * 2); }); if (Math.random() < dt * 40) game.fx.burst(x, Math.random() * 1.8, z, { n: 1, colors: FIRE, speed: 2.4, up: 2, grav: -1, life: 0.5 });
    for (const e of [...game.enemies]) if (!met.has(e) && !['dying', 'sleep'].includes(e.state) && gap(e, x, z) < 1.1 + e.radius) { met.add(e); burn(p, e, damage, 1); lift(p, e, damage); }
  }, () => { rings.forEach(w => w.children[0].geometry.dispose()); M.forEach(m => m.dispose()); });
}
const HIT = {
  firenado: (p, e, damage) => { burn(p, e, damage, 2); lift(p, e, damage); if ((p.blows = (p.blows || 0) + 1) % 5 === 0) twister(p, damage); },
  snowstorm: (p, e, damage) => { HIT.blizzard(p, e); HIT.storm(p, e, damage, q => { if (q.state !== 'dying' && !(q.warm > p.game.clock)) { q.warm = p.game.clock + (q.isBoss ? 8 : 3.5); q.freeze(q.isBoss ? 0.7 : 1.5); } }); },
  blueflame: (p, e, damage) => burn(p, e, damage * 1.2, 4, BLUE),
  flame: (p, e, damage) => burn(p, e, damage, 2),
  blizzard: (p, e) => { const { game } = p; if ((e.chills = (e.chills || 0) + 1) % 3 === 0 && e.state !== 'dying' && !(e.warm > game.clock)) { e.warm = game.clock + (e.isBoss ? 8 : 3.5); e.freeze(e.isBoss ? 0.7 : 1.8); sfx('ice'); } },
  tornado: lift,
  storm: (p, e, damage, also) => { const { game } = p; let from = e; const L = others(e, 4.2).slice(0, 2); if (L.length) sfx('zap'); for (const q of L) { for (let i = 0; i <= 7; i++) game.fx.burst(from.x + (q.x - from.x) * i / 7, 0.9, from.z + (q.z - from.z) * i / 7, { n: 2, colors: BOLT, speed: 1, up: 0.8, life: 0.35 }); q.hurt(damage * 0.45, 'item', from.x, from.z, 3); also?.(q); from = q; } },
};
export const strikeWith = (p, e, damage) => { if (!p.s.design && !p.s.body) HIT[p.outfit]?.(p, e, damage); };

const AURA = {
  flame: (p, dt) => { if (Math.random() < dt * 16) p.game.fx.burst(p.x, 0.5 + Math.random() * 0.8, p.z, { n: 1, colors: FIRE, speed: 0.5, up: 2.6, grav: -1, life: 0.55, size: 0.1, spread: 0.3 }); },
  // Brrr! Everybody who comes near you is slow.
  blizzard: (p, dt) => { const { game } = p; if (Math.random() < dt * 14) { const a = Math.random() * 6.283, r = 0.5 + Math.random() * 1.8; game.fx.burst(p.x + Math.sin(a) * r, 1.7, p.z + Math.cos(a) * r, { n: 1, colors: SNOW, speed: 1.2, up: 0.1, grav: 2.4, life: 1, size: 0.07 }); } for (const e of game.enemies) if (e.room === p.room && dist(e, p) < 2.6 + e.radius) e.slow = game.clock + 0.4; },
  // Whatever flies at you is blown back where it came from. Then the wind needs a moment.
  tornado: (p, dt) => { const { game } = p; if (Math.random() < dt * 12) game.fx.burst(p.x, 0.2, p.z, { n: 1, colors: WIND, speed: 3, up: 1.4, life: 0.45, size: 0.06 }); p.gust = (p.gust || 0) - dt; if (p.gust > 0) return; const s = game.items.shots.find(q => !q.friendly && !q.by && Math.hypot(q.x - p.x, q.z - p.z) < 1.5); if (!s) return; p.gust = 1.6; s.friendly = true; s.vx *= -1.3; s.vz *= -1.3; s.damage = Math.max(s.damage, p.s.sword); sfx('dash'); game.fx.ring(p.x, p.z, 1.5, 0xe8f6f0, 0.3); game.fx.text(p.x, 2, p.z, 'Whoosh!', 'ice'); },
  storm: (p, dt) => { if (Math.random() < dt * 5) { const a = Math.random() * 6.283; for (let i = 0; i < 4; i++) p.game.fx.burst(p.x + Math.sin(a + i * 0.25) * (0.35 + i * 0.12), 0.4 + i * 0.25, p.z + Math.cos(a + i * 0.25) * (0.35 + i * 0.12), { n: 1, colors: BOLT, speed: 0.3, up: 0.3, grav: 0, life: 0.3, size: 0.07 }); } },
};
Object.assign(AURA, {
  firenado: (p, dt) => { AURA.flame(p, dt); AURA.tornado(p, dt); }, snowstorm: (p, dt) => { AURA.blizzard(p, dt); AURA.storm(p, dt); },
  blueflame: (p, dt) => { if (Math.random() < dt * 16) p.game.fx.burst(p.x, 0.5 + Math.random() * 0.8, p.z, { n: 1, colors: BLUE, speed: 0.5, up: 2.6, grav: -1, life: 0.6, size: 0.1, spread: 0.3 }); },
});
export const aura = (p, dt) => { if (!p.s.design && !p.s.body && !p.down) AURA[p.outfit]?.(p, dt); };
