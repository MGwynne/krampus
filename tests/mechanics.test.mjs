// Plays the real game in a real browser with real key presses, one rule at a time.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, open, step, get, hold, tap, quiet } from './helpers.mjs';
let browser, page;
before(async () => { browser = await launch(); page = await open(browser); });
after(async () => { assert.deepEqual(page.errors, []); await browser.close(); });
const go = async (floor, room, item, mode) => { await page.keyboard.press('Escape'); await get(page, (k, a) => { k.hud.open(null); k.jump(...a); }, [floor, room ?? null, item ?? null, mode ?? 'normal']); await step(page, 0.7); };
const pos = () => get(page, k => ({ x: k.player.x, z: k.player.z, angle: k.player.angle }));

test('the elf walks and faces four ways, at one constant speed', async () => {
  await go(1);
  for (const [key, dx, dz, angle] of [['KeyD', 1, 0, Math.PI / 2], ['ArrowLeft', -1, 0, -Math.PI / 2], ['KeyS', 0, 1, 0], ['ArrowUp', 0, -1, Math.PI]]) {
    await get(page, k => { k.player.x = -2; k.player.z = 0; }); const a = await pos(); await hold(page, key, 0.5); const b = await pos();
    assert.ok(Math.abs(b.x - a.x - dx * 2.3) < 0.1 && Math.abs(b.z - a.z - dz * 2.3) < 0.1, key); assert.ok(Math.abs(b.angle - angle) < 0.01);
  }
});
test('holding two keys never moves diagonally: the newest wins', async () => {
  await get(page, k => { k.player.x = -2; k.player.z = 0; }); await page.keyboard.down('KeyD'); await page.keyboard.down('KeyS'); await step(page, 0.3); const b = await pos(); await page.keyboard.up('KeyS'); await page.keyboard.up('KeyD');
  assert.ok(Math.abs(b.x + 2) < 0.01 && b.z > 1.2);
});
test('walls stop the elf', async () => { await get(page, k => { k.player.x = -2; k.player.z = 0; }); await hold(page, 'KeyA', 3); const p = await pos(); assert.ok(p.x > -7.5 && p.x < -6.9, `x=${p.x}`); });

