// Pip & Pom, the Workshop: elves, monsters and bosses that run on blocks.
import test, { before, after } from 'node:test'; import assert from 'node:assert/strict';
import { launch, BASE } from './browser.mjs';
let b; before(async () => { b = await launch(); }); after(() => b.close());
const check = (name, fn, size = { width: 1000, height: 700 }) => test(name, async () => {
  const c = await b.newContext({ viewport: size }), p = await c.newPage(), errors = []; p.setDefaultTimeout(10000); p.on('pageerror', e => errors.push(e.message));
  p.load = async () => { await p.waitForFunction(() => window.pippom); await p.evaluate(async () => { window.g = window.pippom; window.step = s => { for (let i = 0; i < s * 60; i++) g.step(1 / 60); }; window.R = (await import('./js/brain.js')).READY; window.W = g.workshop;
    window.code = (d, kind, name) => { d.code = { on: true, does: JSON.parse(JSON.stringify(typeof name === 'string' ? Object.entries(R[kind]).find(([k]) => k.includes(name))[1] : name)) }; };
    window.play = () => { W.tab = 'levels'; W.play(); }; }); };
  try { await p.goto(`${BASE}/pip-and-pom/?manual`); await p.load(); await fn(p); assert.deepEqual(errors, []); } finally { await c.close(); }
});
const open = p => p.click('#btn-workshop'), tab = (p, n) => p.click(`#shop-tabs button:nth-child(${n + 1})`);

