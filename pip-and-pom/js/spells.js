// ---------------------------------------------------------------------------
// spells.js: magic. You find it when you play again, and every spell uses mana, which comes back slowly.
// The list of spells is in config.js. CAST says what each one does.
// ---------------------------------------------------------------------------
import { SPELLS } from './config.js';
import { dist } from '../../game/js/actor.js';
import { sfx } from './audio.js';

const foes = p => p.game.enemies.filter(e => e.room === p.room && e.state !== 'dying' && !e.invincible).sort((a, b) => dist(a, p) - dist(b, p));
const near = (p, r) => foes(p).filter(e => dist(e, p) < r + e.radius);
// A boss shakes it off quickly, and cannot be stopped again for a while.
const still = (e, how, seconds) => { const { clock } = e.game; if (e.isBoss) { if (e.warm > clock) return; e.warm = clock + 9; } e[how](e.isBoss ? seconds * 0.35 : seconds); };
export const canCast = (p, id) => p.s.spells.includes(id) && p.mana >= SPELLS[id].mana;

const CAST = {
  missile: (p, o, power) => { const [e] = near(p, o.reach); p.game.items.shoot({ from: p, angle: e ? Math.atan2(e.x - p.x, e.z - p.z) : p.angle, speed: 10, model: 'moonbeam', damage: power * o.damage, friendly: true, size: 1.1, life: 1.6, seek: e }); },
  fire: (p, o, power) => { const { game } = p; sfx('throw'); game.items.shoot({ from: p, angle: p.angle, speed: 8.5, model: 'flame', damage: power * 0.5, friendly: true, size: 1.7, life: 1.1, onGone: s => { sfx('boom'); game.fx.bump(0.12, s); game.fx.explosion(s.x, s.z, o.reach, [0xff7a2c, 0xffc93c, 0xe2273b]); for (const e of foes(p)) if (dist(e, s) < o.reach + e.radius) e.hurt(power * o.damage, 'item', s.x, s.z, 8); } }); },
  ice: (p, o, power) => { sfx('ice'); p.game.fx.ring(p.x, p.z, o.reach, 0x9fe8ff, 0.5); for (const e of near(p, o.reach)) { e.hurt(power * o.damage, 'item', p.x, p.z, 2); if (e.state !== 'dying') still(e, 'freeze', o.time); } },
  sleep: (p, o) => { sfx('bells'); p.game.fx.ring(p.x, p.z, o.reach, 0xb48cff, 0.8); for (const e of near(p, o.reach)) still(e, 'doze', o.time); },
  bolt: (p, o, power) => { const { fx } = p.game; let from = p; sfx('thunder'); for (const e of near(p, o.reach).slice(0, o.most)) { for (let i = 0; i <= 7; i++) fx.burst(from.x + (e.x - from.x) * i / 7, 0.9, from.z + (e.z - from.z) * i / 7, { n: 2, colors: [0xffe14a, 0xffffff], speed: 1.5, up: 1 }); from = { x: e.x, z: e.z }; e.hurt(power * o.damage, 'item', p.x, p.z, 4); } },
  time: (p, o) => { sfx('drum1'); sfx('magic'); p.game.fx.ring(p.x, p.z, 9, 0xfff1a8, 0.8); p.game.stopTime(o.time); },
  giant: (p, o) => { const q = p.game.pets.find(q => q.owner === p); q.huge = o.time; q.stomp = 0.3; sfx('growl'); p.game.fx.explosion(q.x, q.z, 1.8, [0xff8a1f, 0xffffff, 0xffc93c]); },
};
export function cast(p, id = p.s.spell) {
  const o = SPELLS[id], { game } = p; if (!o || !p.s.spells.includes(id) || p.castWait > 0 || (id === 'time' && game.stopped > 0)) return false;
  if (p.mana < o.mana) { sfx('no'); game.fx.text(p.x, 1.8, p.z, 'Not enough mana!', 'ice'); p.castWait = 0.4; return false; }
  if (id === 'giant' && !game.pets.some(q => q.owner === p)) { if (p.s.petAway && game.petOf(p)) game.callPet(p); else { sfx('no'); game.hud.toast(p.i, 'You need a pet for this spell!'); } p.castWait = 0.4; return false; }
  p.mana -= o.mana; p.castWait = 0.35; p.swing = 0.2; sfx('magic'); game.fx.burst(p.x, 1, p.z, { n: 12, colors: [o.color, 0xffffff], speed: 2.5, up: 4 }); CAST[id](p, o, p.s.sword * p.power); return true;
}
