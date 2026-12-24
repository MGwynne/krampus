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

const beside = q => get(page, (k, q) => { const s = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([a, b]) => ({ x: q.x + a, z: q.z + b })).find(o => !k.room.blocked(o.x, o.z, 0.34)); Object.assign(k.player, { x: s.x, z: s.z, slideX: 0, slideZ: 0 }); }, q);
const only = () => get(page, k => { k.enemies.forEach(e => k.scene.remove(e.root)); k.enemies = []; k.roomState.cleared = k.room.cleared = true; k.updateDoors(true); k.hazards.wait = 999; });
test('a reindeer hides on every Extreme floor, can always be reached, is heard but not shown, and stays rescued', async () => {
  await go(1, null, 'hard'); assert.equal(await get(page, k => [k.secrets, k.stats.secret].every(v => v === null)), true);
  const bad = await get(page, k => { const bad = []; for (let f = 1; f <= 5; f++) for (let n = 0; n < 6; n++) { k.jump(f, null, null, 'extreme'); for (let i = 0; i < 30; i++) k.step(1 / 60); const rooms = Object.keys(k.floor.rooms).filter(r => r !== k.floor.start && r !== 'boss'); for (const r of rooms) { k.floorState.reindeer = { room: r }; k.enterRoom(r, k.wayInto(r)); if (!k.floorState.reindeer.spot) bad.push(`${f} ${r}`); } } return bad; }); assert.deepEqual(bad, []);
  await go(1, 'hall'); await get(page, k => { k.floorState.reindeer = { room: 'hall' }; k.enterRoom('hall', 'e'); }); await beside(await get(page, k => k.floorState.reindeer.spot)); await step(page, 0.05); assert.notEqual(await get(page, k => k.near?.label), 'Rescue', 'fight first');
  await only(); await step(page, 1.8); assert.match(await page.locator('#toast').innerText(), /sleigh bells/); await beside(await get(page, k => k.floorState.reindeer.spot)); await step(page, 0.05); assert.equal(await get(page, k => k.near?.label), 'Rescue'); await page.keyboard.press('KeyF'); await step(page, 0.1);
  assert.deepEqual(await get(page, k => k.stats.reindeer), [0]); assert.match(await page.locator('#toast').innerText(), /Dasher.*1 of 5/); await step(page, 3); await get(page, k => k.startFloor(0)); await step(page, 0.7); assert.equal(await get(page, k => k.floorState.reindeer), undefined, 'a rescued reindeer is not hidden again');
});
test('the secret room: every possible wall can be reached and opened, with a sword or a bomb, and it gives every upgrade once', async () => {
  const places = await get(page, async () => (await import('/js/secrets.js')).crackPlaces()); assert.ok(places.length > 20); assert.ok(new Set(places.map(p => p.floor + p.room)).size >= 8);
  const bad = await get(page, (k, places) => places.filter(p => { k.jump(p.floor + 1, null, null, 'extreme'); for (let i = 0; i < 30; i++) k.step(1 / 60); k.stats.secret = { ...p, found: false }; k.enterRoom(p.room, k.wayInto(p.room)); return k.room.blocked(p.x, -k.room.H / 2 + 1.5, 0.34) || !k.things.some(t => t.onBlast); }), places); assert.deepEqual(bad, []);
  await go(1, 'hall'); await get(page, k => { k.stats.secret = { floor: 0, room: 'store', x: 4, found: false }; k.enterRoom('store', 'n'); }); await only(); await get(page, k => { k.stats.item = 'peppermint'; Object.assign(k.player, { x: 4, z: -3.6, angle: Math.PI, slideX: 0, slideZ: 0 }); });
  assert.notEqual(await get(page, k => k.near?.label), 'Go in'); for (let i = 0; i < 3; i++) { assert.equal(await get(page, k => k.stats.secret.found), false); await page.keyboard.press('Space'); await step(page, 0.6); } assert.ok(await get(page, k => k.stats.secret.found));
  await page.keyboard.press('KeyF'); await step(page, 0.7); assert.equal(await get(page, k => k.roomId), 'secret'); const was = await get(page, k => k.stats.swordDamage); await get(page, k => Object.assign(k.player, { x: 0, z: 1.2 })); await step(page, 0.05); await page.keyboard.press('KeyF'); await step(page, 1);
  assert.deepEqual(await get(page, k => [k.stats.swordDamage, k.stats.maxHealth, k.stats.tough]), [was + 3, 120, 1]); await get(page, k => { k.player.x = 0; k.player.z = 4.4; k.input.held = ['down']; }); await step(page, 1); await get(page, k => { k.input.held = []; }); assert.deepEqual(await get(page, k => [k.roomId, k.player.x]), ['store', 4]);
  await get(page, k => { k.floorState.rooms = {}; k.enterRoom('secret', 'n'); }); assert.equal(await get(page, k => k.things.some(t => t.label === 'Open chest')), false, 'starting the floor again must not refill the chest');
  await get(page, k => { k.stats.secret = { floor: 0, room: 'store', x: 4, found: false }; k.enterRoom('store', 'n'); k.stats.item = 'peppermint'; Object.assign(k.player, { x: 4, z: -3.4, angle: Math.PI, itemWait: 0 }); }); await page.keyboard.press('KeyE'); await step(page, 1); assert.ok(await get(page, k => k.stats.secret.found), 'a bomb opens it at once');
});
test('secrets are saved, shown on the pause screen, and all five reindeer change the ending', async () => {
  const p = await open(browser); await get(p, k => k.newGame('extreme')); await step(p, 0.7); await get(p, k => { k.stats.reindeer.push(0, 2); k.stats.secret.found = true; k.save(); }); await p.reload(); await p.waitForFunction(() => window.krampus); await p.click('#btn-continue'); await step(p, 0.7); await p.keyboard.press('KeyP'); assert.match(await p.locator('#secrets').innerText(), /2 of 5.*found!/); await p.click('#btn-resume');
  await get(p, k => { k.stats.reindeer = [0, 1, 2, 3]; k.victory(); }); assert.match(await get(p, () => document.getElementById('victory-text').textContent), /only found 4/);
  await get(p, k => k.newGame('extreme')); await step(p, 0.7); await get(p, k => { k.stats.reindeer = [0, 1, 2, 3, 4]; k.victory(); }); await step(p, 12); assert.match(await p.locator('#victory-text').innerText(), /flying you home/); await p.click('#btn-again'); await get(p, k => k.newGame('normal')); await step(p, 0.7); assert.equal(await get(p, k => k.state), 'playing'); assert.deepEqual(p.errors, []); await p.close();
});
test('boss rush: needs the trophy, never touches the save, and Santa comes exactly once in each fight', async () => {
  const p = await open(browser); assert.ok(await p.locator('#btn-rush').isHidden()); await get(p, k => { localStorage.setItem('krampus-trophy', '700'); k.newGame('normal'); }); await step(p, 0.7); const saved = await get(p, () => localStorage.getItem('krampus-save')); await get(p, k => { k.player.hurt(9999, 1, 1); }); assert.equal(await get(p, k => k.state), 'falling', 'Santa only comes in the boss rush'); await get(p, k => k.showTitle());
  await p.click('#btn-rush'); await step(p, 1); assert.equal(await get(p, k => k.state), 'cards'); await p.waitForTimeout(300); await p.keyboard.press('Digit1'); assert.deepEqual(await get(p, k => [k.boss.type, k.roomId, !!k.stats.item]), ['king', 'boss', true]);
  await get(p, k => { k.player.hurtWait = 0; k.player.hurt(9999, 1, 1); }); assert.deepEqual(await get(p, k => [k.state, k.player.santaTime]), ['playing', 0]); await step(p, 1.8); assert.ok(await get(p, k => k.player.santaTime > 11 && k.player.root === k.player.santa.root && k.scene.children.includes(k.player.root) && !k.scene.children.includes(k.player.elf.root)));
  const h = await get(p, k => k.stats.health); await get(p, k => k.player.hurt(9999, 1, 1)); assert.equal(await get(p, k => k.stats.health), h); await get(p, k => { k.boss.hp = 9999; }); await step(p, 12); assert.ok(await get(p, k => k.player.root === k.player.elf.root)); await get(p, k => { k.player.hurtWait = 0; k.player.hurt(9999, 1, 1); }); await step(p, 2); assert.equal(await get(p, k => k.state), 'gameover');
  await p.click('#btn-retry'); await step(p, 0.7); for (const t of ['king', 'general', 'mimic', 'terror', 'krampus']) { assert.equal(await get(p, k => k.boss.type), t); assert.equal(await get(p, k => k.player.blessed), false); await get(p, k => { k.player.gainXp = () => {}; k.boss.wake(); k.boss.forms = 1; k.boss.hurt(99999, 'magic', 0, 0); }); await step(p, 9); }
  assert.equal(await get(p, k => k.state), 'victory'); assert.equal(await get(p, () => localStorage.getItem('krampus-save')), saved); assert.ok(await get(p, () => Number(localStorage.getItem('krampus-rush')) > 0)); await get(p, k => k.showTitle()); assert.match(await p.locator('#btn-rush').innerText(), /Best time/); assert.deepEqual(p.errors, []); await p.close();
});
