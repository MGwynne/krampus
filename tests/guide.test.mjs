// The guide: every slide fits an iPad screen, nothing is missing, and the toys work.
import test from 'node:test';
import assert from 'node:assert/strict';
import { launch, BASE } from './helpers.mjs';
test('guide: all slides show, all pictures load, all answers open', async () => {
  const b = await launch(), p = await b.newPage({ viewport: { width: 1180, height: 820 } }), errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('response', r => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await p.goto(`${BASE}/guide/`); const n = await p.locator('.slide').count(); assert.ok(n >= 12);
  for (let i = 1; i <= n; i++) {
    assert.equal(await p.locator('.slide.on').count(), 1); assert.equal(await p.locator('#where').textContent(), `${i} / ${n}`);
    const wide = await p.evaluate(() => { const s = document.querySelector('.slide.on'); return s.scrollWidth - s.clientWidth; }); assert.ok(wide <= 1, `slide ${i} is too wide`);
    if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/guide-${String(i).padStart(2, '0')}a.png` });
    let opened = 0; while (await p.locator('.slide.on .more:visible').count()) { await p.locator('.slide.on .more:visible').first().click(); opened++; }
    if (opened && process.env.SHOTS) { await p.waitForTimeout(300); await p.screenshot({ path: `${process.env.SHOTS}/guide-${String(i).padStart(2, '0')}b.png` }); }
    if (i < n) await p.keyboard.press('ArrowRight');
  }
  await p.goto(`${BASE}/guide/#4`); await p.click('[data-go=right]'); await p.click('[data-go=down]'); assert.match(await p.locator('#xy-text').textContent(), /x: 40\s+y: -40/);
  await p.goto(`${BASE}/guide/#5`); await p.locator('#reach').fill('100'); assert.match(await p.locator('#sw-say').textContent(), /HIT/); await p.locator('#reach').fill('290'); assert.match(await p.locator('#sw-say').textContent(), /Miss/);
  assert.deepEqual(errors, []); await b.close();
});