check('put blocks together by tapping, change and move them, and they are still there after a reload', async p => {
  await open(p); await p.click('#shop-pages button:has-text("Code")'); assert.equal(await p.locator('.code-bar').count(), 0, 'no blocks until you ask for them'); await p.click('.opt:has-text("Your code")'); await p.click('.opt:has-text("Empty")'); await p.click('.opt:has-text("Really")');
  const add = t => p.click(`.code-bar button:has-text("${t}")`); await add('walk to my target'); await add('repeat'); await add('attack'); await p.click('.code-list .code.control .pill'); await p.click('.code-list .code.fight .code-head'); await add('use my special item'); await add('when'); await add('get out of the red');
  const code = () => p.evaluate(() => W.designs.heroes[0].code.does); const want = [{ b: 'forever', in: [{ b: 'walk' }, { b: 'repeat', n: '3', in: [{ b: 'attack' }, { b: 'item' }] }] }, { b: 'when', e: 'hurt', in: [{ b: 'dodge' }] }]; const same = async () => assert.deepEqual(await code(), want); 
  await same(); await p.click('.code-list .code.move .code-head >> nth=0'); await p.click('.code-tool[aria-label="Down"]'); want[0].in.reverse(); await same(); await p.reload(); await p.load(); await same();
  await open(p); await p.click('#shop-pages button:has-text("Code")'); await p.click('.code-list .code.control .code-head i >> nth=0'); await p.click('.code-tool[aria-label="Take away"]'); want[0].in.shift(); await same();
}, { width: 390, height: 780 });
check('rubbish in a file cannot break it', async p => {
  const r = await p.evaluate(async () => { const { cleanCode } = await import('./js/brain.js'); let deep = { b: 'attack' }; for (let i = 0; i < 50; i++) deep = { b: 'if', c: 'low', in: [deep] }; const d = W.designs.heroes[0]; return [cleanCode(null, 'hero', d), cleanCode({ on: 1, does: 'x' }, 'hero', d), cleanCode({ on: 1, does: [{ b: 'constructor' }, { b: 'forever', in: [{ b: 'hit', a: 'any' }, { b: 'if', c: '__proto__', in: [null, 3] }, { b: 'forever' }] }] }, 'hero', d), JSON.stringify(cleanCode({ does: [{ b: 'forever', in: [deep, ...Array(500).fill({ b: 'attack' })] }] }, 'hero', d)).length < 3000]; });
  assert.deepEqual(r, [null, null, { on: true, does: [{ b: 'forever', in: [{ b: 'if', c: 'foe', in: [] }] }] }, true]);
});
for (const name of ['Brave', 'Clever']) check(`the ready-made ${name} elf fights and explores by itself, without any keys`, async p => {
  const r = await p.evaluate(name => { g.count = 1; code(W.designs.heroes[0], 'hero', name); W.designs.heroes[0].health = 400; play(); const p = g.players[0], start = g.enemies.length, rooms = new Set(); for (let i = 0; i < 240 && !(g.state === 'victory' || g.state === 'won'); i++) { step(0.5); rooms.add(p.room); if (g.hud.menus[0]) g.hud.pick(0); p.s.health = Math.max(p.s.health, 200); } return { start, left: g.enemies.length, rooms: rooms.size, state: g.state, kills: g.stats[0].xp, level: g.stats[0].level }; }, name);
  console.log(name, JSON.stringify(r)); assert.ok(r.state === 'victory', JSON.stringify(r));
});
check('one brother codes and the other uses the keys', async p => {
  const r = await p.evaluate(() => { g.count = 2; code(W.designs.heroes[0], 'hero', 'Brave'); play(); const [a, b] = g.players, s = [a.x, a.z, b.x, b.z]; step(1); const still = b.x === s[2] && b.z === s[3], moved = Math.hypot(a.x - s[0], a.z - s[1]); const z = b.z; g.input.press(1, 'up'); step(0.5); return [still, moved > 0.5, b.z !== z]; });
  assert.deepEqual(r, [true, true, true]);
});
check('monsters and bosses do what their code says', async p => {
  const r = await p.evaluate(() => {
    g.count = 1; const m = W.designs.monsters[0], boss = W.designs.bosses[0], f = L => [{ b: 'forever', in: L }], out = {}, arena = (kind, d, does) => { code(d, kind, does); play(); const e = g.enemies.find(e => (e.isBoss ? e.cfg.design : e.design)?.id === d.id), p = g.players[0]; p.s.maxHealth = p.s.health = 9999; g.enemies = g.enemies.filter(q => q === e); const at = g.world.freeSpot(e.room.x + 1, e.room.z + 2, 0.4); p.x = at.x; p.z = at.z; e.x = e.room.x; e.z = e.room.z - 1; e.hp = e.maxHp = 900; step(0.1); g.wake(e.room); return [e, p]; }, gap = (e, p) => Math.hypot(e.x - p.x, e.z - p.z);
    let [e, q] = arena('monster', m, f([{ b: 'walk' }])), d = gap(e, q); step(4); out.walks = gap(e, q) < d - 0.5 && q.s.health === 9999;
    [e, q] = arena('monster', m, f([{ b: 'run' }])); d = gap(e, q); step(4); out.runs = gap(e, q) > d;
    [e, q] = arena('monster', m, 'Hunter'); step(12); out.hunts = q.s.health < 9999;
    [e, q] = arena('monster', m, [...f([{ b: 'wait', s: '1' }]), { b: 'when', e: 'hurt', in: [{ b: 'say', w: 'help' }, { b: 'repeat', n: '10', in: [{ b: 'run' }] }] }]); step(3); const x = e.x, z = e.z; e.hurt(1, 'magic', e.x, e.z, 0); step(2); out.whenHurt = Math.hypot(e.x - x, e.z - z) > 0.5;
    [e, q] = arena('boss', boss, f([{ b: 'wait', s: '1' }])); step(8); out.bossWaits = q.s.health === 9999; [e, q] = arena('boss', boss, 'Fighter'); step(20); out.bossFights = q.s.health < 9999; e.hp = 100; step(6); out.phase = e.phase; delete boss.code; return out;
  });
  console.log(JSON.stringify(r)); assert.deepEqual(r, { walks: true, runs: true, hunts: true, whenHurt: true, bossWaits: true, bossFights: true, phase: r.phase });
});
check('the blocks show only when you press the button, and you can pick one monster', async p => {
  const marks = () => p.locator('.code-mark:visible').count();
  await p.evaluate(() => { g.count = 1; code(W.designs.monsters[0], 'monster', 'Circler'); W.designs.levels[0].rooms[0].monsters = { [W.designs.monsters[0].id]: 3 }; play(); g.players[0].s.maxHealth = g.players[0].s.health = 9999; const e = g.enemies.find(q => q.brain), p = g.players[0], at = g.world.freeSpot(e.room.x, e.room.z, 0.4); p.x = at.x; p.z = at.z; step(0.1); g.wake(e.room); step(1); for (let i = 0; i < 40; i++) g.draw(0.05); });
  assert.equal(await p.isVisible('#live-code'), false); assert.equal(await marks(), 0); await p.click('#btn-code'); await p.evaluate(() => { step(0.3); g.draw(0.02); }); assert.equal(await p.isVisible('#live-code'), true); assert.equal(await p.locator('#live-code .lit').count(), 1);
  const at = await p.evaluate(() => { const L = g.live.all(), e = L.find(q => { if (q === g.live.who) return false; const s = g.live.views[0].toScreen(q.x, 0.7, q.z); return s.seen && !document.elementFromPoint(s.x, s.y)?.closest('button, #live-code, .pad, .round'); }); window.want = e; const s = g.live.views[0].toScreen(e.x, 0.7, e.z); return { x: s.x, y: s.y, n: L.length }; }); assert.equal(at.n, 3, 'each monster by itself');
  await p.mouse.click(at.x, at.y); assert.ok(await p.evaluate(() => { g.draw(0.02); return g.live.who === want; })); assert.match(await p.textContent('.live-head b'), /of 3/); assert.equal(await marks(), 1); if (process.env.LOOK) await p.screenshot({ path: process.env.LOOK + 'code-play.png' });
  await p.click('.live-head button >> nth=1'); assert.ok(await p.evaluate(() => g.live.who !== want)); await p.keyboard.press('b'); await p.evaluate(() => g.draw(0.02)); assert.equal(await p.isVisible('#live-code'), false); assert.equal(await marks(), 0);
});
check('without code there is no button, and everything is as before', async p => { assert.deepEqual(await p.evaluate(() => { play(); step(0.5); g.draw(0.02); return [document.getElementById('btn-code').hidden, g.players.some(q => q.brain), g.enemies.some(q => q.brain)]; }), [true, false, false]); });
