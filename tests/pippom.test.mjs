// Pip & Pom: the rules of the game, one small check each. The clock is stepped by the test.
import test, { before, after } from 'node:test'; import assert from 'node:assert/strict';
import { launch, BASE } from './browser.mjs';
let b; before(async () => { b = await launch(); }); after(() => b.close());
const open = async (query, size = { width: 900, height: 600 }, more = {}) => {
  const c = await b.newContext({ viewport: size, ...more }), p = await c.newPage(); p.errors = []; p.setDefaultTimeout(15000); p.on('pageerror', e => p.errors.push(e.message)); await p.goto(`${BASE}/pip-and-pom/?manual${query}`); await p.waitForFunction(() => window.pippom);
  await p.evaluate(() => { window.g = window.pippom; window.step = s => { for (let i = 0; i < s * 60; i++) window.g.step(1 / 60); }; window.calm = () => { window.g.enemies.forEach(e => { e.think = () => {}; e.cancel(); }); }; }); return p;
};
const check = (name, query, fn, size, more) => test(name, async () => { const p = await open(query, size, more); try { await fn(p); assert.deepEqual(p.errors, []); } finally { await p.context().close(); } });

check('both keyboards work at the same moment, and only move their own elf', '&floor=1', async p => {
  const at = () => p.evaluate(() => g.players.map(q => [q.x, q.z])), a = await at(); await p.keyboard.down('a'); await p.keyboard.down('ArrowRight'); await p.keyboard.press('f'); await p.keyboard.press('Enter');
  const swings = await p.evaluate(() => { g.step(1 / 60); return g.players.map(q => q.swing > 0); }); await p.evaluate(() => step(0.5)); const c = await at(); await p.keyboard.up('a'); await p.evaluate(() => step(0.3)); const d = await at();
  assert.deepEqual(swings, [true, true]); assert.ok(c[0][0] < a[0][0] - 1 && c[1][0] > a[1][0] + 1); assert.ok(Math.abs(d[0][0] - c[0][0]) < 0.3 && d[1][0] > c[1][0] + 0.7);
});
check('two halves: one world, two cameras, same size, each on its own elf', '&floor=1', async p => {
  const r = await p.evaluate(() => { const boxes = [], R = g.renderer, old = R.render.bind(R), sc = R.setScissor.bind(R); let box; R.setScissor = (...a) => { box = a; sc(...a); }; R.render = (s, c) => { boxes.push([s === g.scene, c === g.cameras[boxes.length], ...box]); old(s, c); }; g.players[0].x -= 3; g.draw(9); return { boxes, looks: g.looks.map(l => +l.x.toFixed(1)), xs: g.players.map(q => +q.x.toFixed(1)) }; });
  assert.equal(r.boxes.length, 2); assert.ok(r.boxes.every(x => x[0] && x[1])); assert.deepEqual(r.boxes.map(x => x.slice(2)), [[0, 0, 450, 600], [450, 0, 450, 600]]); assert.deepEqual(r.looks, r.xs);
});
check('one player: one elf, the whole screen, and both sets of keys move Pip', '&floor=1&players=1', async p => {
  const r = await p.evaluate(() => { const boxes = [], R = g.renderer, old = R.render.bind(R), sc = R.setScissor.bind(R); let box; R.setScissor = (...a) => { box = a; sc(...a); }; R.render = (s, c) => { boxes.push(box); old(s, c); }; g.draw(1); return { n: g.players.length, boxes, half: document.querySelector('#half0').clientWidth, other: getComputedStyle(document.querySelector('#half1')).display, x: g.players[0].x }; });
  assert.equal(r.n, 1); assert.deepEqual(r.boxes, [[0, 0, 900, 600]]); assert.equal(r.half, 900); assert.equal(r.other, 'none');
  const x = () => p.evaluate(() => { step(0.4); return g.players[0].x; }); await p.keyboard.down('d'); const a = await x(); await p.keyboard.up('d'); await p.keyboard.down('ArrowLeft'); const c = await x(); await p.keyboard.up('ArrowLeft'); const d = await x(); assert.ok(a > r.x + 1 && c < a - 1 && Math.abs(d - c) < 0.3);
});
check('one player: you get up by yourself twice, and the third time the floor starts again', '&floor=1&players=1', async p => {
  const r = await p.evaluate(() => { calm(); const q = g.players[0], out = []; for (let i = 0; i < 3; i++) { q.safe = 0; q.fall(); step(4); out.push([q.down, g.state, g.open]); } return out; });
  assert.deepEqual(r.slice(0, 2), [[false, 'playing', null], [false, 'playing', null]]); assert.equal(r[2][2], 'fallen');
  await p.click('#btn-retry'); assert.deepEqual(await p.evaluate(() => [g.state, g.floorIndex, g.players[0].down, g.getUps]), ['playing', 0, false, 2]);
});
check('two players: hold USE to help; a knocked-down elf cannot act; both down starts the floor again and keeps things', '&floor=2&outfit=master', async p => {
  const down = await p.evaluate(() => { calm(); const [a, c] = g.players; c.fall(); a.x = c.x - 1; a.z = c.z; step(0.2); return [c.down, g.state]; }); assert.deepEqual(down, [true, 'playing']);
  await p.keyboard.down('ArrowLeft'); await p.keyboard.press('Enter'); assert.deepEqual(await p.evaluate(() => { const c = g.players[1], x = c.x; step(0.3); return [c.x === x, c.swing > 0]; }), [true, false]); await p.keyboard.up('ArrowLeft');
  await p.keyboard.down('e'); assert.deepEqual(await p.evaluate(() => { step(1.6); return [g.players[1].down, g.players[1].s.health]; }), [false, 50]); await p.keyboard.up('e');
  assert.equal(await p.evaluate(() => { g.stats[0].level = 3; g.players.forEach(q => q.fall()); step(4); return g.open; }), 'fallen'); await p.click('#btn-retry');
  assert.deepEqual(await p.evaluate(() => [g.floorIndex, g.stats[0].level, g.stats[0].outfit, g.players.map(q => q.down)]), [1, 3, 'master', [false, false]]);
});
check('a saved game for one player and another for two', '', async p => {
  await p.click('#btn-1'); await p.click('#btn-new'); await p.evaluate(() => { g.startFloor(2); g.stats[0].outfits.push('ginger'); g.save(); }); await p.reload(); await p.waitForFunction(() => window.pippom);
  assert.ok(await p.isVisible('#btn-continue')); await p.click('#btn-2'); assert.ok(!await p.isVisible('#btn-continue')); await p.click('#btn-1'); await p.click('#btn-continue');
  assert.deepEqual(await p.evaluate(() => [pippom.floorIndex, pippom.players.length, pippom.stats[0].outfits.includes('ginger')]), [2, 1, true]);
});
check('the sword and all four special items do their jobs', '&floor=1', async p => {
  const r = await p.evaluate(() => { calm(); const [a, c] = g.players, out = {}, e = g.addEnemy('santaSwing', a.x + 1.3, a.z, a.room); e.think = () => {}; a.angle = Math.PI / 2; e.state = 'walk'; let h = e.hp; a.attack(); step(0.3); out.sword = h - e.hp;
    const use = kind => { a.s.item = kind; a.itemWait = 0; a.angle = Math.PI / 2; g.items.use(a); }; e.x = a.x + 3; e.z = a.z; h = e.hp; use('snowball'); step(0.8); out.snowball = h - e.hp > 0 || e.cold > 0; out.wait = a.itemWait > 0;
    const f = g.addEnemy('santaSwing', a.x + 3, a.z, a.room); f.think = () => {}; f.state = 'walk'; use('bomb'); step(3); out.bomb = f.hp < f.maxHp || f.state === 'dying' || !g.enemies.includes(f);
    a.s.health = c.s.health = 40; c.x = a.x + 1; c.z = a.z; use('heart'); step(0.2); out.heart = [a.s.health > 40, c.s.health > 40]; use('shield'); a.safe = 0; const was = a.s.health; a.hurt(20, a.x + 1, a.z); out.shield = a.s.health === was; return out; });
  assert.equal(r.sword, 10); assert.ok(r.snowball && r.wait && r.bomb && r.shield); assert.ok(r.heart[0]);
});
check('outfits: seven different looks, and what each one does', '&floor=1', async p => {
  const r = await p.evaluate(() => { calm(); const [a] = g.players, looks = {}, out = {}, hit = opts => { a.safe = 0; a.s.health = 90; a.hurt(20, a.x + 1, a.z, opts); return 90 - a.s.health; };
    const base = hit({}), snow = hit({ snow: true }); for (const id of ['plain', 'explorer', 'master', 'reindeer', 'snowman', 'ginger', 'guardian']) { a.wear(id); const cols = []; a.root.traverse(m => { if (m.isMesh) cols.push(m.geometry.attributes.position.count); }); looks[id] = cols.join(); out[id] = id === 'explorer' ? hit({ snow: true }) < snow : id === 'ginger' ? hit({}) < base && a.maxHealth > 100 : id === 'guardian' ? (step(0.1), hit({}) === 0) : null; }
    const e = g.addEnemy('santaSwing', a.x + 1, a.z, a.room); e.think = () => {}; e.state = 'walk'; const sword = id => { a.wear(id); e.hp = 30; e.x = a.x + 1.2; e.z = a.z; a.swingWait = 0; a.angle = Math.PI / 2; a.attack(); step(0.3); return 30 - e.hp; }; out.master = sword('master') > sword('plain'); return { n: new Set(Object.values(looks)).size, out }; });
  assert.equal(r.n, 7); assert.ok(r.out.explorer && r.out.ginger && r.out.guardian && r.out.master, JSON.stringify(r));
});
check('level up: both elves choose in their own half, and the upgrade counts', '&floor=1', async p => {
  await p.evaluate(() => { calm(); g.enemies.forEach(e => { e.room.awake = false; }); g.players.forEach(q => q.gainXp(100)); step(4); }); assert.deepEqual(await p.evaluate(() => [g.state, g.hud.menus.map(m => m?.cards.length)]), ['cards', [3, 3]]);
  await p.keyboard.press('f'); assert.equal(await p.evaluate(() => { step(0.1); return g.state; }), 'cards'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); assert.equal(await p.evaluate(() => { step(0.1); return g.state; }), 'playing');
  assert.deepEqual(await p.evaluate(() => g.stats.map(s => [s.maxHealth > 100, s.sword > 10, s.power !== 1, s.wait !== 1, s.tough > 0].filter(Boolean).length)), [1, 1]);
});
for (let f = 1; f <= 5; f++) check(`floor ${f}: the boss is beaten once, gives stars to both and one chest with a way out`, `&floor=${f}`, async p => {
  const r = await p.evaluate(() => { const B = g.boss, room = B.room; g.puzzleSolved(); g.players.forEach((q, i) => { q.x = room.x - 1 + i * 2; q.z = room.z + 2; }); step(2.5); const xp = g.stats.map(s => s.xp + s.level * 1000), chests = g.things.length, phase = []; for (let i = 0; i < 400 && B.state !== 'dying'; i++) { g.players.forEach(q => { q.safe = 9; }); if (B.state === 'fight') B.hurt(10, 'sword', g.players[0].x, g.players[0].z); phase.push(B.phase || 1); step(0.1); } const dying = B.state; for (let i = 0; i < 100; i++) { g.players.forEach(q => { q.safe = 9; }); step(0.1); } return { dying, gone: !g.enemies.includes(B), more: g.stats.map((s, i) => s.xp + s.level * 1000 > xp[i]), chests: g.things.length - chests, state: g.state, menus: g.hud.menus.some(Boolean), phases: Math.max(...phase) }; });
  assert.equal(r.dying, 'dying'); assert.ok(r.gone); assert.deepEqual(r.more, [true, true]); if (f < 5) assert.ok(r.chests >= 1); else assert.ok(r.state === 'ending' || (r.state === 'cards' && r.menus), r.state);      // the last chest is in the film assert.equal(r.phases, f === 5 ? 2 : 1);
});
check('pause, mute and changing a key', '&floor=1', async p => {
  await p.keyboard.press('Escape'); assert.equal(await p.evaluate(() => g.state), 'paused'); await p.click('#pause .btn-controls'); const key = p.locator('.rebind[data-player="0"] button').nth(4); await key.click(); await p.keyboard.press('v'); assert.match(await key.textContent(), /V/); await p.click('#btn-keys-done'); await p.click('#btn-resume');
  await p.keyboard.press('v'); assert.ok(await p.evaluate(() => { g.step(1 / 60); return g.players[0].swing > 0; })); await p.click('#btn-mute'); assert.ok(await p.evaluate(() => localStorage.getItem('pip-and-pom-muted'))); 
});
check('touch: two thumbs on two halves at once', '&floor=1', async p => {
  if (!await p.evaluate(() => document.body.classList.contains('touch'))) await p.click('#btn-touch'); const mid = async (i, s) => { const q = await p.locator(`#half${i} ${s}`).boundingBox(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; }, A = await mid(0, '.pad'), B = await mid(1, '.pad'), C = await mid(1, '.round.attack'), s = await p.context().newCDPSession(p), send = (type, pts) => s.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, id) => ({ ...q, id })) });
  const a = await p.evaluate(() => g.players.map(q => q.x)); await send('touchStart', [A, B]); await send('touchMove', [{ x: A.x - 40, y: A.y }, { x: B.x + 40, y: B.y }]); await send('touchStart', [{ x: A.x - 40, y: A.y }, { x: B.x + 40, y: B.y }, C]); const r = await p.evaluate(() => { g.step(1 / 60); const sw = g.players.map(q => q.swing > 0); step(0.5); return { sw, x: g.players.map(q => q.x) }; }); await send('touchEnd', []);
  assert.ok(r.x[0] < a[0] - 1 && r.x[1] > a[1] + 1, JSON.stringify([a, r])); assert.deepEqual(r.sw, [false, true]); const still = await p.evaluate(() => { step(0.3); const x = g.players.map(q => q.x); step(0.5); return g.players.every((q, i) => Math.abs(q.x - x[i]) < 0.05); }); assert.ok(still);
}, { width: 844, height: 390 }, { hasTouch: true, isMobile: true });
check('touch: tapping a card picks it', '&floor=1', async p => {
  if (!await p.evaluate(() => document.body.classList.contains('touch'))) await p.click('#btn-touch'); await p.evaluate(() => { calm(); g.enemies.forEach(e => { e.room.awake = false; }); g.players.forEach(q => q.gainXp(100)); step(4); }); for (const i of [0, 1]) await p.locator(`#half${i} .card`).nth(1).tap(); assert.equal(await p.evaluate(() => { step(0.1); return g.state; }), 'playing');
}, { width: 844, height: 390 }, { hasTouch: true, isMobile: true });
for (const n of [1, 2]) check(`the ending with ${n}: Santa falls, threatens, is finished off, and the party leads to the victory screen`, `&ending&players=${n}`, async p => {
  const r = await p.evaluate(() => { const E = g.ending, said = [], out = { elves: E.elves.length }; let was = ''; const film = document.querySelector('#film-text'); const to = t => { while (E.t < t) { g.step(1 / 60); if (film.textContent !== was) { was = film.textContent; if (was) said.push(was); } } g.draw(0.02); };
    to(8.5); out.flat = E.santa.root.rotation.x < -1; to(18.5); out.up = E.santa.root.position.y > 1.5; to(33.9); out.close = E.elves.every(e => e.root.position.z < 2); to(36.5); out.gone = !E.santa.root.visible; out.early = g.open; to(47); out.end = [g.state, g.open]; out.said = said; return out; });
  assert.deepEqual([r.elves, r.flat, r.up, r.close, r.gone, r.early], [n, true, true, true, true, null]); assert.equal(r.said.length, 4); assert.match(r.said[2], /rise again/); assert.deepEqual(r.end, ['victory', 'victory']);
  await p.click('#btn-again'); assert.deepEqual(await p.evaluate(() => [g.state, g.ending, document.body.classList.contains('film')]), ['title', null, false]);
});
check('the ending can be skipped, but only as far as the party', '&ending&players=2', async p => {
  await p.evaluate(() => step(5)); await p.click('#btn-skip'); await p.click('#btn-yes'); assert.deepEqual(await p.evaluate(() => { step(1); return [g.state, g.ending.santa.root.visible, g.ending.t < 41]; }), ['ending', false, true]); assert.equal(await p.evaluate(() => { step(7); return g.open; }), 'victory');
});
check('the four voice files load and are real sounds', '&floor=1', async p => {
  const r = await p.evaluate(async () => { const c = new OfflineAudioContext(1, 1, 16000), out = []; for (const n of [1, 2, 3, 4]) { const b = await c.decodeAudioData(await (await fetch(`sound/santa-${n}.wav`)).arrayBuffer()); out.push([b.duration, Math.max(...b.getChannelData(0).slice(0, 48000))]); } return out; }); assert.ok(r.every(([d, v]) => d > 4 && d < 10 && v > 0.3), JSON.stringify(r));
});
test('the front page menu leads to both games', async () => { const { readFileSync } = await import('node:fs'), s = readFileSync(new URL('../index.html', import.meta.url), 'utf8'); for (const u of ['game/', 'pip-and-pom/', 'guide/', 'guide/first-level.html', 'guide/grow.html']) assert.ok(s.includes(`href="${u}"`)); });
