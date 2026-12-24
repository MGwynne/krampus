// Extreme mode: ice, sticky patches, dangerous rooms and Krampus's third form. None of it may leak into the other modes.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, open, step, get, hold, quiet } from './helpers.mjs';
let browser, page;
before(async () => { browser = await launch(); page = await open(browser); });
after(async () => { assert.deepEqual(page.errors, []); await browser.close(); });
const go = async (floor, room, mode = 'extreme') => { await get(page, (k, a) => { k.hud.open(null); k.jump(a[0], a[1], null, a[2]); }, [floor, room, mode]); await step(page, 0.7); };

test('ice, dangers and the third form exist only on Extreme', async () => {
  for (const mode of ['easy', 'normal', 'hard', 'extreme']) for (const f of [1, 5]) {
    await go(f, 'boss', mode); const r = await get(page, k => [!!k.hazards, k.boss.forms, k.boss.maxHp]); assert.deepEqual(r, [mode === 'extreme', f === 5 ? (mode === 'extreme' ? 3 : 2) : 1, (f === 5 ? 400 : 150) * (mode === 'extreme' ? 1.4 : 1)].map((v, i) => i === 2 ? Math.round(v) : v), `${mode} ${f}`);
  }
});
test('every room gets its patches, clear of doors, scenery and the start', async () => {
  const bad = await page.evaluate(async () => {
    const { FLOORS } = await import('/js/floors.js'), { HAZARDS } = await import('/js/config.js'), k = window.krampus, bad = [];
    FLOORS.forEach((f, i) => { k.jump(i + 1, null, null, 'extreme'); for (let s = 0; s < 42; s++) k.step(1 / 60); for (const id in f.rooms) {
      const way = Object.values(f.rooms).flatMap(r => Object.entries(r.doors)).find(([, d]) => d.to === id)[0], enter = () => k.enterRoom(id, way);
      enter(); const h = k.hazards, first = JSON.stringify(h.patches), want = HAZARDS[f.theme].patches.length;
      if (h.patches.length < (id === 'maze' ? 0 : want)) bad.push(`${i + 1} ${id}: only ${h.patches.length} of ${want}`);
      for (const d of Object.values(k.room.doors)) if (h.ground(d.x, d.z)) bad.push(`${i + 1} ${id}: patch in a doorway`);
      const s = k.room.mark('@'); if (s && h.ground(s.x, s.z)) bad.push(`${id}: patch on the start`);
      enter(); if (JSON.stringify(k.hazards.patches) !== first) bad.push(`${id}: patches moved`);
    } }); return bad;
  });
  assert.deepEqual(bad, []);
});
test('ice keeps you sliding, sticky patches slow you, and dry floor is normal', async () => {
  const run = async kind => {
    await go(1); await get(page, (k, kind) => { k.hazards.patches = []; if (kind) k.hazards.addPatch({ x: 0, z: 0, r: 5, turn: 0, kind }); Object.assign(k.player, { x: -3, z: 0, slideX: 0, slideZ: 0 }); }, kind);
    const x = () => get(page, k => k.player.x), a = await x(); await hold(page, 'KeyD', 0.5); const b = await x(); await step(page, 0.4); return { walked: b - a, slid: await x() - b };
  };
  const dry = await run(null), ice = await run('ice'), icing = await run('icing');
  assert.ok(Math.abs(dry.walked - 2.3) < 0.1 && dry.slid === 0, JSON.stringify(dry)); assert.ok(ice.walked < dry.walked * 0.7 && ice.slid > 0.5, JSON.stringify(ice)); assert.ok(Math.abs(icing.walked - 2.3 * 0.55) < 0.1 && icing.slid === 0, JSON.stringify(icing));
});
for (const [floor, event] of [[1, 'icicles'], [2, 'train'], [3, 'flames'], [5, 'lights']]) test(`${event}: nothing hurts before the warning is full, standing still hurts, and they stop when the room is clear`, async () => {
  const run = cleared => get(page, (k, a) => {
    k.enemies.forEach(e => k.scene.remove(e.root)); k.enemies = []; k.room.cleared = a.cleared; const h = k.hazards; h.patches = []; h.cfg = { ...h.cfg, events: [a.event], every: 99 }; h.wait = 0;
    Object.assign(k.player, { x: 0, z: 1, hurtWait: 0 }); k.stats.health = 100; let warned = null, hit = null; const w = k.fx.warn, t0 = k.clock; k.fx.warn = function (s, t, c) { warned ??= { at: k.clock, t }; return w.call(this, s, t, c); };
    for (let i = 0; i < 240; i++) { Object.assign(k.player, { x: 0, z: 1 }); k.step(1 / 60); if (hit === null && k.stats.health < 100) hit = k.clock; } delete k.fx.warn; return { warned: !!warned, after: hit && hit - warned.at, need: warned?.t };
  }, { cleared, event });
  await go(floor, 'boss'); await get(page, k => { k.boss = null; }); const r = await run(false); assert.ok(r.warned && r.after, JSON.stringify(r)); assert.ok(r.after >= r.need - 0.05 && r.need > 0.9, JSON.stringify(r));
  await go(floor, 'boss'); await get(page, k => { k.boss = null; }); const calm = await run(true); assert.deepEqual([calm.warned, calm.after], [false, null]);
});
test('a blizzard shoves the elf without hurting, and walking against it wins', async () => {
  const run = async key => {
    await go(4); await get(page, k => { k.room.cleared = false; k.hazards.patches = []; k.hazards.wait = 99; k.hazards.wind = { x: 1, z: 0, time: 2, blows: 2 }; Object.assign(k.player, { x: 0, z: 1 }); });
    if (key) await hold(page, key, 1); else await step(page, 1); return get(page, k => [k.player.x, k.stats.health === k.stats.maxHealth]);
  };
  const [x, fine] = await run(null); assert.ok(Math.abs(x - 2.3) < 0.1 && fine); assert.ok((await run('KeyA'))[0] < -2);
});
test('Krampus changes form at two thirds and at one third, and the Winter King always warns before he hurts', async () => {
  await go(5, 'boss'); await get(page, k => { k.stats.health = k.stats.maxHealth = 9000; k.stats.tough = 0; k.hazards.wait = 999; }); await step(page, 2);
  const hit = n => get(page, (k, n) => { k.boss.invincible = false; k.boss.hurt(n, 'magic', 0, 0); return [k.boss.phase, k.boss.hp, k.boss.invincible]; }, n);
  assert.deepEqual(await hit(190), [2, 373, true]); await step(page, 3); assert.equal(await page.locator('#boss-title').textContent(), 'The Dark Lord');
  assert.deepEqual(await hit(190), [3, 187, true]); await step(page, 3); assert.equal(await page.locator('#boss-title').textContent(), 'The Winter King');
  const r = await get(page, k => {
    [...k.enemies].filter(e => !e.isBoss).forEach(e => { k.scene.remove(e.root); }); k.enemies = [k.boss]; const p = k.player, seen = new Set(), bad = []; let warns = [], hp = k.stats.health, hits = 0; const w = k.fx.warn; k.fx.warn = function (s, t, c) { warns.push({ start: k.clock, end: k.clock + t }); return w.call(this, s, t, c); };
    for (let i = 0; i < 70 * 60; i++) { if (i % 240 === 0) Object.assign(p, { x: (Math.random() - 0.5) * 14, z: (Math.random() - 0.5) * 7 }); k.step(1 / 60); seen.add(k.boss.last); if (k.stats.health < hp) { hits++; if (!warns.some(q => q.end <= k.clock + 0.05 && q.end > k.clock - 2.5 && q.end - q.start > 0.6)) bad.push(k.boss.last); hp = k.stats.health; } }
    delete k.fx.warn; return { seen: [...seen].sort(), hits, bad };
  });
  for (const m of ['charge', 'claw', 'spikes', 'star', 'vanish']) assert.ok(r.seen.includes(m), `never saw ${m}: ${r.seen}`); assert.ok(r.hits > 3); assert.deepEqual(r.bad, []);
  await get(page, k => { k.boss.invincible = false; k.boss.hurt(999, 'magic', 0, 0); }); assert.equal(await get(page, k => k.boss.state), 'dying'); await step(page, 7); assert.equal(await get(page, k => k.roomState.cleared), true);
});
test('Extreme is locked until Hard is finished, and only a real Hard run unlocks it', async () => {
  const p = await open(browser), done = () => get(p, () => localStorage.getItem('krampus-hard-done')), button = p.locator('#btn-extreme');
  assert.ok(await button.isDisabled()); assert.match(await button.innerText(), /Finish Hard/); await p.evaluate(() => document.getElementById('btn-extreme').click()); assert.equal(await get(p, k => k.state), 'title');
  await p.waitForTimeout(650); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); assert.equal(await p.locator('.picked').innerText(), 'Start: Hard', 'arrow keys skip a locked button');
  await get(p, k => { k.newGame('normal'); }); await step(p, 0.7); await get(p, k => k.victory()); assert.equal(await done(), null);
  await get(p, k => { k.newGame('hard'); }); await step(p, 0.7); await get(p, k => k.victory()); await step(p, 2); assert.equal(await done(), '1'); assert.ok(await p.locator('#victory-news').isVisible());
  await p.click('#btn-again'); assert.ok(await button.isEnabled()); await button.click(); await step(p, 0.7); assert.deepEqual(await get(p, k => [k.state, k.difficulty, !!k.hazards]), ['playing', 'extreme', true]);
  await p.reload(); await p.waitForFunction(() => window.krampus); await p.click('#btn-continue'); await step(p, 0.7); assert.equal(await get(p, k => k.difficulty), 'extreme'); await p.evaluate(() => localStorage.removeItem('krampus-hard-done'));
  await get(p, k => { k.jump(5, 'boss', null, 'hard'); }); await step(p, 0.7); await get(p, k => k.victory()); assert.equal(await done(), null, 'looking around with ?floor= must not unlock it'); await p.close();
});
