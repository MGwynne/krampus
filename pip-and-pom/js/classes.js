// ---------------------------------------------------------------------------
// classes.js: the suits with something special on USE: the fighter, the wizard, the cleric, the rogue, and the Dungeon Master's
// Cloak. The numbers are in config.js (use, wait, damage...). Also the dice in the dungeon: one hit in twenty is a lucky one.
// ---------------------------------------------------------------------------
import { OUTFITS } from './config.js';
import { dist } from '../../game/js/actor.js';
import { thing } from './models.js';
import { sfx } from './audio.js';

const GOLD = 0xffc93c, WHITE = 0xffffff, PARTY = [0xff4b5c, 0xffc93c, 0x4be07a, 0x4da6ff, 0xffffff];
const near = (p, r) => p.game.enemies.filter(e => e.room === p.room && e.state !== 'dying' && dist(e, p) < r + e.radius).sort((a, b) => dist(a, p) - dist(b, p));
const hitAll = (p, r, k, push = 7) => { for (const e of near(p, r)) e.hurt(p.s.sword * p.might * k, 'item', p.x, p.z, push); };
const bless = (p, o) => { const { fx } = p.game; sfx('heal'); sfx('bells'); fx.ring(p.x, p.z, o.range, GOLD, 0.7); fx.ring(p.x, p.z, o.range * 0.6, WHITE, 0.5); for (let i = 0; i < 12; i++) fx.burst(p.x + Math.sin(i * 0.524) * o.range * 0.8, 0.2, p.z + Math.cos(i * 0.524) * o.range * 0.8, { n: 3, colors: [GOLD, WHITE, 0xff9ac0], speed: 1, up: 5 }); for (const q of p.game.players) if (dist(p, q) < o.range) { if (q.down) q.getUp(0.5); else q.heal(o.amount); } };
const missiles = (p, n, k) => { const L = near(p, 9); sfx('magic'); for (let i = 0; i < n; i++) p.game.after(i * 0.12, () => { const e = L[i % Math.max(1, L.length)]; p.game.items.shoot({ from: p, angle: p.angle + (i - (n - 1) / 2) * 0.55, speed: 9, model: 'moonbeam', damage: p.s.sword * p.power * k, friendly: true, seek: e || null, size: 1.2, life: 2.2 }); }); };
const whirl = (p, o) => { const { game: g } = p; p.whirl = 0.75; p.shield = Math.max(p.shield, 0.9); for (let i = 0; i < 3; i++) g.after(i * 0.25, () => { if (p.down || g.state !== 'playing') return; sfx('spin'); g.fx.ring(p.x, p.z, o.range, 0xd8ecff, 0.3); hitAll(p, o.range, o.damage); }); };
const vanish = (p, o) => { p.hidden = o.time; sfx('whisper'); p.game.fx.burst(p.x, 0.8, p.z, { n: 40, colors: [0x3a3350, 0x6a5f8a, 0x9a8fc0], speed: 3, up: 2, grav: 1, life: 1.1 }); p.game.fx.text(p.x, 2, p.z, 'Poof!', 'ice'); p.paint.veil('elf'); };

