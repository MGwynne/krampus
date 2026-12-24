// The iPad uses WebKit, so check the game and guide really start there, with drawing switched on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { webkit, devices } from 'playwright';
import { BASE } from './browser.mjs';
test('WebKit (Safari engine), iPad size: starts by touch, walks with keys, guide opens', async () => {
  const b = await webkit.launch(), c = await b.newContext({ ...devices['iPad Pro 11 landscape'], deviceScaleFactor: 1 }), p = await c.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(`${BASE}/?manual`); await p.waitForFunction(() => window.krampus); await p.evaluate(() => window.krampus.draw(0.02)); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/webkit-title.png` });
  await p.tap('#btn-touch'); await p.tap('#btn-easy'); await p.evaluate(() => { for (let i = 0; i < 60; i++) window.krampus.step(1 / 60); });
  await p.keyboard.down('ArrowRight'); const [a, z] = await p.evaluate(() => { const k = window.krampus, a = k.player.x; for (let i = 0; i < 30; i++) k.step(1 / 60); k.draw(0.02); return [a, k.player.x]; }); await p.keyboard.up('ArrowRight'); assert.ok(z > a + 2);
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/webkit-game.png` });
  assert.ok(await p.locator('#pad').isVisible()); await p.goto(`${BASE}/guide/#9`); assert.ok(await p.locator('.slide.on h2').isVisible()); assert.deepEqual(errors, []); await b.close();
});
