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

// Every page that is too long for the screen can be scrolled with a finger, wherever the finger starts: on a button, on words or in a gap.
import { launch as open1, BASE as HERE } from './browser.mjs';
for (const [width, height] of [[844, 390], [667, 320], [390, 844], [1024, 768]]) test(`the title page and the pause page scroll with a finger, ${width} by ${height}`, async () => {
  const b = await open1(), c = await b.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true }), p = await c.newPage(), errors = []; p.setDefaultTimeout(15000); p.on('pageerror', e => errors.push(e.message));
  try {
    await p.goto(`${HERE}/pip-and-pom/?manual`); await p.waitForFunction(() => window.pippom); const cdp = await c.newCDPSession(p);
    await p.evaluate(async () => { const S = await import('/pip-and-pom/js/safe.js'); pippom.openCheats(); S.setState(pippom, null, { wins: 5, floor: 0, level: 'same', mode: 'normal', costumes: 'same', magic: 'same', weapons: 'same', cat: true, snowman: 1, krampus: true, glitch: true, spain: true, ghost: true, camera: true, all: true, steps: 9, more: true }); pippom.title(); });
    const long = id => p.evaluate(id => { const e = document.querySelector(`#${id} .panel`); e.scrollTop = 0; return e.scrollHeight - e.clientHeight; }, id), top = id => p.evaluate(id => document.querySelector(`#${id} .panel`).scrollTop, id);
    const swipe = async (x, y) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 14 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(150); };
    const all = async id => {
      if (await long(id) < 20) return; const spots = await p.evaluate(id => { const e = document.querySelector(`#${id} .panel`), r = e.getBoundingClientRect(), out = {}; for (let y = Math.min(r.bottom, innerHeight) - 12; y > r.top + 125; y -= 6) for (let x = r.left + 12; x < r.right - 12; x += 9) { const t = document.elementFromPoint(x, y); if (!e.contains(t)) continue; out[t.closest('button') ? 'button' : t.closest('p, kbd, .keylist, h2') ? 'words' : 'gap'] ??= [x, y]; } return out; }, id);
      assert.ok(spots.button && spots.gap, `${id}: ${JSON.stringify(spots)}`); for (const [what, [x, y]] of Object.entries(spots)) { await long(id); await swipe(x, y); assert.ok(await top(id) > 15, `${id}: a finger on the ${what} does not scroll`); }
      const last = await p.evaluate(id => { const e = document.querySelector(`#${id} .panel`); e.scrollTop = 1e6; const r = [...e.querySelectorAll('button')].filter(q => q.offsetParent).at(-1).getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; }, id); assert.ok(last, `${id}: the last button can be reached`);
    };
    assert.ok(await long('title') > 20); await all('title'); assert.equal(await p.evaluate(() => pippom.open), 'title', 'a swipe is not a tap');
    await p.evaluate(() => { document.querySelector('#title .panel').scrollTop = 0; document.body.classList.add('keys'); pippom.focus(pippom.buttons().length - 1); }); assert.ok(await p.evaluate(() => { const r = pippom.buttons().at(-1).getBoundingClientRect(); return r.bottom <= innerHeight + 1; }), 'the keys bring a button into view'); await p.evaluate(() => { document.body.classList.remove('keys'); pippom.startFloor(0); pippom.pause?.(); if (pippom.open !== 'pause') document.querySelector('#btn-pause').click(); }); assert.equal(await p.evaluate(() => pippom.open), 'pause'); await all('pause'); assert.deepEqual(errors, []);
  } finally { await b.close(); }
});