// What the Dungeon Master's Cloak does. The number on the die says which one.
const ROLLS = [
  [1, 'Oops! Confetti.', p => { sfx('squeal'); p.game.fx.explosion(p.x, p.z, 1.6, PARTY); p.skillWait = Math.min(p.skillWait, 2); }],
  [5, 'Snack time!', p => { p.game.drop('heart', p.x + 1, p.z + 0.6); sfx('pop'); }],
  [9, 'Magic missiles!', p => missiles(p, 4, 1)], [13, 'Spin!', p => whirl(p, { range: 2.5, damage: 0.8 })], [16, 'Feel better!', p => bless(p, { range: 3.4, amount: 30 })],
  [19, 'Everybody dance!', p => { sfx('drum1'); p.game.fx.ring(p.x, p.z, 5, GOLD, 0.6); for (const e of near(p, 5)) if (e.state !== 'sleep') e.doze(e.isBoss ? 1.5 : 3.5, '♪ ♫'); }],
  [20, 'NATURAL TWENTY!', p => { sfx('boom'); sfx('firework'); p.game.fx.bump(0.3, p); for (let i = 1; i < 4; i++) p.game.fx.ring(p.x, p.z, i * 2, PARTY[i], 0.3 + i * 0.15); hitAll(p, 6, 4, 10); p.heal(20); }],
];
function roll(p, o, n = 1 + Math.floor(Math.random() * 20)) {
  const { game: g } = p, d = thing('d20'); sfx('drum2'); g.after(0.15, () => sfx('drum3')); g.fx.play(d, 0.55, k => { d.position.set(p.x, 1.9 + Math.sin(k * 3.14) * 0.9, p.z); d.rotation.set(k * 14, k * 11, 0); });
  g.after(0.55, () => { if (p.down || g.state !== 'playing') return; const [, text, fn] = ROLLS.find(r => n <= r[0]); g.fx.text(p.x, 2.6, p.z, `🎲 ${n}! ${text}`, 'xp'); fn(p); });
}
const DO = { whirl, missiles: (p, o) => missiles(p, 3, o.damage), bless, vanish, roll };
export const canUse = p => !!OUTFITS[p.outfit].use;
export function useClass(p) { const o = OUTFITS[p.outfit]; if (p.skillWait > 0) { sfx('no'); return; } p.skillWait = o.wait; p.cheer = 0.25; DO[o.use](p, o); }
export const rollFor = (p, n) => roll(p, OUTFITS.master20, n);                // the tests like to know what comes next
// Every picture: the wait, and somebody who has vanished.
export function stepClass(p, dt) {
  p.skillWait = Math.max(0, (p.skillWait || 0) - dt); if (p.outfit !== 'rogue' && !(p.hidden > 0) && !canUse(p)) return; if (p.whirl > 0 && !p.role) p.whirl = Math.max(0, p.whirl - dt);
  if (p.hidden > 0 && (p.hidden -= dt) <= 0) show(p);
}
export function show(p) { if (p.hidden === undefined) return; p.hidden = 0; p.paint.veil(null); }
// How much harder this swing is: out of hiding it is a sneaky one, and in the dungeon the dice can help you.
export function luck(p) {
  const { game: g } = p, o = OUTFITS[p.outfit];
  if (p.outfit === 'double' && (p.turns = (p.turns || 0) + 1) % o.every === 0) { sfx('good'); g.fx.text(p.x, 2.2, p.z, '× 2', 'xp'); return o.times; }
  if (p.outfit === 'roller') { const n = 1 + Math.floor(Math.random() * 6); g.fx.text(p.x, 2.2, p.z, `🎲 ${n}`, n === 6 ? 'xp' : 'ice'); if (n === 6) sfx('good'); return n === 6 ? o.high : n === 1 ? o.low : 1; }
  if (p.outfit === 'infinity' && (p.turns = (p.turns || 0) + 1) % o.every === 0) for (let i = 1; i <= o.echoes; i++) g.after(i * 0.16, () => { if (p.down || g.state !== 'playing') return; const k = 0.5 ** i; g.fx.ring(p.x, p.z, o.range, i % 2 ? GOLD : 0x9a5fe0, 0.25); if (i < 4) g.fx.text(p.x + (i - 2) * 0.5, 2 + i * 0.12, p.z, ['½', '¼', '⅛'][i - 1], 'xp'); hitAll(p, o.range, k, 2); });
  if (p.hidden > 0) { show(p); sfx('good'); g.fx.text(p.x, 2.2, p.z, 'Sneaky!', 'xp'); return OUTFITS.rogue.damage; }
  if (g.floor?.dice && !g.mine && !g.extra && Math.random() < 0.05) { sfx('good'); g.fx.text(p.x, 2.2, p.z, '🎲 20!', 'xp'); return 2; } return 1;
}
// The Christmas Pudding Suit: whoosh, blue flames all round you.
export function flambe(p) {
  const { game: g } = p, o = OUTFITS.pudding; sfx('spin'); sfx('magic'); g.fx.ring(p.x, p.z, o.range, 0x2f8bff, 0.4); for (let i = 0; i < 14; i++) g.fx.burst(p.x + Math.sin(i * 0.449) * o.range * 0.8, 0.3, p.z + Math.cos(i * 0.449) * o.range * 0.8, { n: 3, colors: [0x2f8bff, 0x9fe8ff, 0xffffff], speed: 1.2, up: 5, grav: 1 }); hitAll(p, o.range, o.damage);
}
