// Pip & Pom: robots play the Spanish world, all five floors, the puzzles and the films, with one and with two.
import test from 'node:test'; import assert from 'node:assert/strict';
import { launch, BASE } from './browser.mjs'; import { installBots } from './pippom-bot.mjs';
for (const count of [1, 2]) test(`${count} player${count > 1 ? 's' : ''}: the Spanish world, from the first churro to midnight`, async () => {
  const b = await launch(), p = await b.newPage({ viewport: { width: 700, height: 450 } }), errors = []; p.setDefaultTimeout(15000); p.on('pageerror', e => errors.push(e.message));
  try {
    await p.goto(`${BASE}/pip-and-pom/?manual&floor=14&players=${count}&outfit=krampus&friend`); await p.waitForFunction(() => window.pippom); await p.evaluate(installBots);
    await p.evaluate(() => { for (const s of pippom.stats) { s.level = 10; s.xp = 1100; s.sword += 11; s.maxHealth += 50; s.tough = 1; } pippom.startFloor(13); });         // about what an elf has after the story
    const floors = []; let r, falls = {}, last = 0;
    for (let n = 0; n < 220; n++) { r = await p.evaluate(() => window.bots.play(10, 'floor')); if (r.open === 'fallen') { falls[r.floor] = (falls[r.floor] || 0) + 1; await p.evaluate(() => document.querySelector('#btn-retry').click()); } if (floors.at(-1) !== r.floor) { floors.push(r.floor); console.log(`  ${count}: floor ${r.floor} at ${((r.time - last) / 60).toFixed(1)} min`); last = r.time; } if (r.open === 'victory') break; }
    console.log(`  ${count} robot(s): restarts ${JSON.stringify(falls)}, ${(r.time / 60).toFixed(1)} minutes, level ${r.level}`);
    assert.equal(r.open, 'victory', JSON.stringify(r)); assert.deepEqual(floors, [14, 15, 16, 17, 18]); assert.ok(await p.evaluate(() => pippom.spainWon && pippom.stats.every(s => s.outfits.includes('sombrero') && s.outfits.includes('king')))); assert.deepEqual(errors, []);
  } finally { await b.close(); }
});
