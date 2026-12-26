// ---------------------------------------------------------------------------
// stronger.js: what a high level changes, in both games.
//   growth()  play again with the levels you have, and the monsters have been training too
//   jingle()  the Jingle Boom: a ring of golden bells that rolls out and hits everybody it touches
// ---------------------------------------------------------------------------

// over = how many levels you are above the usual level for this floor (0 = nothing changes).
// Upgrades multiply each other, so health grows faster and faster (over squared), or every game would be easier than the last.
export const GROW = { health: 0.09, faster: 0.0035, damage: 0.09, xp: 0.025, pace: 0.008, monsterEvery: 6, mostMonsters: 3 };
export const growth = over => ({ health: 1 + over * GROW.health + over ** 2 * GROW.faster, damage: 1 + over * GROW.damage, xp: Math.min(2, 1 + over * GROW.xp), pace: Math.min(1.2, 1 + over * GROW.pace), extra: Math.min(GROW.mostMonsters, Math.ceil(over / GROW.monsterEvery)) });

// From this level you have it. Every few levels it reaches further, up to the most.
export const JINGLE = { level: 8, wait: 14, damage: 2.5, reach: 3.6, further: 0.2, most: 6.5, speed: 11 };
export const hasJingle = s => s.level >= JINGLE.level;
export const jingleReach = level => Math.min(JINGLE.most, JINGLE.reach + (level - JINGLE.level) * JINGLE.further);
export function jingle(game, p, damage, how, near = () => true) {
  const { fx } = game, { x, z } = p, far = jingleReach(p.s.level), gold = [0xffc93c, 0xfff1a8, 0xe2273b, 0xffffff];
  [far, far * 0.7, far * 0.4].forEach((r, i) => fx.ring(x, z, r, gold[i], far / JINGLE.speed + i * 0.08)); fx.bump(0.2, p);
  for (let k = 1; k <= 3; k++) game.after(far * k / 3 / JINGLE.speed, () => { for (let i = 0; i < 10; i++) { const a = (i + k / 2) * Math.PI / 5, r = far * k / 3; fx.burst(x + Math.sin(a) * r, 0.5, z + Math.cos(a) * r, { n: 3, colors: gold, speed: 2, up: 4, size: 0.07 }); } });
  // The ring takes a moment to get there, so the nearest are hit first.
  for (const e of [...game.enemies]) { const d = Math.hypot(e.x - x, e.z - z); if (near(e) && d < far + e.radius) game.after(d / JINGLE.speed, () => { if (game.enemies.includes(e) && e.state !== 'dying') e.hurt(damage, how, x, z, 9); }); }
}
