// ---------------------------------------------------------------------------
// weapons.js: how the weapons from the Workshop work. The lists of weapons are in parts.js.
//   shape = where and how it hits      made of = small changes      magic = what happens to whoever it hits
// ---------------------------------------------------------------------------
import { PLAYER } from './config.js';
import { newStats } from './player.js';
import { weaponColor } from './makers.js';
import { MADE_OF, WEAPONS } from './parts.js';
import { dist } from '../../game/js/actor.js';
import { popUp } from './dark.js';
import { drench, gap, poison, strikeWith } from './elements.js';
import { sfx } from './audio.js';

// The numbers an elf starts with, from its design.
export const heroStats = d => ({ ...newStats(), design: d, health: d.health, maxHealth: d.health, sword: d.strength, tough: d.tough, item: d.item, friend: d.friend === 'yes' ? 1 : 0, outfit: d.gift, outfits: [d.gift], spells: [...(d.spells || [])], spell: d.spells?.[0] || null, mana: d.mana ?? 100 });

// What the last hero won (levels, cards, items) goes on top of the numbers of the next one.
export const keepStats = (d, old) => { const n = heroStats(d), was = heroStats(old.design), out = { ...old, design: d, outfit: n.outfit, outfits: n.outfits, item: old.item === was.item ? n.item : old.item }; for (const k of ['maxHealth', 'sword', 'tough', 'friend', 'mana']) out[k] = n[k] + old[k] - was[k]; out.spells = [...new Set([...n.spells, ...(old.spells || []).filter(k => !was.spells.includes(k))])]; out.spell = out.spells.includes(old.spell) ? old.spell : out.spells[0] || null; return JSON.parse(JSON.stringify(out)); };

export function useWeapon(player) {
  const { game, s } = player, d = player.arms, w = WEAPONS[d.weapon], m = MADE_OF[d.made], color = weaponColor(d);
  if (w.throws && game.items.rangs.some(b => b.player === player && b.weapon)) return;                 // wait until it comes back
  const damage = s.sword * player.might * w.damage * (m.damage || 1) * (d.power === 'none' ? 1.15 : 1), wide = (w.radius || 1) * (m.radius || 1), reach = m.reach || 1, hit = e => { magic(player, e, damage); strikeWith(player, e, damage); };
  player.swingWait = PLAYER.swordWait * w.wait * (m.wait || 1); player.swing = 0.2; player.flip = !player.flip; sfx('swing');
  // The gravy comes out in one long squirt.
  if (w.squirts) { for (let i = 0; i < w.squirts; i++) game.after(i * 0.06, () => { if (player.down || game.state !== 'playing') return; game.items.shoot({ from: player, angle: player.angle + Math.sin(i * 2.3 + player.angle * 9) * 0.07, speed: 10, model: 'gravyshot', damage, friendly: true, size: (0.75 + i % 3 * 0.15) * (m.radius || 1), life: 0.6 * reach, hit: e => { drench(e, 0.16); hit(e); } }); }); sfx('splat'); return; }
  if (w.shoots) { const n = w.fan || 1; for (let i = 0; i < n; i++) game.items.shoot({ from: player, angle: player.angle + (i - (n - 1) / 2) * 0.32, speed: 9, model: w.shoots, damage, friendly: true, size: 0.75 * (m.radius || 1), life: 0.75 * reach, hit }); sfx('throw'); return; }
  if (w.throws) { game.items.boomerang(player, { reach: w.throws * reach, speed: 10, damage, weapon: true, size: m.radius || 1, hit }); sfx('throw'); return; }
  const far = w.reach * reach, x = player.x + Math.sin(player.angle) * far, z = player.z + Math.cos(player.angle) * far;
  game.fx.slash(player.x, player.z, player.angle, player.flip); if (d.weapon !== 'dagger') game.fx.ring(x, z, wide, color, 0.22);
  if (d.weapon === 'hammer') { sfx('thump'); game.fx.bump(0.06, player); }
  // A long weapon also hits what is close by, all along its length.
  for (const e of [...game.enemies]) { const near = [1, 0.5].some(k => gap(e, player.x + Math.sin(player.angle) * far * k, player.z + Math.cos(player.angle) * far * k) < wide * (k < 1 ? 0.7 : 1) + e.radius); if (near && e.state !== 'dying') { e.hurt(damage, 'sword', player.x, player.z, w.push); hit(e); } }
}

