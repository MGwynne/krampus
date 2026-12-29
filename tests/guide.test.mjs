// Both guides: every slide shows and fits, nothing is missing, no picture is squashed, and the toys work.
import test from 'node:test';
import assert from 'node:assert/strict';
import { launch, BASE } from './helpers.mjs';
async function open(t, path) {
  const b = await launch(); t.after(() => b.close()); const p = await b.newPage({ viewport: { width: 1180, height: 820 } }), errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('response', r => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`)); await p.goto(`${BASE}/guide/${path}`); return { p, errors };
}
const slideWith = (p, sel) => p.evaluate(s => { location.hash = [...document.querySelectorAll('.slide')].indexOf(document.querySelector(s).closest('.slide')) + 1; }, sel);
for (const [name, path, least] of [['ideas', '', 20], ['first-level', 'first-level.html', 16], ['grow', 'grow.html', 36], ['who', 'who.html', 75]]) test(`${name}: all slides fit, all pictures load, all answers open`, async t => {
  const { p, errors } = await open(t, path), n = await p.locator('.slide').count(), bad = []; assert.ok(n >= least);
  const shot = async (i, k) => { if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${name}-${String(i).padStart(2, '0')}${k}.png` }); };
  for (let i = 1; i <= n; i++) {
    assert.equal(await p.locator('.slide.on').count(), 1); assert.equal(await p.locator('#where').textContent(), `${i} / ${n}`);
    await p.waitForFunction(() => [...document.querySelectorAll('.slide.on img')].every(q => q.complete && (q.naturalWidth || q.loading === 'lazy')));
    const look = when => p.evaluate(when => { const s = document.querySelector('.slide.on'), out = []; if (s.scrollWidth - s.clientWidth > 1) out.push(`${when}: too wide`); if (when === 'before' && s.scrollHeight - s.clientHeight > 40) out.push(`before: ${s.scrollHeight - s.clientHeight}px too tall`); for (const q of s.querySelectorAll('.blk')) if (q.offsetWidth && q.offsetWidth / (q.naturalWidth / 2) < 0.4) out.push(`${when}: blocks too small to read: ${q.getAttribute('src')}`); return out; }, when);
    bad.push(...(await look('before')).map(x => `slide ${i} ${x}`)); await shot(i, 'a'); let k = 0;
    while (await p.locator('.slide.on .more:visible').count()) { await p.locator('.slide.on .more:visible').first().click(); await p.waitForTimeout(300); await shot(i, 'bcde'[k++]); }
    if (k) bad.push(...(await look('after')).map(x => `slide ${i} ${x}`));
    if (i < n) await p.keyboard.press('ArrowRight');
  }
  assert.deepEqual([bad, errors], [[], []]);
});
test('the toys in the ideas guide work', async t => {
  const { p, errors } = await open(t, '');
  await slideWith(p, '#xy-elf'); await p.click('[data-go=right]'); await p.click('[data-go=down]'); assert.match(await p.locator('#xy-text').textContent(), /x: 90\s+y: 70/);
  await slideWith(p, '#reach'); await p.locator('#reach').fill('100'); assert.match(await p.locator('#sw-say').textContent(), /HIT/); await p.locator('#reach').fill('290'); assert.match(await p.locator('#sw-say').textContent(), /Miss/);
  await slideWith(p, '#loop'); const seen = new Set(); for (let i = 0; i < 5; i++) { seen.add(await p.locator('#loop-say').textContent()); await p.click('#loop-go'); } assert.equal(seen.size, 5);
  assert.deepEqual(errors, []);
});
test('the drawing helper shows each sprite, and ticks are remembered', async t => {
  const { p, errors } = await open(t, 'first-level.html'); await slideWith(p, '#dots');
  const pic = () => p.evaluate(() => document.querySelector('#dots').toDataURL()), all = new Set(); for (const w of ['elf', 'gingerbread', 'pie', 'swing']) { await p.click(`[data-who=${w}]`); all.add(await pic()); } await p.click('[data-col="2"]'); all.add(await pic()); assert.equal(all.size, 5);
  await slideWith(p, '#next-steps'); await p.locator('#next-steps input').nth(2).check(); await p.reload(); assert.ok(await p.locator('#next-steps input').nth(2).isChecked()); assert.deepEqual(errors, []);
});
test('the toys in "Grow your game" work, and the chapters jump to the right place', async t => {
  const { p, errors } = await open(t, 'grow.html'); await slideWith(p, '#map a'); await p.click('[data-to=what-bag]'); await p.waitForSelector('#what-bag.on', { timeout: 3000 });
  const press = async (...names) => { for (const n of names) await p.click(`#bag-buttons button:text-is("${n}")`); }, list = () => p.locator('#bag-list').textContent();
  await press('pick up snowball', 'pick up cookie', 'B: next'); assert.match(await list(), /"cane", "snowball", "cookie"[\s\S]*chosen = 1/); await press('A: use'); assert.match(await list(), /\["cane", "cookie"\][\s\S]*chosen = 0/); await press('A: use', 'B: next', 'B: next'); assert.match(await list(), /length = 2[\s\S]*chosen = 0/);
  await p.click('#home'); await p.waitForSelector('#map.on', { timeout: 3000 }); await slideWith(p, '#columns'); await p.click('#who-row button:text-is("nutcracker")'); assert.match(await p.locator('#who-say').textContent(), /says 2.*hearts 4/);
  await slideWith(p, '#copy-own'); while (await p.locator('.slide.on .more:visible').count()) await p.locator('.slide.on .more:visible').first().click(); await p.context().grantPermissions(['clipboard-read', 'clipboard-write']); await p.click('#copy-own'); await p.waitForFunction(() => /Copied/.test(document.querySelector('#copy-say').textContent)); const { CUSTOM } = await import('../guide/lesson/own.mjs'); assert.equal(await p.evaluate(() => navigator.clipboard.readText()), CUSTOM);
  const shown = await p.evaluate(() => [...document.querySelectorAll('pre[data-file="custom.ts"]')].map(q => q.textContent).join('\n').replace(/\s/g, '')); for (const l of CUSTOM.split('\n').map(l => l.replace(/\s/g, '')).filter(Boolean)) assert.ok(shown.includes(l), `this line is never shown in the guide: ${l}`);
  assert.deepEqual(errors, []);
});
test('"Which one did I hit?": the name tag moves to the newest, and the chapters jump', async t => {
  const { p, errors } = await open(t, 'who.html'), says = () => p.locator('#tag-say').textContent(), gone = () => p.locator('#tag-toy text:text-is("gone!")').count(); for (const a of await p.locator('#map a').all()) assert.notEqual(await a.getAttribute('href'), '#0');
  await slideWith(p, '#map a'); await p.click('[data-to=p7]'); await p.waitForSelector('#p7.on', { timeout: 3000 }); await slideWith(p, '#tag-toy'); for (let i = 0; i < 4; i++) { assert.equal(await gone(), 0); await p.click('#tag-buttons button'); }
  await p.click('#tag-buttons button:text-is("destroy gingerbread")'); assert.match(await says(), /3rd one vanished/); assert.equal(await gone(), 1); await p.click('#tag-buttons button'); await p.click('#tag-buttons button:text-is("destroy otherSprite")'); assert.match(await says(), /Fixed/);
  const n = await p.locator('.q').count(); assert.ok(n > 25); for (let i = 0; i < n; i++) { const q = p.locator('.q').nth(i); assert.equal(await q.locator('[data-yes]').count(), 1); assert.ok(await q.locator('[data-no]').count()); await q.evaluate(e => { location.hash = [...document.querySelectorAll('.slide')].indexOf(e.closest('.slide')) + 1; }); await q.locator('[data-no]').first().click(); assert.match(await q.locator('.why').textContent(), /^Not quite\. .{15}/); await q.locator('[data-yes]').click(); assert.ok(await q.locator('.why.yes').count()); assert.ok((await q.locator('.why').textContent()).length > 15); }
  assert.deepEqual(errors, []);
});

test('"Which one did I hit?": it says where typing lives before it shows any, and where each piece goes', async t => {
  const { p } = await open(t, 'who.html'), r = await p.evaluate(() => { const all = [...document.querySelectorAll('.slide')], at = id => all.indexOf(document.getElementById(id)); return { where: at('js-where'), quiz: at('q-js'), typed: all.map((s, i) => [i, s.id, !!s.querySelector('pre[data-lab]'), /Where\?/.test(s.textContent) || /Where\?/.test(all[i + 1]?.textContent)]).filter(x => x[2]) }; });
  assert.ok(r.where > 0 && r.typed.length >= 6); for (const [i, id, , told] of r.typed) { assert.ok(i > r.where, `${id}: typing before it is explained`); if (id !== 'js-same') assert.ok(i > r.quiz && told, `${id}: where does it go?`); }
});
