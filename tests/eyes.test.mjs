// Looking through the elf's own eyes, in both games. The view from above must stay exactly as it was.
import test, { before, after } from 'node:test'; import assert from 'node:assert/strict';
import { launch, BASE } from './browser.mjs';
let b; before(async () => { b = await launch(); }); after(() => b.close());
const check = (name, path, fn, more = {}) => test(name, async () => {
  const c = await b.newContext({ viewport: { width: 1000, height: 700 }, ...more }), p = await c.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message)); p.setDefaultTimeout(12000);
  p.load = async () => { await p.waitForFunction(() => window.krampus || window.pippom); await p.evaluate(() => { window.g = window.krampus || window.pippom; window.step = s => { for (let i = 0; i < s * 60; i++) g.step(1 / 60); }; window.turn = (q, x, z) => { let a = Math.atan2(x - q.x, z - q.z) - q.angle; return Math.atan2(Math.sin(a), Math.cos(a)); }; }); };
  try { await p.goto(BASE + path); await p.load(); await fn(p); assert.deepEqual(errors, []); } finally { await c.close(); }
});
check('Krampus: V changes the view and back, and is remembered', '/game/?manual&floor=1', async p => {
  const look = () => p.evaluate(() => { step(1); g.draw(0.05); const r = g.room, q = g.player; return { eyes: !!g.camera.isPerspectiveCamera, tall: !!r.tall?.visible, low: r.low.visible, lean: q.root.rotation.x, bars: Object.values(r.doors).map(d => [d.bars.rotation.x === d.lean, d.top.visible && !d.open]).flat().join(), map: getComputedStyle(document.getElementById('map')).display, roof: !!g.scene.fog }; });
  const first = await look(); assert.equal(first.eyes, false); assert.equal(first.tall, false); assert.equal(first.lean, -0.5); await p.keyboard.press('v'); const eyes = await look(); assert.deepEqual([eyes.eyes, eyes.tall, eyes.low, eyes.lean, eyes.map], [true, true, false, 0, 'block']);
  await p.click('#btn-view'); assert.deepEqual(await look(), first); await p.keyboard.press('v'); await p.reload(); await p.load(); assert.equal((await look()).eyes, true);
});
check('Krampus: left and right turn, up walks where you look, down walks backwards', '/game/?manual&floor=1', async p => {
  await p.evaluate(() => { g.switchView(); step(1); g.enemies.forEach(e => g.scene.remove(e.root)); g.enemies = []; Object.assign(g.player, { x: 0, z: 1, angle: Math.PI }); }); const key = async (k, s) => { await p.keyboard.down(k); await p.evaluate(s => step(s), s); await p.keyboard.up(k); return p.evaluate(() => { const { x, z, angle } = g.player; return { x, z, angle }; }); };
  let q = await key('ArrowUp', 0.4); assert.ok(q.z < -0.3 && Math.abs(q.x) < 0.01, 'up goes away from you'); const a = q.angle; q = await key('ArrowRight', 0.5); assert.ok(q.angle < a - 0.8, 'right turns clockwise'); await p.evaluate(() => { g.player.angle = Math.PI / 2; step(0.3); g.player.angle = Math.PI / 2; g.player.x = 0; }); q = await key('ArrowUp', 0.4); assert.ok(q.x > 1); const x = q.x; q = await key('ArrowDown', 0.4); assert.ok(q.x < x - 0.5 && Math.abs(q.angle - Math.PI / 2) < 0.05);
  // The sword hits what you look at, at any angle.
  const hit = await p.evaluate(() => { const e = g.addEnemy('grunt', 1.0, 1.0) || g.enemies.at(-1); Object.assign(g.player, { x: 0, z: 0, angle: Math.PI / 4 }); e.x = e.z = 0.8; const was = e.hp; g.player.swing(); return e.hp < was; }); assert.ok(hit);
});
check('Krampus: every floor and boss room draws through the eyes, and you can walk through a door', '/game/?manual&floor=1', async p => {
  for (const mode of ['normal', 'extreme']) await p.evaluate(m => { for (const f of [1, 2, 3, 4, 5]) for (const r of [null, 'boss']) { g.jump(f, r, null, m); g.eyesOn = true; step(1.5); g.draw(0.05); g.stats.health = 500; step(1); g.draw(0.05); if (!g.room.tall.visible) throw new Error('no walls ' + f); } }, mode);
  const r = await p.evaluate(() => { g.jump(1); step(1); const was = g.roomId, d = Object.values(g.room.doors).find(q => q.open); const q = g.player; q.x = d.x * 0.6; q.z = d.z * 0.6; q.angle = Math.atan2(d.x - q.x, d.z - q.z); g.draw(0.05); g.input.press('up'); step(2.5); g.input.release('up'); return [was !== g.roomId, g.room.first === undefined, (g.draw(0.05), g.room.tall.visible)]; }); assert.deepEqual(r, [true, true, true]);
});
check('Pip & Pom: each player chooses their own view, and the other half does not change', '/pip-and-pom/?manual&floor=1&players=2', async p => {
  const r = await p.evaluate(() => { step(1); const leans = [], draw = g.renderer.render.bind(g.renderer), seen = () => { leans.length = 0; g.draw(0.02); return leans.map(q => q.join()); }; g.renderer.render = (s, c) => { leans.push([g.enemies[0].root.rotation.x.toFixed(2), !!g.world.rooms[Object.keys(g.world.rooms)[0]].tall?.visible, c.fov > 40]); draw(s, c); }; const above = seen(), out = [above]; g.input.press(1, 'view'); out.push(seen()); g.input.press(0, 'view'); out.push(seen()); g.input.press(0, 'view'); g.input.press(1, 'view'); out.push(seen()); return out; });
  const up = '-0.22,false,false', eyes = '0.00,true,true'; assert.deepEqual(r, [[up, up], [up, eyes], [eyes, eyes], [up, up]]);
});
check('Pip & Pom: every floor draws through the eyes, for one and two players', '/pip-and-pom/?manual&floor=1&players=2', async p => {
  const bad = await p.evaluate(() => { const bad = []; for (const n of [2, 1]) { g.count = n; g.input.solo = n === 1; g.stats = g.fresh(); g.eyesOn = [true, true]; for (let i = 0; i < 8; i++) { g.startFloor(i); step(0.5); for (const id of i % 3 ? ['boss'] : Object.keys(g.world.rooms)) { const r = g.world.rooms[id]; g.players.forEach(q => { q.x = r.x; q.z = r.z1 - 1; q.s.health = 900; }); step(0.4); g.draw(0.05); if (g.world.rooms[id].tall.parent !== g.world.group) bad.push(i + id); } } } return bad; }); assert.deepEqual(bad, []);
});
check('Pip & Pom: a robot finishes a level from the Workshop through its own eyes', '/pip-and-pom/?manual', async p => {
  await p.click('#btn-1'); await p.click('#btn-workshop'); await p.click('#shop-play');
  const r = await p.evaluate(() => { g.switchView(0); const q = g.players[0], held = {}, hold = (a, on) => { if (!!held[a] === on) return; held[a] = on; if (on) g.input.press(0, a); else g.input.of(0).release(a); }; q.s.health = q.s.maxHealth = 5000; let stuck = 0, last = [0, 0], side = 1;
    for (let i = 0; i < 60 * 400 && g.state !== 'victory'; i++) {
      const foes = g.enemies.filter(e => e.room === q.room && e.state !== 'dying').sort((a, c) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(c.x - q.x, c.z - q.z)), goal = foes[0] || g.goalOf[0]; if (g.hud.menus[0]) g.hud.pick(0); if (!goal) { hold('up', false); g.step(1 / 60); continue; }
      const t = stuck > 0 ? side * 0.9 : turn(q, goal.x, goal.z), d = Math.hypot(goal.x - q.x, goal.z - q.z); hold('left', t > 0.12); hold('right', t < -0.12); hold('up', Math.abs(t) < 1 && (!foes[0] || d > 1.1 + (goal.radius || 0) * 0.5)); hold('attack', !!foes[0] && d < 2.4); if (goal.use && d < 1.8 && i % 20 === 0) { g.input.press(0, 'use'); g.input.of(0).release('use'); }
      stuck--; if (i % 40 === 39) { if (held.up && Math.hypot(q.x - last[0], q.z - last[1]) < 0.4) { stuck = 45; side = -side; q.angle += side; } last = [q.x, q.z]; } if (i % 600 === 0) g.draw(0.02); g.step(1 / 60);
    } return [g.state, q.first]; }); assert.deepEqual(r, ['victory', true]);
});
check('on a phone: one thumb walks and turns at the same time, but only through the eyes', '/pip-and-pom/?manual&floor=1&players=1', async p => {
  const push = () => p.evaluate(() => { document.body.classList.add('touch'); g.draw(0.02); const pad = document.querySelector('#half0 .pad'), r = pad.getBoundingClientRect(), at = (type, x, y) => pad.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: r.left + r.width / 2 + x, clientY: r.top + r.height / 2 + y, bubbles: true })); pad.setPointerCapture = () => {}; at('pointerdown', 40, -42); const held = [...g.input.of(0).held].sort().join(); at('pointerup', 0, 0); return [held, g.input.of(0).held.length]; });
  assert.deepEqual(await push(), ['up', 0]); await p.click('#half0 .round.view'); assert.deepEqual(await push(), ['right,up', 0]);
}, { hasTouch: true, viewport: { width: 844, height: 390 } });
for (const [name, path, n] of [['Krampus', '/game/?manual&floor=2', 1], ['Pip & Pom', '/pip-and-pom/?manual&floor=2&players=2', 2]]) check(`${name}: looking through the eyes builds the walls once, not again for every picture`, path, async p => {
  const [a, b] = await p.evaluate(n => { const count = () => { let k = 0; g.scene.traverse(() => k++); return k; }; step(1); if (n === 1) g.eyesOn = true; else g.eyesOn = [true, true]; g.draw(0.02); const first = count(); for (let i = 0; i < 30; i++) g.draw(0.02); return [first, count()]; }, n); assert.ok(b <= a + 2, `${a} things became ${b}`);
});
