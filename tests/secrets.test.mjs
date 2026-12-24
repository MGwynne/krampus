// Extreme's secrets: the lock, the dark floor and its lantern, the watcher and the trophy.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, open, step, get, quiet } from './helpers.mjs';
let browser, page;
before(async () => { browser = await launch(); page = await open(browser); });
after(async () => { assert.deepEqual(page.errors, []); await browser.close(); });
const go = async (floor, room, mode = 'extreme') => { await get(page, (k, a) => { k.hud.open(null); k.jump(a[0], a[1], null, a[2]); }, [floor, room, mode]); await step(page, 0.7); };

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

test('lights out: floor 5 only, not the throne room; the hidden lantern can be found, helps, and lasts for the floor', async () => {
  for (const [f, room, mode, want] of [[1, null, 'extreme', false], [5, null, 'hard', false], [5, 'boss', 'extreme', false], [5, 'roots', 'extreme', true], [5, null, 'extreme', true]]) { await go(f, room, mode); assert.equal(await get(page, k => !!k.dark), want, `${f} ${room} ${mode}`); }
  assert.doesNotMatch(await get(page, async () => (await import('/js/config.js')).HAZARDS.warrens.text), /lantern/i, 'the intro must not give it away');
  const spots = new Set(); for (let i = 0; i < 12; i++) { await go(5); spots.add(await get(page, k => `${k.floorState.lantern.x},${k.floorState.lantern.z}`)); } assert.ok(spots.size > 2, 'always hidden in the same place');
  const small = await get(page, k => k.dark.radius);
  await get(page, k => { const l = k.floorState.lantern, s = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => ({ x: l.x + a, z: l.z + b })).find(q => !k.room.blocked(q.x, q.z, 0.34)); k.player.x = s.x; k.player.z = s.z; }); await step(page, 0.05);
  assert.equal(await get(page, k => k.near?.label), 'Search'); await page.keyboard.press('KeyF'); await step(page, 3); assert.ok(await get(page, k => k.dark.radius) > small * 1.8); assert.equal(await get(page, k => k.stats.item), null, 'it must not use up the item slot');
  await get(page, k => k.enterRoom('roots', 'n')); assert.ok(await get(page, k => k.dark.found && k.dark.radius > 5)); await get(page, k => k.startFloor(4)); await step(page, 0.7); assert.equal(await get(page, k => !!k.dark.found), false, 'starting the floor again hides it again');
});
test('warnings and eyes are drawn on top of the dark, and a pretending pudding keeps its eyes shut', async () => {
  await go(5, 'den'); await get(page, k => { k.enemies.forEach(e => { e.x = 6; e.z = -3; }); Object.assign(k.player, { x: -5, z: 2 }); }); await step(page, 0.2);
  const r = await get(page, k => { const w = k.fx.warn({ x: 0, z: 0, r: 1 }, 1), orders = []; w.obj.traverse(m => m.isMesh && orders.push(m.renderOrder)); const hidden = k.enemies.filter(e => e.state === 'hidden').length; return { above: Math.min(...orders) > k.dark.sheet.renderOrder, eyes: k.dark.eyes.length, awake: k.enemies.length - hidden, hidden }; });
  assert.ok(r.above); assert.ok(r.hidden > 0); assert.equal(r.eyes, r.awake);
});
test('Krampus watches floor 3 without fighting, then throws one bolt after the boss, which can be dodged and never finishes you', async () => {
  for (const [f, mode, want] of [[3, 'hard', false], [2, 'extreme', false], [3, 'extreme', true]]) { await go(f, 'pantry', mode); if (f === 3) assert.equal(await get(page, k => !!k.watcher), want, `${f} ${mode}`); else assert.equal(await get(page, k => !!k.watcher), false); }
  await quiet(page); await get(page, k => { k.room.cleared = false; k.hazards.wait = 999; k.stats.health = 50; }); await step(page, 8); assert.deepEqual(await get(page, k => [k.watcher.state, k.stats.health, k.items.shots.length]), ['watch', 50, 0]); await get(page, k => { k.room.cleared = true; }); await step(page, 1); assert.equal(await get(page, k => k.watcher.state), 'gone');
  for (const [health, dodge] of [[100, false], [100, true], [3, false], [1, false]]) {
    await go(3, 'boss'); const r = await get(page, (k, a) => {
      k.boss.hurt(9999, 'magic', 0, 0); k.player.gainXp = () => {}; let shots = 0, warned = 0; const s = k.items.shoot, w = k.fx.warn; k.items.shoot = function (o) { shots++; return s.call(this, o); }; k.fx.warn = function (...q) { warned++; return w.apply(this, q); };
      const seen = new Set(); for (let i = 0; i < 60 * 12; i++) { if (!a.dodge || k.watcher.state !== 'aim' && !k.items.shots.length) Object.assign(k.player, { x: -4, z: 3 }); else k.player.x = -1; if (k.boss) k.stats.health = a.health; k.step(1 / 60); seen.add(k.watcher.state); }
      delete k.items.shoot; delete k.fx.warn; return { shots, warned, health: k.stats.health, state: k.state, seen: [...seen] };
    }, { health, dodge });
    assert.equal(r.shots, 1, JSON.stringify(r)); assert.equal(r.warned, 1); assert.equal(r.state, 'playing'); assert.deepEqual(r.seen, ['watch', 'sulk', 'aim', 'gone']); assert.equal(r.health, dodge ? 100 : health === 100 ? 79 : 1, JSON.stringify({ health, dodge, r }));
  }
});
test('the trophy: a golden hat and the best time, only from a real Extreme win', async () => {
  const p = await open(browser), saved = () => get(p, () => localStorage.getItem('krampus-trophy')), win = async (mode, time) => { await get(p, (k, m) => { k.newGame(m); }, mode); await step(p, 0.7); await get(p, (k, t) => { k.stats.time = t; k.victory(); }, time); return get(p, () => document.getElementById('victory-news').textContent); };
  assert.ok(await p.locator('#trophy').isHidden()); await win('normal', 100); assert.equal(await saved(), null);
  assert.match(await win('extreme', 754), /golden hat/); assert.equal(await saved(), '754'); assert.match(await win('extreme', 900), /Best time: 12:34/); assert.equal(await saved(), '754'); assert.match(await win('extreme', 700), /new best/); assert.equal(await saved(), '700');
  await get(p, k => k.showTitle()); assert.match(await p.locator('#trophy').innerText(), /11:40/); await get(p, k => { k.jump(5, 'boss', null, 'extreme'); }); await step(p, 0.7); await get(p, k => { k.stats.time = 5; k.victory(); }); assert.equal(await saved(), '700'); assert.deepEqual(p.errors, []); await p.close();
});
