// The big one: a robot plays the whole game, from the title screen to the victory screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { launch, open, get } from './helpers.mjs';
import { installBot } from './bot.mjs';
// Used by play-easy, play-normal and play-hard.test.mjs, so they can run at the same time.

export const playWholeGame = mode => test(`the whole game can be finished on ${mode}`, { timeout: 100000 }, async () => {
  const browser = await launch(), page = await open(browser); if (mode === 'extreme' || mode === 'rush') { await page.evaluate(m => localStorage.setItem(m === 'rush' ? 'krampus-trophy' : 'krampus-hard-done', '1'), mode); await page.reload(); await page.waitForFunction(() => window.krampus); }
  await page.evaluate(installBot); await page.click(`#btn-${mode}`);
  const deaths = [0, 0, 0, 0, 0], notes = []; let r, floor = 0, last = 0;
  for (let i = 0; i < 1500; i++) {
    r = await page.evaluate(() => window.bot.play(20));
    if (r.floor !== floor) { notes.push(`floor ${r.floor} at ${r.time}s, level ${r.level}`); floor = r.floor; last = r.time; }
    if (r.state === 'cards') { await page.waitForTimeout(270); await page.keyboard.press(`Digit${1 + (i % 2)}`); }
    else if (r.state === 'gameover') { deaths[r.floor - 1]++; last = r.time; if (process.env.VERBOSE) console.log('defeated', r); await page.click('#btn-retry'); }
    else if (r.state === 'victory') break;
    assert.ok(r.time - last < 900, `stuck: ${JSON.stringify(r)} ${notes}`); assert.ok(deaths[r.floor - 1] < (mode === 'extreme' ? 20 : 12), `floor ${r.floor} is too hard for the robot: ${JSON.stringify(r)}`);
  }
  if (mode === 'rush') notes.push(`Santa came ${await page.evaluate(() => window.bot.santa || 0)} times`);
  console.log(`${mode}: ${notes.join(' | ')} | finished at ${r.time}s, level ${r.level}, defeats per floor ${deaths}`);
  assert.equal(r.state, 'victory'); await page.evaluate(() => { for (let i = 0; i < 180; i++) window.krampus.step(1 / 60); }); assert.ok(await page.locator('#victory').isVisible()); assert.equal(await get(page, () => localStorage.getItem('krampus-save')), null); assert.equal(await page.locator('#victory-news').isVisible(), ['hard', 'extreme', 'rush'].includes(mode), 'finishing Hard unlocks Extreme; finishing Extreme wins the trophy'); assert.equal(!!await get(page, () => localStorage.getItem('krampus-trophy')), mode === 'extreme' || mode === 'rush'); assert.equal(await get(page, () => localStorage.getItem('krampus-hard-done')), mode === 'hard' || mode === 'extreme' ? '1' : null); assert.deepEqual(page.errors, []); await browser.close();
});
