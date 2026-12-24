// Puzzles, bosses, saving, menus and on-screen controls.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, open, step, get, tap, quiet } from './helpers.mjs';
let browser, page;
before(async () => { browser = await launch(); page = await open(browser); });
after(async () => { assert.deepEqual(page.errors, []); await browser.close(); });
const go = async (floor, room, item) => { await get(page, (k, a) => { k.hud.open(null); k.jump(...a); }, [floor, room ?? null, item ?? null]); await step(page, 0.7); };
const win = async () => { await get(page, k => { [...k.enemies].forEach(e => e.hurt(999, 'magic', 0, 0)); [...k.enemies].forEach(e => e.hurt(999, 'magic', 0, 0)); k.levelUps = 0; }); await step(page, 0.1); await dismiss(); };
const dismiss = async () => { for (let i = 0; i < 4 && await get(page, k => k.state) === 'cards'; i++) { await page.waitForTimeout(280); await page.keyboard.press('Digit1'); await step(page, 0.05); } };
// Stand next to something on the map and press F.
const use = async ch => { await get(page, (k, c) => { const m = k.room.mark(c), s = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([a, b]) => ({ x: m.x + a, z: m.z + b })).find(q => !k.room.blocked(q.x, q.z, 0.34)); k.player.x = s.x; k.player.z = s.z; }, ch); await step(page, 0.05); await tap(page, 'KeyF', 0.1); };
const solved = () => get(page, k => k.floorState.puzzle.solved);

test('floor 1: the key opens the vault', async () => {
  await go(1, 'store'); await use('K'); assert.equal(await get(page, k => k.floorState.puzzle.hasKey), false, 'must beat the monsters first'); await win(); await use('K'); assert.ok(await get(page, k => k.floorState.puzzle.hasKey));
  await get(page, k => { k.enterRoom('hall', 's'); }); await win(); assert.equal(await get(page, k => k.room.doors.s.open), false); await get(page, k => { k.player.x = 0; k.player.z = 3.6; }); await step(page, 0.05); await tap(page, 'KeyF'); assert.ok(await get(page, k => k.room.doors.s.open));
  await page.keyboard.down('KeyS'); await step(page, 1.2); await page.keyboard.up('KeyS'); assert.equal(await get(page, k => k.roomId), 'vault');
});
test('floor 2: switches must follow the train; a wrong one starts again', async () => {
  await go(2, 'switches'); await win(); await use('2'); await use('1'); assert.deepEqual(await get(page, k => k.floorState.puzzle.done), []); for (const n of '231') { assert.equal(await solved(), false); await use(n); } assert.ok(await solved()); assert.ok(await get(page, k => k.room.doors.e.open));
});
test('floor 3: only the carrot pleases the pot', async () => {
  await go(3, 'stove'); await win(); await use('P'); assert.match(await page.locator('#toast').innerText(), /snowman/); await use('2'); await use('P'); assert.equal(await solved(), false); await use('1'); await use('P'); assert.ok(await solved()); assert.ok(await get(page, k => k.room.doors.n.open));
});
test('floor 4: three crystals open the larder door', async () => { await go(4, 'maze'); for (const n of '123') await use(n); assert.ok(await solved()); await get(page, k => k.enterRoom('larder', 'e')); await win(); assert.ok(await get(page, k => k.room.doors.e.open)); });
test('floor 5: three seals in three rooms open the throne room', async () => { for (const [room, n, way] of [['roots', '1'], ['burrow', '2', 'w'], ['den', '3', 'e']]) { if (n === '1') await go(5, room); else await get(page, (k, a) => k.enterRoom(...a), [room, way]); await step(page, 0.1); await win(); await win(); await use(n); } assert.ok(await solved()); });

