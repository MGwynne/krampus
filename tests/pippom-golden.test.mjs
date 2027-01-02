// Pip & Pom: the Golden Elf from the cheat page. Nothing can hurt somebody who glows.
import test from 'node:test'; import assert from 'node:assert/strict'; import { launch, BASE } from './browser.mjs';
const b = await launch(); test.after(() => b.close()); const LOOK = process.env.LOOK;
const shot = async (p, n) => { if (LOOK) { await p.evaluate(() => { for (let i = 0; i < 6; i++) g.draw(0.05); }); await p.screenshot({ path: LOOK + n + '.png' }); } };
const check = (name, path, fn) => test(name, async () => {
  const c = await b.newContext({ viewport: { width: 1000, height: 700 } }), p = await c.newPage(), errors = []; p.setDefaultTimeout(15000); p.on('pageerror', e => errors.push(e.stack));
  p.open = async (q = path) => { await p.goto(`${BASE}/pip-and-pom/?manual${q}`); await p.waitForFunction(() => window.pippom); await p.evaluate(() => { window.g = pippom; window.step = s => { for (let i = 0; i < s * 60; i++) g.step(1 / 60); }; window.bash = () => g.players.map(p => { p.safe = 0; const was = p.s.health; p.hurt(9999, p.x + 1, p.z, { dizzy: true }); return was > 0 && p.s.health === was && !p.down && !(p.dizzy > 0); }); }); };
  try { await p.open(); await fn(p); assert.deepEqual(errors, []); } finally { await c.close(); }
});
const cheat = async (p, t) => { await p.evaluate(() => { g.title(); g.openCheats(); }); await p.locator('#cheat [data-key=golden] .opt').getByText(t, { exact: true }).click(); await p.click('#cheat-set'); };
check('Pom is golden and Pip is not; it stays after a reload and a new game, and can be switched off', '', async p => {
  await cheat(p, 'Pom'); await shot(p, 'gold-title'); const play = async () => { if (await p.isVisible('#btn-continue')) await p.click('#btn-continue'); await p.evaluate(() => step(0.5)); }; await play(); assert.deepEqual(await p.evaluate(() => [bash(), g.players.map(q => !!q.glory?.visible)]), [[false, true], [false, true]]); await shot(p, 'gold-two');
  await p.open(); await p.click('#btn-new'); await p.click('#btn-new'); await p.evaluate(() => step(0.5)); assert.deepEqual(await p.evaluate(() => bash()), [false, true]); await p.evaluate(() => g.title()); await p.click('#btn-1'); await p.click('#btn-new'); await p.evaluate(() => step(0.5)); assert.deepEqual(await p.evaluate(() => bash()), [false], 'one player is a setting of its own');
  await p.evaluate(() => g.title()); await p.click('#btn-2'); await cheat(p, 'Nobody'); await play(); assert.deepEqual(await p.evaluate(() => bash()), [false, false]);
});
check('it changes nothing else: the level, the costumes, the floor and the cards you have not picked', '', async p => {
  await p.evaluate(() => { const q = { ...g.stats[0], level: 7, xp: 900, outfit: 'owl', outfits: ['plain', 'owl'], spells: ['ice'], pet: true }; localStorage.setItem('pip-and-pom-save-2', JSON.stringify({ floor: 3, best: 3, won: false, round: 0, stage: '', twist: null, over: 0, owed: [2, 1], easiest: 1, stats: [q, q] })); g.title(); }); await cheat(p, 'Both'); const s = await p.evaluate(() => JSON.parse(localStorage.getItem('pip-and-pom-save-2'))); assert.deepEqual([s.floor, s.owed, s.stats[1].level, s.stats[1].outfit, s.stats[1].spells, s.stats[1].pet], [3, [2, 1], 7, 'owl', ['ice'], true]);
});
check('a whole minute in the middle of the last boss, standing still: not a scratch', '&floor=5&boss&players=1&golden', async p => {
  const r = await p.evaluate(() => { const a = g.players[0]; let low = a.s.health; for (let i = 0; i < 60; i++) { a.x = g.boss.x + 0.8; a.z = g.boss.z + 0.8; step(1); low = Math.min(low, a.s.health); } return [low === a.maxHealth, a.down, g.state]; }); assert.deepEqual(r, [true, false, 'playing']); await shot(p, 'gold-boss');
});
for (const f of [8, 13, 18, 23, 30]) check(`the boss of floor ${f} cannot hurt a golden elf either, and can still be beaten`, `&floor=${f}&boss&players=1&golden&level=20`, async p => {
  const r = await p.evaluate(() => { const a = g.players[0]; let ok = true; for (let i = 0; i < 25; i++) { a.x = g.boss.x + 0.9; a.z = g.boss.z + 0.9; step(1); ok &&= a.s.health >= a.maxHealth && !a.down; } return ok; }); assert.equal(r, true);
});
check('in the Workshop and the other games too, but a game against your brother stays fair', '&game=tower&players=2', async p => {
  const r = await p.evaluate(() => { g.golden = [false, true]; step(0.5); const tower = bash(), out = { tower }; g.startExtra('duel'); step(0.5); out.duel = g.players.map(q => { q.safe = 0; const h = q.s.health; q.hurt(1, q.x, q.z); return q.s.health < h; }); out.glow = g.players.some(q => q.glory?.visible); return out; }); assert.deepEqual(r, { tower: [false, true], duel: [true, true], glow: false });
});
// ---------------------------------------------------------------- the suit ---
// A saved game where everything is found. modes: what it was finished on.
const all = (p, modes, extra = {}) => p.evaluate(async ([modes, extra]) => {
  const S = await import('/pip-and-pom/js/safe.js'), K = await import('/pip-and-pom/js/keep.js'); g.title(); g.openCheats(); const s = K.loadSave(g.count), c = { golden: '', wins: 5, floor: 0, level: 'same', mode: 'normal', costumes: 'same', magic: 'same', weapons: 'same', cat: true, snowman: 1, krampus: true, glitch: true, spain: true, ghost: true, camera: true, all: true, steps: 9, more: true, ...extra };
  g.beaten = []; S.setState(g, s, c); const P = K.readProgress(); delete P.found.castle; delete P.found.legend; K.setProgress(P, modes); g.beaten = modes; const E = await import('/pip-and-pom/js/extras.js'); delete E.progress.found.castle; delete E.progress.found.legend; g.title();
}, [modes, extra]);
const state = p => p.evaluate(() => ({ castle: g.hundred, n: document.querySelector('#btn-progress small').textContent, suit: g.stats.map(s => s.outfits.includes('gold')), news: !document.querySelector('#gold-news').hidden }));
for (const [modes, castle, suit] of [[['easy'], false, false], [['easy', 'normal'], false, false], [['hard'], true, false], [['easy', 'normal', 'hard'], true, false], [['hard', 'extreme'], true, true], [['extreme'], true, true]]) check(`everything found and finished on ${modes.join(', ')}: ${castle ? 'the castle' : 'no castle yet'}${suit ? ' and the golden suit' : ''}`, '&skits', async p => {
  await all(p, modes); const r = await state(p); assert.deepEqual([r.castle, r.suit, r.news], [castle, [suit, suit], suit], JSON.stringify(r)); assert.equal(r.n === '100% done', castle, r.n); if (suit) await shot(p, 'gold-news');
});
check('Extreme without the rest is not enough: the suit comes when the rest is found', '', async p => {
  await all(p, ['extreme']); await p.evaluate(async () => { const K = await import('/pip-and-pom/js/keep.js'), E = await import('/pip-and-pom/js/extras.js'); const P = K.BLANK(); K.setProgress(P, ['extreme']); K.startOver(2, { floor: 0, stage: '', stats: [K.newStats(), K.newStats()] }); localStorage.removeItem('pip-and-pom-earned'); localStorage.removeItem('pip-and-pom-earned-copy'); Object.assign(E.progress, K.BLANK()); g.title(); });
  const r = await state(p); assert.deepEqual([r.castle, r.suit, r.news], [false, [false, false], false]);
});
check('the suit: won at the end of the story, nothing can hurt you in it, and it is never lost', '', async p => {
  await all(p, ['hard']); const won = await p.evaluate(() => { g.modeName = 'extreme'; g.startFloor(0); g.startFloor(4); g.easiest = 3; g.finished(); g.save(0); return [g.gotGold, g.stats.map(s => s.outfits.includes('gold'))]; }); assert.deepEqual(won, [true, [true, true]]);
  await p.open(); assert.deepEqual((await state(p)).suit, [true, true]); await p.click('#btn-1'); assert.deepEqual((await state(p)).suit, [true], 'the one-player game has it as well');
  assert.deepEqual(await p.evaluate(() => { g.modeName = 'normal'; g.startFloor(0); step(0.2); const out = [bash()[0]]; g.startFloor(0); const a = g.players[0]; a.wear('gold'); step(0.2); out.push(a.glory?.visible); a.safe = 0; const h = a.s.health; a.hurt(50, a.x + 1, a.z); out.push(a.s.health === h); g.save(); return out; }), [false, true, true]); await shot(p, 'gold-suit');
  await p.evaluate(() => g.title()); assert.equal((await state(p)).news, false, 'it has been seen'); await p.click('#btn-new'); await p.click('#btn-new'); assert.deepEqual(await p.evaluate(() => g.stats.map(s => s.outfits.includes('gold'))), [true], 'a new game keeps it');
});
check('in the castle the suit stands next to the throne', '&game=house&hundred&players=1&cat', async p => {
  const r = await p.evaluate(() => { step(1); const a = g.players[0], t = g.things.find(q => /Extreme/.test(q.label?.(a) || '')); return !!t && !g.world.blocked(t.x, t.z + 0.2, 0.3); }); assert.equal(r, true); await p.evaluate(() => { const a = g.players[0], t = g.things.find(q => /Extreme/.test(q.label?.(a) || '')); a.x = t.x + 1; a.z = t.z + 0.6; step(3); }); await shot(p, 'gold-castle');
});
