// Pip & Pom: robots play the whole story in ghost mode, with one and with two.
import test from 'node:test'; import assert from 'node:assert/strict';
import { launch, BASE } from './browser.mjs'; import { installBots } from './pippom-bot.mjs';
for (const count of [1, 2]) test(`${count} player${count > 1 ? 's' : ''}: ghost mode, from floor 1 to the ghost of Master Santa`, async () => {
  const b = await launch(), p = await b.newPage({ viewport: { width: 700, height: 450 } }), errors = []; p.setDefaultTimeout(15000); p.on('pageerror', e => errors.push(e.message));
  try {
    await p.goto(`${BASE}/pip-and-pom/?manual&floor=1&ghost&players=${count}&outfit=master&friend`); await p.waitForFunction(() => window.pippom); await p.evaluate(installBots);
    await p.evaluate(() => { for (const s of pippom.stats) { s.level = 12; s.xp = 2300; s.sword += 14; s.maxHealth += 60; s.tough = 1; } pippom.startFloor(0); });         // about what an elf has when ghost mode opens
    const floors = []; let r, falls = {}, last = 0;
    for (let n = 0; n < 220; n++) { r = await p.evaluate(() => window.bots.play(10, 'floor')); if (r.open === 'fallen') { falls[r.floor] = (falls[r.floor] || 0) + 1; await p.evaluate(() => document.querySelector('#btn-retry').click()); } if (floors.at(-1) !== r.floor) { floors.push(r.floor); console.log(`  ${count}: floor ${r.floor} at ${((r.time - last) / 60).toFixed(1)} min`); last = r.time; } if (r.open === 'victory') break; }
    console.log(`  ${count} robot(s): restarts ${JSON.stringify(falls)}, ${(r.time / 60).toFixed(1)} minutes, level ${r.level}`);
    assert.equal(r.open, 'victory', JSON.stringify(r)); assert.deepEqual(floors, [1, 2, 3, 4, 5]); assert.ok(await p.evaluate(() => pippom.haunted && pippom.stats.every(s => s.outfits.includes('ghost')))); assert.deepEqual(errors, []);
  } finally { await b.close(); }
});
