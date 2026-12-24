// Two thumbs at once: walking and swinging must both work, and the browser must never get to zoom.
import test from 'node:test';
import assert from 'node:assert/strict';
import { webkit, devices } from 'playwright';
import { launch, BASE } from './browser.mjs';

test('holding the pad while tapping Swing walks and swings, and every touch is refused as a zoom', async t => {
  const b = await launch(); t.after(() => b.close());
  const c = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true }), p = await c.newPage(), cdp = await c.newCDPSession(p);
  await p.goto(`${BASE}/?manual`); await p.waitForFunction(() => window.krampus);
  await p.tap('#btn-touch'); await p.tap('#btn-easy');
  await p.evaluate(() => {
    for (let i = 0; i < 60; i++) krampus.step(1 / 60);
    window.seen = []; for (const t of ['touchstart', 'touchmove', 'touchend']) addEventListener(t, e => seen.push([t, e.touches.length, e.defaultPrevented]));
    window.swings = 0; document.querySelector('.round.attack').addEventListener('pointerdown', () => swings++);
  });
  const mid = async s => { const r = await p.locator(s).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const pad = await mid('#pad'), swing = await mid('.round.attack'), x0 = await p.evaluate(() => krampus.player.x);
  const thumb = { x: pad.x + 50, y: pad.y, id: 1 }, send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await send('touchStart', [thumb]);
  for (let n = 0; n < 3; n++) {
    await send('touchStart', [thumb, { ...swing, id: 2 }]);
    await send('touchMove', [{ ...thumb, x: thumb.x + 5 + n }, { ...swing, x: swing.x - 8, id: 2 }]);
    assert.deepEqual(await p.evaluate(() => { const r = [document.querySelector('#pad').dataset.dir]; for (let i = 0; i < 8; i++) krampus.step(1 / 60); return r; }), ['right']);
    await send('touchEnd', [{ ...swing, x: swing.x - 8, id: 2 }]);   // the fingers listed are the ones lifted
  }
  await send('touchEnd', []);
  const r = await p.evaluate(() => ({ x: krampus.player.x, seen, swings, scale: visualViewport.scale, dir: document.querySelector('#pad').dataset.dir }));
  assert.ok(r.x > x0 + 0.5, `walked from ${x0} to ${r.x}`); assert.equal(r.swings, 3); assert.equal(r.dir, ''); assert.equal(r.scale, 1);
  assert.ok(r.seen.some(([t, n]) => t === 'touchmove' && n === 2), 'two fingers were really down'); assert.deepEqual(r.seen.filter(s => !s[2]), []);
  await p.tap('#btn-pause'); assert.equal(await p.evaluate(() => krampus.state), 'paused');   // menu buttons still work
});

test('WebKit: the pinch gesture is refused', async t => {
  const b = await webkit.launch(); t.after(() => b.close());
  const c = await b.newContext({ ...devices['iPad Pro 11 landscape'], deviceScaleFactor: 1 }), p = await c.newPage();
  await p.goto(`${BASE}/?manual`); await p.waitForFunction(() => window.krampus);
  assert.deepEqual(await p.evaluate(() => ['gesturestart', 'gesturechange', 'gestureend'].map(t => !document.querySelector('canvas').dispatchEvent(new Event(t, { bubbles: true, cancelable: true })))), [true, true, true]);
});

// Safari only keeps double-tap zoom switched off while the page exactly fits the screen.
for (const phone of ['iPhone 14', 'iPhone 14 landscape', 'iPad Pro 11 landscape']) test(`${phone}: nothing sticks out of the screen, and nothing allows zooming`, async t => {
  const b = await webkit.launch(); t.after(() => b.close());
  const p = await (await b.newContext({ ...devices[phone], deviceScaleFactor: 1 })).newPage();
  await p.goto(`${BASE}/?manual`); await p.waitForFunction(() => window.krampus); await p.tap('#btn-touch'); await p.tap('#btn-easy');
  const r = await p.evaluate(() => {
    for (let i = 0; i < 400; i++) krampus.step(1 / 60);
    const all = [...document.querySelectorAll('html, body, body *')], name = e => e.id || e.className || e.tagName;
    const out = () => all.filter(e => { const q = e.getBoundingClientRect(); return q.width && !e.closest('#floats') && (q.right > innerWidth + 1 || q.bottom > innerHeight + 1 || q.left < -1 || q.top < -1); }).map(name);
    document.querySelectorAll('#toast').forEach(e => { e.style.transition = 'none'; });
    const shown = out(); document.querySelector('#toast').className = ''; return { shown, hidden: out(), zoomable: all.filter(e => getComputedStyle(e).touchAction !== 'none').map(name) };
  });
  assert.deepEqual(r, { shown: [], hidden: [], zoomable: [] });
});