// The magic of a weapon, or of a pet.
export function magic(player, e, damage) {
  const { game } = player, { power } = player.arms, now = game.clock, alive = e.state !== 'dying' && !e.invincible;
  if (power === 'hug') { player.hugs = (player.hugs || 0) + damage * 0.12; if (player.hugs >= 1) { player.heal(Math.floor(player.hugs)); player.hugs %= 1; } }
  if (power === 'boom' && (player.booms = (player.booms || 0) + 1) % 3 === 0) { game.fx.explosion(e.x, e.z, 1.7, [0xff5fa8, 0xffc93c, 0xffffff]); sfx('boom'); for (const q of [...game.enemies]) if (q.state !== 'dying' && q !== e && dist(q, e) < 1.7 + q.radius) q.hurt(damage * 0.8, 'item', e.x, e.z, 8); if (alive) e.hurt(damage * 0.8, 'item', player.x, player.z, 8); }
  if (power === 'zap') { const next = game.enemies.filter(q => q !== e && q.room === e.room && q.state !== 'dying' && dist(q, e) < 4).sort((a, b) => dist(a, e) - dist(b, e))[0]; if (next) { for (let i = 0; i <= 6; i++) game.fx.burst(e.x + (next.x - e.x) * i / 6, 0.8, e.z + (next.z - e.z) * i / 6, { n: 2, colors: [0xffe14a, 0xffffff], speed: 1.5, up: 1 }); next.hurt(damage * 0.5, 'item', e.x, e.z, 3); } }
  if (!alive) return;
  if (power === 'glitch' && !e.isBoss && Math.random() < 0.35) { const R = e.room, at = game.world.freeSpot(R.x0 + 1 + Math.random() * (R.x1 - R.x0 - 2), R.z0 + 1 + Math.random() * (R.z1 - R.z0 - 2), e.radius), puff = () => game.fx.burst(e.x, 0.8, e.z, { n: 14, colors: [0x39f3ff, 0xff3fd0, 0xffffff], speed: 3, up: 2 }); puff(); e.cancel(); e.x = at.x; e.z = at.z; puff(); game.fx.text(e.x, 2, e.z, 'Bzzt!', 'ice'); sfx('portal'); }
  if (power === 'scare' && !(e.brave > now)) { e.brave = now + 5; e.cancel(); if (e.isBoss) { e.pause = Math.max(e.pause || 0, 0.8); } else { e.set('walk'); e.flee = 1.8; } game.fx.text(e.x, 2, e.z, 'Aaah!', 'ice'); sfx('whisper'); }
  if (power === 'roots' && !(e.held > now)) { e.held = now + 4; const s = { x: e.x, z: e.z }; popUp(game, s, 0.9); sfx('root'); for (let i = 1; i <= 8; i++) game.after(i * 0.2, () => { if (e.state === 'dying' || e.isBoss) return; e.x = s.x; e.z = s.z; }); e.hurt(damage * 0.35, 'item', e.x, e.z, 0); }
  if (power === 'poison') poison(e, damage);
  if (power === 'freeze' && !(e.warm > now)) { e.warm = now + (e.isBoss ? 9 : 4); e.freeze(e.isBoss ? 0.8 : 1.6); }          // then it cannot be frozen again for a while
  if (power === 'fire' && !(e.burning > now)) { e.burning = now + 1.9; for (let i = 1; i <= 3; i++) game.after(i * 0.6, () => { if (!game.enemies.includes(e) || e.state === 'dying') return; game.fx.burst(e.x, 0.8, e.z, { n: 8, colors: [0xff7a2c, 0xffc93c], speed: 2, up: 4 }); e.hurt(Math.max(1, damage * 0.2), 'item', e.x, e.z, 0); }); }
  if (power === 'shrink' && !e.small) { e.small = true; const k = e.isBoss ? 0.85 : 0.6; e.size *= k; for (const c of new Set([e.cfg, e.base].filter(Boolean))) { c.damage = Math.max(1, Math.round(c.damage * k)); } game.fx.text(e.x, 2, e.z, 'Eek!', 'xp'); sfx('pop'); }
}
