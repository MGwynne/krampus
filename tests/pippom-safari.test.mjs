// Pip & Pom in Safari's engine at iPad size: it opens, starts with 1 or 2 players, draws, and shows hands instead of keys.
import test from 'node:test'; import assert from 'node:assert/strict'; import { webkit } from 'playwright'; import { BASE } from './browser.mjs';
test('Safari: both player choices start and draw', { timeout: 60000 }, async () => {
  const b = await webkit.launch(); try {
    const c = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true }), p = await c.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
    for (const n of [1, 2]) { await p.goto(BASE + '/pip-and-pom/?manual'); await p.waitForFunction(() => window.pippom); await p.click('#btn-' + n); await p.click('#btn-new'); if (!await p.evaluate(() => document.body.classList.contains('touch'))) await p.click('#btn-touch');
      const r = await p.evaluate(() => { const g = window.pippom, a = g.players.at(-1), t = g.things[0]; a.x = t.x - 1; a.z = t.z; for (let i = 0; i < 30; i++) g.step(1 / 60); g.draw(0.05); return { n: g.players.length, calls: g.renderer.info.render.calls, prompt: document.querySelector(`#half${g.players.length - 1} .prompt`).textContent }; });
      assert.equal(r.n, n); assert.ok(r.calls > 5); assert.ok(!/^[E/]/.test(r.prompt), r.prompt); }
    await p.goto(BASE + '/pip-and-pom/?manual&ending&players=2'); await p.waitForFunction(() => window.pippom?.ending); assert.ok(await p.evaluate(() => { const g = window.pippom; for (let i = 0; i < 1200; i++) g.step(1 / 60); g.draw(0.05); return g.renderer.info.render.calls > 5 && g.ending.t > 19; }));
    assert.deepEqual(errors, []);
  } finally { await b.close(); }
});
