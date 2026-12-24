// Shared by the browser tests. The game runs in "manual" mode: the tests press real keys
// and then move the game clock forward themselves, so nothing depends on how fast the computer is.
import { launch, BASE } from './browser.mjs';

export async function open(browser, { floor, room, item, mode, url } = {}) {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message)); page.on('console', m => m.type() === 'error' && page.errors.push(m.text()));
  const q = new URLSearchParams({ manual: '' }); for (const [k, v] of Object.entries({ floor, room, item, mode })) if (v) q.set(k, v);
  await page.goto(url || `${BASE}/?${q}`); await page.waitForFunction(() => window.krampus);
  if (floor) await step(page, 0.7);
  return page;
}
// Move the clock on by some seconds (60 steps a second).
export const step = (page, s) => page.evaluate(n => { for (let i = 0; i < n; i++) window.krampus.step(1 / 60); }, Math.round(s * 60));
export const get = (page, fn, arg) => page.evaluate(`(${fn})(window.krampus, ${JSON.stringify(arg ?? null)})`);
export const hold = async (page, key, s) => { await page.keyboard.down(key); await step(page, s); await page.keyboard.up(key); };
export const tap = async (page, key, s = 0.05) => { await page.keyboard.press(key, { delay: 0 }); await step(page, s); };
// A quiet, empty arena: removes the monsters but keeps the room.
export const quiet = page => get(page, k => { k.enemies.forEach(e => { e.warning?.remove(); k.scene.remove(e.root); }); k.enemies = []; k.boss = null; k.player.x = 0; k.player.z = 2; });
export { launch, BASE };