for (let f = 1; f <= 5; f++) test(`boss ${f}: fights back, dies its own way, then chest + XP + exit`, async () => {
  await go(f, 'boss'); await get(page, k => { k.stats.health = k.stats.maxHealth = 5000; k.stats.xp = 0; k.stats.level = 1; });
  const type = await get(page, k => k.boss.type), xp = await get(page, k => k.boss.cfg.xp);
  if (f === 3) { assert.equal(await get(page, k => k.boss.state), 'hidden'); await get(page, k => { k.player.z = k.boss.z + 3; }); }
  for (let i = 0; i < 40 && await get(page, k => k.stats.health) === 5000; i++) await step(page, 0.5);
  assert.ok(await get(page, k => k.stats.health) < 5000, 'the boss never hit a still player');
  if (type === 'krampus') {
    await get(page, k => k.boss.hurt(250, 'magic', 0, 0)); assert.deepEqual(await get(page, k => [k.boss.phase, k.boss.hp, k.boss.invincible]), [2, 200, true], 'half health must start phase two');
    await get(page, k => k.boss.hurt(999, 'magic', 0, 0)); assert.equal(await get(page, k => k.boss.hp), 200); await step(page, 3); assert.equal(await get(page, k => k.boss.invincible), false); assert.equal(await page.locator('#boss-title').textContent(), 'The Dark Lord');
  } else { await get(page, k => k.boss.hurt(k.boss.hp - 5, 'magic', 0, 0)); await step(page, 0.5); assert.equal(await get(page, k => k.boss.phase), 1, 'only Krampus has two phases'); }
  const health = await get(page, k => { k.boss.hurt(999, 'magic', 0, 0); return k.stats.health; }); assert.equal(await get(page, k => k.boss.state), 'dying'); assert.equal(await get(page, k => k.roomState.chest), null);
  for (let i = 0; i < 30 && await get(page, k => !!k.boss); i++) await step(page, 0.25);
  assert.equal(await get(page, k => k.stats.health), health, 'a beaten boss must not hurt'); await step(page, 0.1); await dismiss(); await step(page, 1.2); await dismiss();
  const r = await get(page, k => ({ xp: k.stats.xp, chest: k.roomState.chest?.kind, exit: !!k.roomState.exit })); assert.ok(r.xp >= xp); assert.equal(r.chest, 'boss'); assert.ok(r.exit);
  await get(page, k => { k.player.x = -1.8; k.player.z = 2; }); await step(page, 0.05); await tap(page, 'KeyF', 1); if (f < 5) assert.equal(await get(page, k => k.state), 'cards'); await dismiss();
  await get(page, k => { k.player.x = 1.8; k.player.z = 1.4; }); await step(page, 0.05); await tap(page, 'KeyF', 2);
  if (f < 5) assert.equal(await get(page, k => k.floorIndex), f); else { assert.equal(await get(page, k => k.state), 'victory'); assert.ok(await page.locator('#victory').isVisible()); }
});
test('the boss warning shape is exactly the area that hurts', async () => {
  await go(1); const wrong = await page.evaluate(async () => { const { inside } = await import('/js/actor.js'); const c = { x: 0, z: 0, r: 2 }, l = { x: 0, z: 0, angle: Math.PI / 2, length: 5, width: 1 }, a = { x: 0, z: 0, angle: 0, r: 3, half: 1 }; return [inside(c, 1.9, 0, 0), !inside(c, 2.1, 0, 0), inside(l, 4, 0.4, 0), !inside(l, 4, 0.6, 0), !inside(l, -1, 0, 0), inside(a, 0, 2.5, 0), !inside(a, 0, -2.5, 0)].indexOf(false); }); assert.equal(wrong, -1);
});

test('title, saving, continue, and the double check before wiping a save', async () => {
  const p = await open(browser); assert.ok(await p.locator('#title').isVisible()); assert.ok(await p.locator('#btn-continue').isHidden()); assert.match(await p.locator('#title').innerText(), /Space/);
  await p.click('#btn-easy'); await step(p, 0.7); assert.deepEqual(await get(p, k => [k.state, k.difficulty, k.floorIndex]), ['playing', 'easy', 0]);
  await get(p, k => { k.stats.swordDamage = 19; k.startFloor(2); }); await p.reload(); await p.waitForFunction(() => window.krampus);
  assert.match(await p.locator('#btn-continue').innerText(), /Floor 3/); await p.click('#btn-continue'); await step(p, 0.7); assert.deepEqual(await get(p, k => [k.floorIndex, k.stats.swordDamage, k.difficulty]), [2, 19, 'easy']);
  await p.keyboard.press('KeyP'); await p.click('#btn-restart'); assert.equal(await get(p, k => k.floorIndex), 2, 'first tap only asks'); await p.click('#btn-restart'); await step(p, 0.7); assert.deepEqual(await get(p, k => [k.floorIndex, k.stats.swordDamage]), [0, 10]); assert.deepEqual(p.errors, []); await p.close();
});
test('menus work with only a keyboard, and mashing Space does not pick a card', async () => {
  const p = await open(browser); await p.keyboard.press('Space'); await p.waitForTimeout(650); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await step(p, 0.7); assert.equal(await get(p, k => k.difficulty), 'normal'); assert.equal(await get(p, k => k.state), 'playing');
  await get(p, k => k.player.gainXp(100)); await step(p, 0.05); for (let i = 0; i < 4; i++) await p.keyboard.press('Space'); assert.equal(await get(p, k => k.state), 'cards'); await p.close();
});
test('on-screen controls: hidden at first, shown by the button, and they work', async () => {
  const p = await open(browser, { floor: 1 }); assert.ok(await p.locator('#pad').isHidden()); await p.click('#btn-touch'); assert.ok(await p.locator('#pad').isVisible());
  const b = await p.locator('#pad').boundingBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2, x0 = await get(p, k => k.player.x);
  await p.mouse.move(cx + 60, cy); await p.mouse.down(); await step(p, 0.4); assert.ok(await get(p, k => k.player.x) > x0 + 1.5); await p.mouse.move(cx, cy - 60); await step(p, 0.05); assert.equal(await get(p, k => k.input.dir), 'up'); await p.mouse.up(); assert.equal(await get(p, k => k.input.dir), null);
  const s = await p.locator('.attack').boundingBox(); await p.mouse.move(s.x + 40, s.y + 40); await p.mouse.down(); await step(p, 0.05); assert.ok(await get(p, k => k.player.swingWait) > 0); await p.mouse.up(); await p.click('#btn-touch'); assert.ok(await p.locator('#pad').isHidden()); assert.deepEqual(p.errors, []); await p.close();
});
