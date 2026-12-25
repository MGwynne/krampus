// Pip & Pom, played by robots from the title screen to the victory screen, with one elf and with two.
import test from 'node:test'; import assert from 'node:assert/strict';
import { launch, BASE } from './browser.mjs'; import { installBots } from './pippom-bot.mjs';
for (const count of [1, 2]) test(`${count} player${count > 1 ? 's' : ''}: the whole game, title to victory, then again with the outfits kept`, async () => {
  const b = await launch(), p = await b.newPage({ viewport: { width: 900, height: 600 } }), errors = []; p.setDefaultTimeout(15000); p.on('pageerror', e => errors.push(e.message));
  try {
    await p.goto(BASE + '/pip-and-pom/?manual'); await p.waitForFunction(() => window.pippom); await p.click('#btn-' + count); await p.click('#btn-new'); await p.evaluate(installBots);
    let r, falls = 0; const floors = [];
    for (let n = 0; n < 90; n++) { r = await p.evaluate(() => window.bots.play(10, 'floor')); if (r.open === 'fallen') { falls++; await p.evaluate(() => document.querySelector('#btn-retry').click()); } if (floors.at(-1) !== r.floor) floors.push(r.floor); if (r.open === 'victory') break; if (r.state === 'victory') await p.evaluate(() => { for (let i = 0; i < 600; i++) window.pippom.step(1 / 60); }); r = await p.evaluate(() => ({ open: window.pippom.open, floor: window.pippom.floorIndex + 1 })); if (r.open === 'victory') break; }
    assert.equal(r.open, 'victory', JSON.stringify(r)); assert.deepEqual(floors, [1, 2, 3, 4, 5]);
    const end = await p.evaluate(() => ({ players: window.pippom.players.length, outfits: window.pippom.stats.map(s => s.outfits.length), levels: window.pippom.stats.map(s => s.level), minutes: window.bots.time / 60 })); console.log(`  ${count} robot(s): ${falls} restarts, ${JSON.stringify(end)}`);
    assert.equal(end.players, count); assert.ok(end.outfits.every(n => n > 3) && end.levels.every(l => l > 3));
    await p.click('#btn-again'); await p.reload(); await p.waitForFunction(() => window.pippom); assert.equal(await p.evaluate(() => window.pippom.count), count); await p.click('#btn-continue');
    assert.deepEqual(await p.evaluate(() => window.pippom.stats.map(s => s.outfits.length)), end.outfits); assert.deepEqual(errors, []);
  } finally { await b.close(); }
});
