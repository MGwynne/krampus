// The one-file version must run straight from disk with the network switched off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { webkit } from 'playwright';
import { launch } from './browser.mjs';
const root = new URL('../', import.meta.url).pathname, url = `file://${root}share/Krampus-Christmas-Stronghold.html`;
execFileSync(process.execPath, [`${root}tools/make-single-file.mjs`]);
for (const [name, open] of [['Chromium', launch], ['WebKit', () => webkit.launch()]]) test(`${name}: plays from a file, offline, and remembers the save`, async () => {
  // The test tool's offline switch also blocks files in WebKit, so there we check that nothing is requested.
  const b = await open(), c = await b.newContext({ offline: name === 'Chromium', viewport: { width: 1180, height: 820 } }), p = await c.newPage(), errors = [], asked = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('request', r => /^https?:/.test(r.url()) && asked.push(r.url()));
  await p.goto(`${url}?manual`); await p.waitForFunction(() => window.krampus && document.fonts.check('20px Title')); await p.click('#btn-easy');
  const x = await p.evaluate(() => { const k = window.krampus; for (let i = 0; i < 60; i++) k.step(1 / 60); return k.player.x; }); await p.keyboard.down('KeyD'); await p.evaluate(() => { for (let i = 0; i < 30; i++) window.krampus.step(1 / 60); window.krampus.draw(0.02); }); assert.ok(await p.evaluate(() => window.krampus.player.x) > x + 2);
  await p.reload(); await p.waitForFunction(() => window.krampus); assert.ok(await p.locator('#btn-continue').isVisible()); assert.deepEqual([errors, asked], [[], []]); await b.close();
});
