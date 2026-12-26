// Pip & Pom: robots play the three secret floors, from the first dark floor to the last battle with Krampus.
import test from 'node:test'; import assert from 'node:assert/strict';
import { launch, BASE } from './browser.mjs'; import { installBots } from './pippom-bot.mjs';
for (const count of [1, 2]) test(`${count} player${count > 1 ? 's' : ''}: the Tanglewood, all three floors, the film, and Krampus`, async () => {
  const b = await launch(), p = await b.newPage({ viewport: { width: 700, height: 450 } }), errors = []; p.setDefaultTimeout(15000); p.on('pageerror', e => errors.push(e.message));
  try {
    await p.goto(`${BASE}/pip-and-pom/?manual&floor=6&players=${count}&outfit=ginger&friend`); await p.waitForFunction(() => window.pippom); await p.evaluate(installBots);
    await p.evaluate(() => { for (const s of pippom.stats) { s.level = 5; s.xp = 1000; s.sword += 6; s.maxHealth += 20; s.tough = 1; } pippom.startFloor(5); });         // about what an elf has by floor 4
    const floors = []; let r, falls = 0, film = false, krampus = 0;
    for (let n = 0; n < 130; n++) { r = await p.evaluate(() => ({ ...window.bots.play(10, 'floor'), stage: pippom.stage })); if (r.open === 'fallen') { falls++; if (r.stage) krampus++; await p.evaluate(() => document.querySelector('#btn-retry').click()); } film ||= r.state === 'ending'; if (floors.at(-1) !== r.floor) floors.push(r.floor); if (r.open === 'victory') break; }
    console.log(`  ${count} robot(s): ${falls} restarts (${krampus} with Krampus), ${(r.time / 60).toFixed(1)} minutes`);
    assert.equal(r.open, 'victory', JSON.stringify(r)); assert.deepEqual(floors, [6, 7, 8]); assert.ok(film); assert.match(await p.textContent('#win-title'), /beat the dark/); assert.ok(await p.evaluate(() => pippom.darkWon && !pippom.won)); assert.deepEqual(errors, []);
  } finally { await b.close(); }
});