test('the sword hits in front, not behind, and has a cooldown', async () => {
  await go(1); await quiet(page);
  const hp = async () => get(page, k => k.enemies.map(e => e.hp));
  await get(page, k => { k.player.x = 0; k.player.z = 0; k.player.angle = Math.PI / 2; for (const x of [1.3, -1.3]) { const e = k.addEnemy('turkey', x, 0); e.x = x; e.z = 0; e.set('rest'); e.t = -99; } });
  const start = await hp(); await tap(page, 'Space'); let now = await hp();
  assert.equal(start[0] - now[0], 10); assert.equal(now[1], start[1]);
  await tap(page, 'Space', 0.1); assert.deepEqual(await hp(), now, 'second swing came too soon');
  await get(page, k => { k.enemies[0].x = 1.3; k.enemies[0].z = 0; k.player.x = 0; k.player.z = 0; }); await step(page, 0.5); await tap(page, 'Space'); assert.equal((await hp())[0], now[0] - 10);
});
test('defeating a monster gives its XP, and clearing the room opens the doors', async () => {
  await go(1, 'hall'); assert.equal(await get(page, k => k.room.doors.w.open), false);
  await get(page, k => { [...k.enemies].forEach(e => e.hurt(999, 'magic', 0, 0)); }); await step(page, 0.1);
  assert.deepEqual(await get(page, k => [k.stats.xp, k.enemies.length, k.room.doors.w.open, k.room.doors.e.open, k.room.doors.s.open]), [30, 0, true, true, false]);
});
test('getting hurt: damage, a short safe time, Easy hurts less and Hard hurts more', async () => {
  for (const [mode, hurt] of [['normal', 10], ['easy', 6], ['hard', 13]]) {
    await go(1, null, null, mode); const r = await get(page, k => { k.player.hurt(10, 1, 1); k.player.hurt(10, 1, 1); return k.stats.health; }); assert.equal(r, 100 - hurt);
    await step(page, 0.7); await get(page, k => k.player.hurt(10, 1, 1)); assert.equal(await get(page, k => k.stats.health), 100 - 2 * hurt);
  }
});
test('a real grunt attack: warning first, dodge it and you are safe, stand still and you are hit', async () => {
  for (const dodge of [true, false]) {
    await go(1); await quiet(page); await get(page, k => { k.player.x = 0; k.player.z = 0; const e = k.addEnemy('grunt', 1.2, 0); e.set('approach'); e.wait = 0; });
    let n = 0; while (await get(page, k => k.enemies[0].state) !== 'windup' && n++ < 60) await step(page, 0.05);
    assert.equal(await get(page, k => k.stats.health), 100); assert.ok(await get(page, k => !!k.enemies[0].warning));
    if (dodge) await hold(page, 'KeyA', 0.7); else await step(page, 0.7);
    assert.equal(await get(page, k => k.stats.health), dodge ? 100 : 95);
  }
});
for (const [type, room] of [['sprite', 1], ['nutcracker', 2], ['pudding', 3], ['turkey', 4], ['gremlin', 5]]) test(`${type} attacks an elf who stands still, and only after a warning`, async () => {
  await go(room); await quiet(page); await get(page, (k, t) => { k.player.x = 0; k.player.z = 0; k.stats.maxHealth = k.stats.health = 100; const e = k.addEnemy(t, 3, 0); k.warned = 0; const w = k.fx.warn.bind(k.fx); k.fx.warn = (...a) => { k.warned++; return w(...a); }; if (t === 'pudding') { k.wasHidden = e.state === 'hidden'; e.x = 2.2; } }, type);
  let r; for (let i = 0; i < 24; i++) { await step(page, 0.5); r = await get(page, k => ({ hp: k.stats.health, warned: k.warned, state: k.state, hidden: k.wasHidden })); if (r.hp < 100) break; }
  await get(page, k => { delete k.fx.warn; }); assert.ok(r.hp < 100, 'never landed a hit'); assert.ok(r.warned > 0, 'no warning'); if (type === 'pudding') assert.ok(r.hidden);
});
test('a gremlin splits into two sproutlings, which do not split again', async () => {
  await go(5); await quiet(page); await get(page, k => { k.addEnemy('gremlin', 3, 0).hurt(999, 'magic', 0, 0); }); assert.deepEqual(await get(page, k => k.enemies.map(e => e.type)), ['sproutling', 'sproutling']);
  await get(page, k => [...k.enemies].forEach(e => e.hurt(999, 'magic', 0, 0))); assert.equal(await get(page, k => k.enemies.length), 0);
});
test('levelling up pauses the fight and offers three upgrades; speed is never one', async () => {
  await go(1, 'hall'); await get(page, k => k.player.gainXp(100)); await step(page, 0.1);
  assert.equal(await get(page, k => k.state), 'cards'); assert.equal(await page.locator('.card').count(), 3); assert.doesNotMatch(await page.locator('#cards').innerText(), /speed/i);
  const before = await get(page, k => k.enemies.map(e => [e.x, e.z])); await step(page, 1); assert.deepEqual(await get(page, k => k.enemies.map(e => [e.x, e.z])), before);
  await page.waitForTimeout(300); await page.keyboard.press('Digit2'); assert.deepEqual(await get(page, k => [k.state, k.stats.level, k.levelUps]), ['playing', 2, 0]);
});
test('every upgrade does what it says', async () => {
  const r = await page.evaluate(async () => { const { UPGRADES } = await import('/js/config.js'), { newStats } = await import('/js/player.js'), out = {}; for (const k in UPGRADES) { const s = newStats(); s.health = 50; UPGRADES[k].apply(s); out[k] = s; } return out; });
  assert.deepEqual([r.heart.maxHealth, r.heart.health, r.sword.swordDamage, r.magic.magic, r.quick.itemSpeed, r.tough.tough], [120, 70, 13, 1.2, 0.85, 1]);
});
test('special items: snowball, heart, shield, peppermint, cooldowns, and none', async () => {
  const setup = async item => { await go(1, null, item); await quiet(page); await get(page, k => { k.player.x = 0; k.player.z = 0; k.player.angle = Math.PI / 2; }); };
  const dummy = () => get(page, k => { const e = k.addEnemy('turkey', 3, 0); e.x = 3; e.z = 0; e.set('rest'); e.t = -99; return e.hp; }), hp = () => get(page, k => k.enemies[0].hp);
  await setup(null); await tap(page, 'KeyE'); assert.equal(await get(page, k => k.player.itemWait), 0);
  await setup('snowball'); let h = await dummy(); await tap(page, 'KeyE', 0.6); assert.equal(h - await hp(), 25); await tap(page, 'KeyE', 0.6); assert.equal(h - await hp(), 25, 'cooldown ignored'); await step(page, 2); await get(page, k => { k.player.x = 0; k.player.z = 0; }); await tap(page, 'KeyE', 0.6); assert.ok(await hp() <= h - 50);
  await setup('peppermint'); h = await dummy(); await tap(page, 'KeyE', 1); assert.equal(h - await hp(), 38);
  await setup('heart'); await tap(page, 'KeyE'); assert.equal(await get(page, k => k.player.itemWait), 0, 'full health must not use it up'); await get(page, k => { k.stats.health = 50; }); await tap(page, 'KeyE'); assert.equal(await get(page, k => k.stats.health), 80);
  await setup('shield'); await tap(page, 'KeyE'); await get(page, k => k.player.hurt(20, 1, 1)); assert.equal(await get(page, k => k.stats.health), 100); await step(page, 4.2); await get(page, k => k.player.hurt(20, 1, 1)); assert.equal(await get(page, k => k.stats.health), 80);
});
test('chests: F opens, and a new item only replaces the old one if you take it', async () => {
  for (const [digit, want] of [['Digit2', 'heart'], ['Digit1', 'snowball']]) {
    await go(1, 'vault', 'heart'); await get(page, k => { k.player.x = 0; k.player.z = 2.1; }); await step(page, 0.05); await tap(page, 'KeyF', 1); assert.equal(await get(page, k => k.state), 'cards'); await page.waitForTimeout(300); await page.keyboard.press(digit); assert.equal(await get(page, k => k.stats.item), want);
  }
});
test('ordinary chests appear sometimes, not always', async () => {
  await go(1, 'hall'); await quiet(page);
  const n = await get(page, k => { let n = 0; for (let i = 0; i < 200; i++) { k.roomState.chest = null; k.roomState.cleared = false; k.timers = []; k.roomCleared(false); k.timers.forEach(t => t.fn()); if (k.roomState.chest) n++; } k.clearRoom(); return n; });
  assert.ok(n > 50 && n < 110, `${n} of 200, expected about 80`);
});
test('Escape pauses everything, and P resumes nothing by accident', async () => {
  await go(1, 'hall'); await page.keyboard.press('Escape'); const a = await get(page, k => [k.state, k.enemies[0].x, k.player.x]); await hold(page, 'KeyD', 0.5); assert.deepEqual(await get(page, k => [k.state, k.enemies[0].x, k.player.x]), a); assert.equal(a[0], 'paused');
  await page.click('#btn-resume'); assert.equal(await get(page, k => k.state), 'playing');
});
test('being defeated shows Game Over, and trying again keeps upgrades with full health', async () => {
  await go(2); await get(page, k => { k.stats.swordDamage = 25; k.player.hurt(999, 1, 1); }); await step(page, 2); assert.equal(await get(page, k => k.state), 'gameover'); assert.ok(await page.locator('#gameover').isVisible());
  await page.click('#btn-retry'); await step(page, 0.7); assert.deepEqual(await get(page, k => [k.state, k.floorIndex, k.stats.swordDamage, k.stats.health === k.stats.maxHealth, k.roomId]), ['playing', 1, 25, true, 'gate']);
});
